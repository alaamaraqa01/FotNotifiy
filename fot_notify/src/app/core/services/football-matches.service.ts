import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Subscription, catchError, forkJoin, interval, map, of, switchMap } from 'rxjs';
import { readCache, readStaleCache, writeCache } from '../cache';
import { MatchFacts, OpenLigaMatch } from '../football/football.models';
import { currentFootballSeason, decorateMatch, mapOpenLigaMatch } from '../football/map-match';

const OPENLIGA = 'https://api.openligadb.de';
const CACHE_KEY = 'fn.matches.v1';
const FRESH_MS = 2 * 60 * 1000;
const STALE_MS = 24 * 60 * 60 * 1000;
const REFRESH_MS = 2 * 60 * 1000;

/**
 * OpenLigaDB's maintained free feeds are German football plus a community
 * Champions League feed. Premier League, La Liga, Serie A, and Ligue 1 are
 * not used here because the current free feeds are incomplete or return
 * unusable embedded images.
 */
const COMPETITIONS = [
  { shortcut: 'bl1', label: 'Bundesliga' },
  { shortcut: 'ucl', label: 'Champions League' },
] as const;

@Injectable({ providedIn: 'root' })
export class FootballMatchesService {
  private readonly http = inject(HttpClient);
  private readonly raw = signal<MatchFacts[]>(this.initialFacts());
  private readonly clock = signal(Date.now());
  private consumers = 0;
  private refreshSub: Subscription | null = null;
  private clockSub: Subscription | null = null;
  private requestSub: Subscription | null = null;

  readonly matches = computed(() => this.raw().map((match) => decorateMatch(match, this.clock())));
  readonly status = signal<'idle' | 'loading' | 'ready' | 'error'>(this.raw().length ? 'ready' : 'idle');
  readonly error = signal<string | null>(null);
  readonly partial = signal(false);
  readonly updatedAt = signal<number | null>(readStaleCache<MatchFacts[]>(CACHE_KEY)?.savedAt ?? null);
  readonly stale = signal(this.isStale(this.updatedAt()));

  retain(): void {
    this.consumers += 1;
    if (this.consumers > 1) {
      return;
    }
    this.clockSub = interval(30_000).subscribe(() => this.clock.set(Date.now()));
    this.refreshSub = interval(REFRESH_MS).subscribe(() => this.load());
    if (this.needsFetch()) {
      this.load();
    }
  }

  release(): void {
    this.consumers = Math.max(0, this.consumers - 1);
    if (this.consumers > 0) {
      return;
    }
    this.refreshSub?.unsubscribe();
    this.clockSub?.unsubscribe();
    this.requestSub?.unsubscribe();
    this.refreshSub = null;
    this.clockSub = null;
    this.requestSub = null;
  }

  reload(): void {
    this.load();
  }

  private needsFetch(): boolean {
    const fresh = readCache<MatchFacts[]>(CACHE_KEY, FRESH_MS);
    return !fresh?.value.length;
  }

  private load(): void {
    if (!this.raw().length) {
      this.status.set('loading');
    }
    const season = currentFootballSeason();
    this.requestSub?.unsubscribe();
    this.requestSub = forkJoin(
      COMPETITIONS.map((competition) =>
        this.fetchCompetition(competition.shortcut, competition.label, season).pipe(
          map((matches) => ({ matches, ok: true as const })),
          catchError(() => of({ matches: [] as MatchFacts[], ok: false as const })),
        ),
      ),
    ).subscribe((parts) => {
      const failed = parts.every((part) => !part.ok);
      const partial = parts.some((part) => !part.ok);
      if (failed) {
        this.applyFailure();
        return;
      }
      const matches = parts.flatMap((part) => part.matches);
      this.raw.set(matches);
      this.updatedAt.set(Date.now());
      this.stale.set(false);
      this.partial.set(partial);
      this.error.set(partial ? 'Some competitions could not be refreshed.' : null);
      this.status.set(matches.length ? 'ready' : 'ready');
      writeCache(CACHE_KEY, matches);
      this.clock.set(Date.now());
    });
  }

  private applyFailure(): void {
    const cached = readStaleCache<MatchFacts[]>(CACHE_KEY);
    if (this.raw().length || cached?.value.length) {
      if (!this.raw().length && cached) {
        this.raw.set(cached.value);
        this.updatedAt.set(cached.savedAt);
      }
      this.stale.set(true);
      this.error.set('Live scores could not be refreshed. Showing the last saved results.');
      this.status.set('ready');
      return;
    }
    this.error.set('Match scores are unavailable right now.');
    this.status.set('error');
  }

  private fetchCompetition(shortcut: string, label: string, season: number) {
    return this.http.get<OpenLigaMatch[]>(`${OPENLIGA}/getmatchdata/${shortcut}/${season}`).pipe(
      switchMap((data) => {
        if (Array.isArray(data) && data.length > 0) {
          return of(data);
        }
        return this.http.get<OpenLigaMatch[]>(`${OPENLIGA}/getmatchdata/${shortcut}/${season - 1}`);
      }),
      map((data) =>
        (Array.isArray(data) ? data : [])
          .map((match) => mapOpenLigaMatch(match, label))
          .filter((match): match is MatchFacts => match !== null),
      ),
    );
  }

  private initialFacts(): MatchFacts[] {
    return readCache<MatchFacts[]>(CACHE_KEY, STALE_MS)?.value ?? [];
  }

  private isStale(savedAt: number | null): boolean {
    return savedAt !== null && Date.now() - savedAt > FRESH_MS;
  }
}

import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { clearCache, readCache, readStaleCache, writeCache } from '../cache';
import { FOOTBALL_CLUBS } from '../catalog/demo-catalog';
import {
  ClubArtwork,
  KitArtwork,
  KitSlot,
  SportsDbEquipment,
  SportsDbTeam,
} from '../football/football.models';
import { safeHttpUrl } from '../football/map-match';

const SPORTS_DB = 'https://www.thesportsdb.com/api/v1/json/123';
const CACHE_KEY = 'fn.club-artwork.v1';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const REQUEST_GAP_MS = 1200;

interface TeamSearchResponse {
  teams: SportsDbTeam[] | null;
}

interface EquipmentResponse {
  equipment: SportsDbEquipment[] | null;
}

@Injectable({ providedIn: 'root' })
export class FootballTeamsService {
  private readonly http = inject(HttpClient);
  private readonly cached = readStaleCache<ClubArtwork[]>(CACHE_KEY);
  private inflight: Promise<void> | null = null;
  private attempted = false;
  private lastCall = 0;

  readonly clubs = signal<ClubArtwork[]>(this.cached?.value ?? []);
  readonly status = signal<'idle' | 'loading' | 'ready' | 'error'>(this.cached ? 'ready' : 'idle');
  readonly error = signal<string | null>(null);
  readonly updatedAt = signal<number | null>(this.cached?.savedAt ?? null);
  readonly stale = signal(false);

  ensureLoaded(): void {
    const fresh = readCache<ClubArtwork[]>(CACHE_KEY, CACHE_TTL_MS);
    if (fresh?.value.length) {
      this.clubs.set(fresh.value);
      this.updatedAt.set(fresh.savedAt);
      this.stale.set(false);
      this.status.set('ready');
      this.error.set(null);
      return;
    }
    if (this.inflight || this.attempted) {
      return;
    }
    this.attempted = true;
    if (!this.clubs().some((club) => club.badgeUrl || club.kits.home || club.kits.away)) {
      this.status.set('loading');
    }
    this.inflight = this.load().finally(() => {
      this.inflight = null;
    });
  }

  reload(): void {
    clearCache(CACHE_KEY);
    this.inflight = null;
    this.attempted = false;
    this.status.set('loading');
    this.ensureLoaded();
  }

  private async load(): Promise<void> {
    try {
      const clubs: ClubArtwork[] = [];
      let failures = 0;
      for (const club of FOOTBALL_CLUBS) {
        try {
          clubs.push(await this.loadClub(club.key, club.name, club.queries));
        } catch {
          failures += 1;
          clubs.push({ key: club.key, name: club.name, teamId: null, badgeUrl: null, kits: {} });
        }
      }
      const anyArtwork = clubs.some((club) => club.badgeUrl || club.kits.home || club.kits.away);
      this.clubs.set(clubs);
      this.updatedAt.set(Date.now());
      this.stale.set(failures > 0);
      this.error.set(
        failures === 0
          ? null
          : anyArtwork
            ? 'Some kit artwork could not be loaded. Those cards use a labeled fallback.'
            : 'Kit artwork could not be loaded from TheSportsDB.',
      );
      this.status.set(anyArtwork || failures < clubs.length ? 'ready' : 'error');
      if (failures === 0 && anyArtwork) {
        writeCache(CACHE_KEY, clubs);
      }
    } catch (error) {
      const message = this.errorMessage(error);
      if (this.clubs().length) {
        this.stale.set(true);
        this.error.set(message);
        this.status.set('ready');
        return;
      }
      this.error.set(message);
      this.status.set('error');
    }
  }

  private async loadClub(key: string, name: string, queries: string[]): Promise<ClubArtwork> {
    let team: SportsDbTeam | null = null;
    for (const query of queries) {
      const response = await this.getJson<TeamSearchResponse>(
        `${SPORTS_DB}/searchteams.php?t=${encodeURIComponent(query)}`,
      );
      team = pickTeam(response.teams ?? [], query);
      if (team) {
        break;
      }
    }

    if (!team) {
      return { key, name, teamId: null, badgeUrl: null, kits: {} };
    }

    const equipment = await this.getJson<EquipmentResponse>(
      `${SPORTS_DB}/lookupequipment.php?id=${encodeURIComponent(team.idTeam)}`,
    );

    return {
      key,
      name,
      teamId: team.idTeam,
      badgeUrl: safeHttpUrl(team.strBadge || team.strTeamBadge),
      kits: pickKits(equipment.equipment ?? []),
    };
  }

  private async getJson<T>(url: string, attempt = 0): Promise<T> {
    const wait = Math.max(0, REQUEST_GAP_MS - (Date.now() - this.lastCall));
    if (wait) {
      await delay(wait);
    }
    this.lastCall = Date.now();
    try {
      return await firstValueFrom(this.http.get<T>(url));
    } catch (error) {
      if (attempt < 1 && error instanceof HttpErrorResponse && (error.status === 429 || error.status === 0)) {
        const retryAfter = Number(error.headers.get('Retry-After'));
        const pause = Number.isFinite(retryAfter) ? Math.min(Math.max(retryAfter, 1), 8) * 1000 : 1500;
        await delay(pause);
        return this.getJson<T>(url, attempt + 1);
      }
      throw error;
    }
  }

  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 429) {
      return 'TheSportsDB is rate limiting kit artwork. Saved artwork is shown when available.';
    }
    return 'Kit artwork could not be loaded from TheSportsDB.';
  }
}

function pickTeam(teams: SportsDbTeam[], query: string): SportsDbTeam | null {
  const soccer = teams.filter((team) => (team.strSport ?? '').toLowerCase() === 'soccer');
  const pool = soccer.length ? soccer : teams;
  const needle = query.toLowerCase();
  return (
    pool.find((team) => team.strTeam?.toLowerCase() === needle) ??
    pool.find((team) => team.strTeam?.toLowerCase().includes(needle)) ??
    pool[0] ??
    null
  );
}

function pickKits(equipment: SportsDbEquipment[]): Partial<Record<KitSlot, KitArtwork>> {
  const kits: Partial<Record<KitSlot, KitArtwork>> = {};
  const ranked = [...equipment].sort((a, b) => seasonRank(b.strSeason) - seasonRank(a.strSeason));
  for (const item of ranked) {
    const slot = slotFor(item.strType);
    const imageUrl = safeHttpUrl(item.strEquipment);
    if (!slot || !imageUrl || kits[slot]) {
      continue;
    }
    kits[slot] = {
      imageUrl,
      season: item.strSeason?.trim() || null,
      typeLabel: item.strType?.trim() || slot,
    };
  }
  return kits;
}

function slotFor(type: string | null | undefined): KitSlot | null {
  const value = (type ?? '').toLowerCase();
  if (!value || value.includes('3') || value.includes('third') || value.includes('gk') || value.includes('keeper')) {
    return null;
  }
  if (value.includes('2') || value.includes('away')) {
    return 'away';
  }
  if (value.includes('1') || value.includes('home')) {
    return 'home';
  }
  return null;
}

function seasonRank(season: string | null | undefined): number {
  const match = (season ?? '').match(/\d{4}/);
  return match ? Number(match[0]) : 0;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

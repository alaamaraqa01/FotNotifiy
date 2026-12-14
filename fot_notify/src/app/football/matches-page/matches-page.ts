import { Component, computed, inject, signal } from '@angular/core';
import { FootballMatch, MatchStatus } from '../../core/football/football.models';
import { FootballService } from '../../core/services/football.service';
import { FootballMatchCardComponent } from '../football-match-card/football-match-card';

@Component({
  selector: 'app-matches-page',
  imports: [FootballMatchCardComponent],
  templateUrl: './matches-page.html',
})
export class MatchesPage {
  protected readonly football = inject(FootballService);
  protected readonly competition = signal('all');
  protected readonly limits = signal<Record<string, number>>({
    LIVE: 12,
    FINISHED: 12,
    UPCOMING: 12,
    AWAITING: 12,
  });

  protected readonly competitions = computed(() => {
    const names = new Set(this.football.matches().map((match) => match.competition));
    return [...names];
  });

  protected readonly sections = computed(() => {
    const competition = this.competition();
    const matches = this.football
      .matches()
      .filter((match) => competition === 'all' || match.competition === competition);
    return [
      this.section('LIVE', 'Live', matches),
      this.section('FINISHED', 'Finished', matches),
      this.section('UPCOMING', 'Upcoming', matches),
      this.section('AWAITING', 'Awaiting result', matches),
    ].filter((section) => section.total > 0);
  });

  protected selectCompetition(value: string): void {
    this.competition.set(value);
  }

  protected showMore(status: MatchStatus, total: number): void {
    this.limits.update((current) => ({ ...current, [status]: Math.min(total, (current[status] ?? 12) + 12) }));
  }

  private section(status: MatchStatus, title: string, matches: FootballMatch[]) {
    const ordered = matches
      .filter((match) => match.status === status)
      .sort((a, b) =>
        status === 'FINISHED' ? b.kickoffUtc.localeCompare(a.kickoffUtc) : a.kickoffUtc.localeCompare(b.kickoffUtc),
      );
    const limit = this.limits()[status] ?? 12;
    return { status, title, total: ordered.length, matches: ordered.slice(0, limit) };
  }
}

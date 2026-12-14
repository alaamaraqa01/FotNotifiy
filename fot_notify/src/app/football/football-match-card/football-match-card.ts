import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatKickoff, initials, statusLabel } from '../../core/format';
import { FootballMatch } from '../../core/football/football.models';

@Component({
  selector: 'app-football-match-card',
  imports: [RouterLink],
  host: { class: 'fn-match-host' },
  templateUrl: './football-match-card.html',
})
export class FootballMatchCardComponent {
  readonly match = input.required<FootballMatch>();

  protected readonly homeFailed = signal(false);
  protected readonly awayFailed = signal(false);
  protected readonly kickoff = computed(() => formatKickoff(this.match().kickoffUtc));
  protected readonly label = computed(() => statusLabel(this.match().status));
  protected readonly initials = initials;

  protected failHome(): void {
    this.homeFailed.set(true);
  }

  protected failAway(): void {
    this.awayFailed.set(true);
  }
}

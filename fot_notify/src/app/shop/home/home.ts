import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FOOTBALL_CLUBS } from '../../core/catalog/demo-catalog';
import { initials } from '../../core/format';
import { FootballService } from '../../core/services/football.service';
import { FootballProductCardComponent } from '../../football/football-product-card/football-product-card';

@Component({
  selector: 'app-home',
  imports: [RouterLink, FootballProductCardComponent],
  templateUrl: './home.html',
})
export class Home {
  private readonly football = inject(FootballService);
  protected readonly clubs = FOOTBALL_CLUBS;
  protected readonly initials = initials;
  protected readonly failedBadges = signal<Record<string, boolean>>({});
  protected readonly artwork = this.football.clubs;
  protected readonly catalogError = this.football.catalogError;
  protected readonly catalogStatus = this.football.catalogStatus;
  protected readonly featured = computed(() =>
    [...this.football.products()].sort((a, b) => b.popularity - a.popularity).slice(0, 8),
  );

  constructor() {
    this.football.ensureProducts();
  }

  protected badgeFor(key: string): string | null {
    if (this.failedBadges()[key]) {
      return null;
    }
    return this.artwork().find((club) => club.key === key)?.badgeUrl ?? null;
  }

  protected failBadge(key: string): void {
    this.failedBadges.update((current) => ({ ...current, [key]: true }));
  }
}

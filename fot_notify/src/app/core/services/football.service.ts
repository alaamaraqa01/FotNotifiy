import { Injectable, computed, inject } from '@angular/core';
import { DEMO_OFFERS, JerseyProduct } from '../catalog/demo-catalog';
import { ClubArtwork } from '../football/football.models';
import { buildScoreboard } from '../football/map-match';
import { FootballMatchesService } from './football-matches.service';
import { FootballTeamsService } from './football-teams.service';

@Injectable({ providedIn: 'root' })
export class FootballService {
  private readonly teams = inject(FootballTeamsService);
  private readonly matchApi = inject(FootballMatchesService);

  readonly clubs = this.teams.clubs;
  readonly catalogStatus = this.teams.status;
  readonly catalogError = this.teams.error;
  readonly catalogUpdatedAt = this.teams.updatedAt;
  readonly catalogStale = this.teams.stale;

  readonly matches = this.matchApi.matches;
  readonly matchStatus = this.matchApi.status;
  readonly matchError = this.matchApi.error;
  readonly matchPartial = this.matchApi.partial;
  readonly matchUpdatedAt = this.matchApi.updatedAt;
  readonly matchStale = this.matchApi.stale;

  readonly products = computed<JerseyProduct[]>(() => {
    const artwork = new Map(this.teams.clubs().map((club) => [club.key, club]));
    return DEMO_OFFERS.map((offer) => mergeOffer(offer, artwork.get(offer.clubKey)));
  });

  readonly scoreboard = computed(() => buildScoreboard(this.matches()));

  ensureProducts(): void {
    this.teams.ensureLoaded();
  }

  reloadProducts(): void {
    this.teams.reload();
  }

  reloadMatches(): void {
    this.matchApi.reload();
  }

  productById(id: string | null): JerseyProduct | null {
    if (!id) {
      return null;
    }
    return this.products().find((product) => product.id === id) ?? null;
  }

  matchById(id: string | null) {
    if (!id) {
      return null;
    }
    return this.matches().find((match) => match.id === id) ?? null;
  }
}

function mergeOffer(offer: (typeof DEMO_OFFERS)[number], club: ClubArtwork | undefined): JerseyProduct {
  const kit = club?.kits[offer.slot];
  return {
    ...offer,
    imageUrl: kit?.imageUrl ?? null,
    imageSeason: kit?.season ?? null,
    badgeUrl: club?.badgeUrl ?? null,
    artworkSource: kit?.imageUrl ? 'thesportsdb' : 'unavailable',
  };
}

import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { FOOTBALL_CLUBS, JerseySize, JERSEY_SIZES } from '../../core/catalog/demo-catalog';
import { FootballService } from '../../core/services/football.service';
import { FootballProductCardComponent } from '../football-product-card/football-product-card';

type PriceFilter = 'all' | 'under-60' | '60-65' | 'over-65';
type SortKey = 'popularity' | 'price-asc' | 'price-desc';

@Component({
  selector: 'app-football-collection',
  imports: [FootballProductCardComponent],
  templateUrl: './football-collection.html',
})
export class FootballCollectionComponent {
  private readonly football = inject(FootballService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly clubs = FOOTBALL_CLUBS;
  protected readonly sizes = JERSEY_SIZES;
  protected readonly products = this.football.products;
  protected readonly status = this.football.catalogStatus;
  protected readonly error = this.football.catalogError;
  protected readonly stale = this.football.catalogStale;
  protected readonly size = signal<JerseySize | 'all'>('all');
  protected readonly price = signal<PriceFilter>('all');
  protected readonly sort = signal<SortKey>('popularity');

  private readonly clubQuery = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('club') ?? 'all')),
    { initialValue: 'all' },
  );

  protected readonly club = computed(() => {
    const value = this.clubQuery();
    return this.clubs.some((item) => item.key === value) ? value : 'all';
  });

  protected readonly visible = computed(() => {
    const size = this.size();
    const price = this.price();
    const club = this.club();
    const filtered = this.products().filter((product) => {
      if (club !== 'all' && product.clubKey !== club) {
        return false;
      }
      if (size !== 'all' && product.stock[size] <= 0) {
        return false;
      }
      if (price === 'under-60' && product.price >= 60) {
        return false;
      }
      if (price === '60-65' && (product.price < 60 || product.price > 65)) {
        return false;
      }
      if (price === 'over-65' && product.price <= 65) {
        return false;
      }
      return true;
    });
    const sort = this.sort();
    return filtered.sort((a, b) => {
      if (sort === 'price-asc') {
        return a.price - b.price;
      }
      if (sort === 'price-desc') {
        return b.price - a.price;
      }
      return b.popularity - a.popularity;
    });
  });

  protected readonly missingArtwork = computed(
    () => this.products().filter((product) => product.artworkSource === 'unavailable').length,
  );

  constructor() {
    this.football.ensureProducts();
  }

  protected selectClub(club: string): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { club: club === 'all' ? null : club },
      queryParamsHandling: 'merge',
    });
  }

  protected selectSize(size: JerseySize | 'all'): void {
    this.size.set(size);
  }

  protected selectPrice(price: PriceFilter): void {
    this.price.set(price);
  }

  protected selectSort(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === 'price-asc' || value === 'price-desc' || value === 'popularity') {
      this.sort.set(value);
    }
  }

  protected clearFilters(): void {
    this.size.set('all');
    this.price.set('all');
    this.selectClub('all');
  }

  protected reloadArtwork(): void {
    this.football.reloadProducts();
  }
}

import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { JerseySize } from '../../core/catalog/demo-catalog';
import { formatMoney, initials } from '../../core/format';
import { CartService } from '../../core/services/cart.service';
import { FootballService } from '../../core/services/football.service';

@Component({
  selector: 'app-product-detail',
  imports: [RouterLink],
  templateUrl: './product-detail.html',
})
export class ProductDetail {
  private readonly football = inject(FootballService);
  private readonly cart = inject(CartService);
  private readonly route = inject(ActivatedRoute);

  protected readonly formatMoney = formatMoney;
  protected readonly initials = initials;
  protected readonly stars = [1, 2, 3, 4, 5];
  protected readonly selected = signal<JerseySize | null>(null);
  protected readonly note = signal('');
  protected readonly imageFailed = signal(false);
  protected readonly status = this.football.catalogStatus;

  private readonly id = toSignal(this.route.paramMap.pipe(map((params) => params.get('id'))), {
    initialValue: this.route.snapshot.paramMap.get('id'),
  });

  protected readonly product = computed(() => this.football.productById(this.id()));
  protected readonly rounded = computed(() => Math.round(this.product()?.rating ?? 0));
  protected readonly canAdd = computed(() => {
    const size = this.selected();
    const product = this.product();
    return Boolean(size && product && product.stock[size] > 0);
  });

  constructor() {
    this.football.ensureProducts();
  }

  protected choose(size: JerseySize): void {
    this.selected.set(size);
    this.note.set('');
  }

  protected stockFor(size: JerseySize): number {
    return this.product()?.stock[size] ?? 0;
  }

  protected onImageError(): void {
    this.imageFailed.set(true);
  }

  protected add(): void {
    const size = this.selected();
    const product = this.product();
    if (!size || !product) {
      this.note.set('Select a size');
      return;
    }
    const result = this.cart.add({
      productId: product.id,
      name: product.name,
      clubName: product.clubName,
      size,
      price: product.price,
      imageUrl: this.imageFailed() ? null : product.imageUrl,
      maxQuantity: product.stock[size],
    });
    this.note.set(result === 'added' ? 'Added to bag' : 'Demo stock limit reached');
  }
}

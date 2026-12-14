import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { JerseyProduct, JerseySize } from '../../core/catalog/demo-catalog';
import { formatMoney, initials } from '../../core/format';
import { CartService } from '../../core/services/cart.service';

@Component({
  selector: 'app-football-product-card',
  imports: [RouterLink],
  templateUrl: './football-product-card.html',
})
export class FootballProductCardComponent {
  readonly product = input.required<JerseyProduct>();

  private readonly cart = inject(CartService);
  protected readonly selected = signal<JerseySize | null>(null);
  protected readonly note = signal('');
  protected readonly imageFailed = signal(false);
  protected readonly formatMoney = formatMoney;
  protected readonly initials = initials;
  protected readonly stars = [1, 2, 3, 4, 5];
  protected readonly rounded = computed(() => Math.round(this.product().rating));
  protected readonly canAdd = computed(() => {
    const size = this.selected();
    return size !== null && this.product().stock[size] > 0;
  });
  protected readonly addLabel = computed(() => {
    const size = this.selected();
    if (size && this.product().stock[size] === 0) {
      return 'Out of stock';
    }
    return 'Add to bag';
  });

  protected stockFor(size: JerseySize): number {
    return this.product().stock[size];
  }

  protected choose(size: JerseySize): void {
    this.selected.set(size);
    this.note.set('');
  }

  protected onImageError(): void {
    this.imageFailed.set(true);
  }

  protected add(): void {
    const size = this.selected();
    const product = this.product();
    if (!size) {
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

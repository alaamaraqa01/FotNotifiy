import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { JerseySize } from '../../core/catalog/demo-catalog';
import { formatMoney, initials } from '../../core/format';
import { CartService } from '../../core/services/cart.service';
import { FootballService } from '../../core/services/football.service';

@Component({
  selector: 'app-cart-page',
  imports: [RouterLink],
  templateUrl: './cart-page.html',
})
export class CartPage {
  protected readonly cart = inject(CartService);
  private readonly football = inject(FootballService);
  protected readonly formatMoney = formatMoney;
  protected readonly initials = initials;

  constructor() {
    this.football.ensureProducts();
  }

  protected imageFor(productId: string, fallback: string | null): string | null {
    return this.football.productById(productId)?.imageUrl ?? fallback;
  }

  protected maxFor(productId: string, size: JerseySize): number {
    return this.football.productById(productId)?.stock[size] ?? 1;
  }

  protected change(productId: string, size: JerseySize, quantity: number): void {
    this.cart.changeQuantity(productId, size, quantity, this.maxFor(productId, size));
  }
}

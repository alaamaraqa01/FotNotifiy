import { Injectable, computed, signal } from '@angular/core';
import { JerseySize } from '../catalog/demo-catalog';
import { readStaleCache, writeCache } from '../cache';

const CACHE_KEY = 'fn.cart.v1';

export interface CartItem {
  productId: string;
  name: string;
  clubName: string;
  size: JerseySize;
  price: number;
  imageUrl: string | null;
  quantity: number;
}

interface AddRequest {
  productId: string;
  name: string;
  clubName: string;
  size: JerseySize;
  price: number;
  imageUrl: string | null;
  maxQuantity: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly items = signal<CartItem[]>(readStaleCache<CartItem[]>(CACHE_KEY)?.value ?? []);

  readonly lines = this.items.asReadonly();
  readonly count = computed(() => this.items().reduce((total, item) => total + item.quantity, 0));
  readonly subtotal = computed(() =>
    this.items().reduce((total, item) => total + item.price * item.quantity, 0),
  );

  add(request: AddRequest): 'added' | 'limit' {
    const items = this.items();
    const existing = items.find((item) => item.productId === request.productId && item.size === request.size);
    if (existing) {
      if (existing.quantity >= request.maxQuantity) {
        return 'limit';
      }
      this.persist(
        items.map((item) =>
          item === existing ? { ...item, quantity: item.quantity + 1, imageUrl: request.imageUrl ?? item.imageUrl } : item,
        ),
      );
      return 'added';
    }
    if (request.maxQuantity < 1) {
      return 'limit';
    }
    this.persist([
      ...items,
      {
        productId: request.productId,
        name: request.name,
        clubName: request.clubName,
        size: request.size,
        price: request.price,
        imageUrl: request.imageUrl,
        quantity: 1,
      },
    ]);
    return 'added';
  }

  changeQuantity(productId: string, size: JerseySize, quantity: number, maxQuantity: number): void {
    const next = this.items()
      .map((item) => {
        if (item.productId !== productId || item.size !== size) {
          return item;
        }
        return { ...item, quantity: Math.min(Math.max(quantity, 1), Math.max(maxQuantity, 1)) };
      })
      .filter((item) => item.quantity > 0);
    this.persist(next);
  }

  remove(productId: string, size: JerseySize): void {
    this.persist(this.items().filter((item) => item.productId !== productId || item.size !== size));
  }

  private persist(items: CartItem[]): void {
    this.items.set(items);
    writeCache(CACHE_KEY, items);
  }
}

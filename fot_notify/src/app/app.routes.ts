import { Routes } from '@angular/router';
import { MatchDetails } from './football/match-details/match-details';
import { FootballCollectionComponent } from './football/football-collection/football-collection';
import { MatchesPage } from './football/matches-page/matches-page';
import { CartPage } from './shop/cart-page/cart-page';
import { Home } from './shop/home/home';
import { ProductDetail } from './shop/product-detail/product-detail';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'football-jerseys', component: FootballCollectionComponent },
  { path: 'product/:id', component: ProductDetail },
  { path: 'cart', component: CartPage },
  { path: 'matches', component: MatchesPage },
  { path: 'matches/:id', component: MatchDetails },
  { path: '**', redirectTo: '' },
];

import { Component, DestroyRef, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FootballMatchesService } from '../../core/services/football-matches.service';
import { FootballScoreboardComponent } from '../../football/football-scoreboard/football-scoreboard';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, FootballScoreboardComponent],
  templateUrl: './footer.html',
})
export class Footer {
  protected readonly year = new Date().getFullYear();

  constructor() {
    const matches = inject(FootballMatchesService);
    matches.retain();
    inject(DestroyRef).onDestroy(() => matches.release());
  }
}

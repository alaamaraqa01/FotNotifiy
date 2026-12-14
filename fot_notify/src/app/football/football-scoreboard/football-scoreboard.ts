import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatUpdated } from '../../core/format';
import { FootballService } from '../../core/services/football.service';
import { FootballMatchCardComponent } from '../football-match-card/football-match-card';

@Component({
  selector: 'app-football-scoreboard',
  imports: [RouterLink, FootballMatchCardComponent],
  templateUrl: './football-scoreboard.html',
})
export class FootballScoreboardComponent {
  protected readonly football = inject(FootballService);
  protected readonly formatUpdated = formatUpdated;
}

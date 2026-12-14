import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { formatKickoff, initials, statusLabel } from '../../core/format';
import { FootballService } from '../../core/services/football.service';

@Component({
  selector: 'app-match-details',
  imports: [RouterLink],
  templateUrl: './match-details.html',
})
export class MatchDetails {
  private readonly football = inject(FootballService);
  private readonly route = inject(ActivatedRoute);

  protected readonly formatKickoff = formatKickoff;
  protected readonly initials = initials;
  protected readonly statusLabel = statusLabel;
  protected readonly status = this.football.matchStatus;

  private readonly id = toSignal(this.route.paramMap.pipe(map((params) => params.get('id'))), {
    initialValue: this.route.snapshot.paramMap.get('id'),
  });

  protected readonly match = computed(() => this.football.matchById(this.id()));
}

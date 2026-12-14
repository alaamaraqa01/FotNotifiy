import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  it('renders the shop shell and loads match scores', () => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    const requests = http.match((request) => request.url.includes('api.openligadb.de/getmatchdata'));
    expect(requests.length).toBe(2);
    for (const request of requests) {
      request.flush([
        {
          matchID: 1,
          leagueShortcut: 'bl1',
          leagueName: 'Bundesliga',
          matchDateTimeUTC: '2026-12-13T18:30:00Z',
          matchIsFinished: true,
          team1: { teamId: 1, teamName: 'FC Bayern München' },
          team2: { teamId: 2, teamName: 'VfB Stuttgart' },
          matchResults: [{ resultName: 'Endergebnis', pointsTeam1: 2, pointsTeam2: 1, resultOrderID: 2 }],
        },
      ]);
    }
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('FotNotify');
    expect(compiled.textContent).toContain('Football scores');
    expect(compiled.textContent).toContain('FC Bayern München');

    fixture.destroy();
    http.verify();
  });
});

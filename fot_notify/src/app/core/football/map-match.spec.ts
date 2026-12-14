import { deriveStatus, mapOpenLigaMatch, safeHttpUrl } from './map-match';
import { OpenLigaMatch } from './football.models';

const kickoff = '2026-12-14T18:30:00Z';
const kickoffMs = Date.parse(kickoff);

describe('safeHttpUrl', () => {
  it('rejects embedded and oversized image payloads', () => {
    expect(safeHttpUrl('data:image/jpeg;base64,aaaa')).toBeNull();
    expect(safeHttpUrl(`https://example.com/${'a'.repeat(2100)}`)).toBeNull();
  });

  it('upgrades http artwork urls', () => {
    expect(safeHttpUrl('http://img.uefa.com/badge.png')).toBe('https://img.uefa.com/badge.png');
  });
});

describe('deriveStatus', () => {
  const base = { kickoffUtc: kickoff, finished: false, hasProgress: false };

  it('does not mark a match LIVE from the clock alone', () => {
    expect(deriveStatus(base, kickoffMs + 20 * 60 * 1000)).toBe('AWAITING');
  });

  it('marks LIVE only when the API reports progress inside the match window', () => {
    expect(deriveStatus({ ...base, hasProgress: true }, kickoffMs + 40 * 60 * 1000)).toBe('LIVE');
  });

  it('stops showing LIVE after the match window', () => {
    expect(deriveStatus({ ...base, hasProgress: true }, kickoffMs + 4 * 60 * 60 * 1000)).toBe('AWAITING');
  });

  it('keeps a finished match finished', () => {
    expect(deriveStatus({ ...base, finished: true, hasProgress: true }, kickoffMs + 10 * 60 * 1000)).toBe(
      'FINISHED',
    );
  });

  it('keeps future matches upcoming', () => {
    expect(deriveStatus(base, kickoffMs - 60 * 1000)).toBe('UPCOMING');
  });
});

describe('mapOpenLigaMatch', () => {
  const raw: OpenLigaMatch = {
    matchID: 10,
    leagueShortcut: 'bl1',
    leagueName: '1. Fußball-Bundesliga 2026/2027',
    matchDateTimeUTC: kickoff,
    matchIsFinished: true,
    team1: { teamId: 1, teamName: 'FC Bayern München', teamIconUrl: 'https://example.com/bayern.svg' },
    team2: { teamId: 2, teamName: 'VfB Stuttgart', teamIconUrl: 'data:image/png;base64,aaaa' },
    matchResults: [
      { resultName: 'Halbzeit', pointsTeam1: 1, pointsTeam2: 0, resultOrderID: 1 },
      { resultName: 'Endergebnis', pointsTeam1: 5, pointsTeam2: 1, resultOrderID: 2 },
    ],
    goals: [
      {
        matchMinute: 21,
        goalGetterName: 'D. Upamecano',
        scoreTeam1: 1,
        scoreTeam2: 0,
        scoringTeamId: 1,
        isPenalty: false,
        isOwnGoal: false,
      },
    ],
    location: { locationStadium: 'Allianz Arena', locationCity: 'München' },
    group: { groupName: '15. Spieltag' },
  };

  it('uses the final score and drops unusable logos', () => {
    const match = mapOpenLigaMatch(raw, 'Bundesliga');
    expect(match?.homeScore).toBe(5);
    expect(match?.awayScore).toBe(1);
    expect(match?.finished).toBe(true);
    expect(match?.homeLogo).toBe('https://example.com/bayern.svg');
    expect(match?.awayLogo).toBeNull();
    expect(match?.goals[0]?.scorer).toBe('D. Upamecano');
    expect(match?.venue).toBe('Allianz Arena');
  });

  it('does not invent a score for an upcoming fixture', () => {
    const upcoming = mapOpenLigaMatch(
      { ...raw, matchIsFinished: false, matchResults: [], goals: [] },
      'Bundesliga',
    );
    expect(upcoming?.homeScore).toBeNull();
    expect(upcoming?.finished).toBe(false);
  });
});

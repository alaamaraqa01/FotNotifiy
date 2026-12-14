import {
  FootballMatch,
  MatchFacts,
  MatchGoal,
  MatchStatus,
  OpenLigaMatch,
  OpenLigaResult,
} from './football.models';

/** A match is only LIVE inside a normal match window and only with an API progress signal. */
export const LIVE_WINDOW_MS = 130 * 60 * 1000;

export function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2000 || trimmed.startsWith('data:')) {
    return null;
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return null;
    }
    if (url.protocol === 'http:') {
      url.protocol = 'https:';
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function currentFootballSeason(now = new Date()): number {
  return now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
}

export function deriveStatus(
  facts: Pick<MatchFacts, 'finished' | 'kickoffUtc' | 'hasProgress'>,
  now: number,
): MatchStatus {
  const kickoff = Date.parse(facts.kickoffUtc);
  if (Number.isNaN(kickoff)) {
    return 'AWAITING';
  }
  if (facts.finished) {
    return 'FINISHED';
  }
  if (now < kickoff) {
    return 'UPCOMING';
  }
  if (facts.hasProgress && now - kickoff <= LIVE_WINDOW_MS) {
    return 'LIVE';
  }
  return 'AWAITING';
}

export function decorateMatch(facts: MatchFacts, now: number): FootballMatch {
  const status = deriveStatus(facts, now);
  const hideScore = status === 'UPCOMING';
  return {
    ...facts,
    status,
    homeScore: hideScore ? null : facts.homeScore,
    awayScore: hideScore ? null : facts.awayScore,
  };
}

export function mapOpenLigaMatch(raw: OpenLigaMatch, competition: string): MatchFacts | null {
  if (!raw?.matchID || !raw.team1?.teamName || !raw.team2?.teamName) {
    return null;
  }

  const kickoffUtc = toIso(raw.matchDateTimeUTC) ?? toIso(raw.matchDateTime);
  if (!kickoffUtc) {
    return null;
  }

  const results = raw.matchResults ?? [];
  const goals = raw.goals ?? [];
  const hasFinal = results.some((result) => /endergebnis/i.test(result.resultName ?? ''));
  const finished = Boolean(raw.matchIsFinished) || hasFinal;
  const hasProgress = results.length > 0 || goals.length > 0;
  const score = pickScore(results, finished);

  return {
    id: `${raw.leagueShortcut || competition}-${raw.matchID}`,
    competition,
    competitionName: raw.leagueName?.trim() || competition,
    matchday: raw.group?.groupName?.trim() || null,
    kickoffUtc,
    homeName: raw.team1.teamName.trim(),
    awayName: raw.team2.teamName.trim(),
    homeLogo: safeHttpUrl(raw.team1.teamIconUrl),
    awayLogo: safeHttpUrl(raw.team2.teamIconUrl),
    homeTeamId: raw.team1.teamId,
    awayTeamId: raw.team2.teamId,
    finished,
    hasProgress,
    homeScore: score.home,
    awayScore: score.away,
    venue: raw.location?.locationStadium?.trim() || null,
    city: raw.location?.locationCity?.trim() || null,
    goals: goals
      .map((goal) => mapGoal(goal, raw.team1?.teamId, raw.team2?.teamId))
      .sort((a, b) => (a.minute ?? 999) - (b.minute ?? 999)),
    sourceUpdatedAt: raw.lastUpdateDateTime ?? null,
    source: 'openligadb',
  };
}

export function buildScoreboard(
  matches: FootballMatch[],
  finishedCount = 6,
  upcomingCount = 6,
): FootballMatch[] {
  const live = matches
    .filter((match) => match.status === 'LIVE')
    .sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc));
  const finished = matches
    .filter((match) => match.status === 'FINISHED')
    .sort((a, b) => b.kickoffUtc.localeCompare(a.kickoffUtc))
    .slice(0, finishedCount);
  const upcoming = matches
    .filter((match) => match.status === 'UPCOMING')
    .sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc))
    .slice(0, upcomingCount);
  return [...live, ...finished, ...upcoming];
}

function pickScore(
  results: OpenLigaResult[],
  finished: boolean,
): { home: number | null; away: number | null } {
  if (!results.length) {
    return { home: null, away: null };
  }
  const ordered = [...results].sort((a, b) => (a.resultOrderID ?? 0) - (b.resultOrderID ?? 0));
  const finalResult = [...ordered].reverse().find((result) => /endergebnis/i.test(result.resultName ?? ''));
  const chosen = finished && finalResult ? finalResult : ordered[ordered.length - 1];
  if (typeof chosen?.pointsTeam1 !== 'number' || typeof chosen.pointsTeam2 !== 'number') {
    return { home: null, away: null };
  }
  return { home: chosen.pointsTeam1, away: chosen.pointsTeam2 };
}

function mapGoal(
  goal: NonNullable<OpenLigaMatch['goals']>[number],
  homeTeamId: number | undefined,
  awayTeamId: number | undefined,
): MatchGoal {
  const side =
    goal.scoringTeamId && goal.scoringTeamId === homeTeamId
      ? 'home'
      : goal.scoringTeamId && goal.scoringTeamId === awayTeamId
        ? 'away'
        : 'unknown';
  const home = typeof goal.scoreTeam1 === 'number' ? goal.scoreTeam1 : null;
  const away = typeof goal.scoreTeam2 === 'number' ? goal.scoreTeam2 : null;
  return {
    minute: typeof goal.matchMinute === 'number' ? goal.matchMinute : null,
    scorer: goal.goalGetterName?.trim() || 'Unknown scorer',
    side,
    penalty: Boolean(goal.isPenalty),
    ownGoal: Boolean(goal.isOwnGoal),
    score: home === null || away === null ? '' : `${home}–${away}`,
  };
}

function toIso(value: string | undefined): string | null {
  if (!value) {
    return null;
  }
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    return null;
  }
  return new Date(parsed).toISOString();
}

export type MatchStatus = 'LIVE' | 'FINISHED' | 'UPCOMING' | 'AWAITING';

export type KitSlot = 'home' | 'away';

export interface MatchGoal {
  minute: number | null;
  scorer: string;
  side: 'home' | 'away' | 'unknown';
  penalty: boolean;
  ownGoal: boolean;
  score: string;
}

/** Facts taken from the API. Match status is derived later so cached data cannot stay LIVE. */
export interface MatchFacts {
  id: string;
  competition: string;
  competitionName: string;
  matchday: string | null;
  kickoffUtc: string;
  homeName: string;
  awayName: string;
  homeLogo: string | null;
  awayLogo: string | null;
  homeTeamId: number;
  awayTeamId: number;
  finished: boolean;
  hasProgress: boolean;
  homeScore: number | null;
  awayScore: number | null;
  venue: string | null;
  city: string | null;
  goals: MatchGoal[];
  sourceUpdatedAt: string | null;
  source: 'openligadb';
}

export interface FootballMatch extends MatchFacts {
  status: MatchStatus;
}

export interface ClubArtwork {
  key: string;
  name: string;
  teamId: string | null;
  badgeUrl: string | null;
  kits: Partial<Record<KitSlot, KitArtwork>>;
}

export interface KitArtwork {
  imageUrl: string;
  season: string | null;
  typeLabel: string;
}

export interface SportsDbTeam {
  idTeam: string;
  strTeam: string;
  strSport: string | null;
  strLeague: string | null;
  strBadge: string | null;
  strTeamBadge?: string | null;
}

export interface SportsDbEquipment {
  idEquipment?: string;
  idTeam?: string;
  strSeason?: string | null;
  strEquipment?: string | null;
  strType?: string | null;
}

export interface OpenLigaTeam {
  teamId: number;
  teamName: string;
  shortName?: string;
  teamIconUrl?: string;
}

export interface OpenLigaResult {
  resultName?: string;
  pointsTeam1?: number;
  pointsTeam2?: number;
  resultOrderID?: number;
}

export interface OpenLigaGoal {
  scoreTeam1?: number;
  scoreTeam2?: number;
  matchMinute?: number | null;
  goalGetterName?: string | null;
  scoringTeamId?: number;
  isPenalty?: boolean;
  isOwnGoal?: boolean;
}

export interface OpenLigaMatch {
  matchID: number;
  matchDateTime?: string;
  matchDateTimeUTC?: string;
  leagueName?: string;
  leagueShortcut?: string;
  group?: { groupName?: string };
  team1?: OpenLigaTeam;
  team2?: OpenLigaTeam;
  lastUpdateDateTime?: string;
  matchIsFinished?: boolean;
  matchResults?: OpenLigaResult[];
  goals?: OpenLigaGoal[];
  location?: { locationCity?: string; locationStadium?: string } | null;
}

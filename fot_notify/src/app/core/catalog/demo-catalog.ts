import { KitSlot } from '../football/football.models';

/**
 * Commercial fields for the jersey edit.
 * TheSportsDB supplies kit artwork only. It does not sell products.
 * Every price, rating, popularity rank, and stock count below is demo data.
 */
export const JERSEY_SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;
export type JerseySize = (typeof JERSEY_SIZES)[number];

export interface ClubDefinition {
  key: string;
  name: string;
  queries: string[];
  homePrice: number;
  awayPrice: number;
  homeRating: number;
  awayRating: number;
  homePopularity: number;
  awayPopularity: number;
}

export const FOOTBALL_CLUBS: ClubDefinition[] = [
  {
    key: 'real-madrid',
    name: 'Real Madrid',
    queries: ['Real Madrid'],
    homePrice: 69.9,
    awayPrice: 64.9,
    homeRating: 4.8,
    awayRating: 4.6,
    homePopularity: 99,
    awayPopularity: 90,
  },
  {
    key: 'barcelona',
    name: 'Barcelona',
    queries: ['Barcelona'],
    homePrice: 67.9,
    awayPrice: 62.9,
    homeRating: 4.7,
    awayRating: 4.5,
    homePopularity: 97,
    awayPopularity: 88,
  },
  {
    key: 'manchester-united',
    name: 'Manchester United',
    queries: ['Manchester United', 'Man United'],
    homePrice: 64.9,
    awayPrice: 59.9,
    homeRating: 4.6,
    awayRating: 4.4,
    homePopularity: 94,
    awayPopularity: 86,
  },
  {
    key: 'manchester-city',
    name: 'Manchester City',
    queries: ['Manchester City', 'Man City'],
    homePrice: 66.9,
    awayPrice: 61.9,
    homeRating: 4.7,
    awayRating: 4.5,
    homePopularity: 96,
    awayPopularity: 87,
  },
  {
    key: 'liverpool',
    name: 'Liverpool',
    queries: ['Liverpool'],
    homePrice: 65.9,
    awayPrice: 60.9,
    homeRating: 4.8,
    awayRating: 4.6,
    homePopularity: 95,
    awayPopularity: 89,
  },
  {
    key: 'arsenal',
    name: 'Arsenal',
    queries: ['Arsenal'],
    homePrice: 63.9,
    awayPrice: 58.9,
    homeRating: 4.6,
    awayRating: 4.4,
    homePopularity: 93,
    awayPopularity: 84,
  },
  {
    key: 'chelsea',
    name: 'Chelsea',
    queries: ['Chelsea'],
    homePrice: 61.9,
    awayPrice: 56.9,
    homeRating: 4.5,
    awayRating: 4.3,
    homePopularity: 90,
    awayPopularity: 82,
  },
  {
    key: 'bayern-munich',
    name: 'Bayern Munich',
    queries: ['Bayern Munich', 'Bayern München'],
    homePrice: 68.9,
    awayPrice: 63.9,
    homeRating: 4.8,
    awayRating: 4.6,
    homePopularity: 98,
    awayPopularity: 91,
  },
  {
    key: 'psg',
    name: 'Paris Saint-Germain',
    queries: ['Paris Saint-Germain', 'Paris SG'],
    homePrice: 66.9,
    awayPrice: 61.9,
    homeRating: 4.5,
    awayRating: 4.3,
    homePopularity: 92,
    awayPopularity: 85,
  },
  {
    key: 'ac-milan',
    name: 'AC Milan',
    queries: ['AC Milan', 'Milan'],
    homePrice: 59.9,
    awayPrice: 54.9,
    homeRating: 4.4,
    awayRating: 4.2,
    homePopularity: 88,
    awayPopularity: 80,
  },
];

export interface DemoOffer {
  id: string;
  clubKey: string;
  clubName: string;
  slot: KitSlot;
  name: string;
  price: number;
  currency: 'USD';
  priceSource: 'demo-catalog';
  rating: number;
  popularity: number;
  sizes: JerseySize[];
  stock: Record<JerseySize, number>;
}

export interface JerseyProduct extends DemoOffer {
  imageUrl: string | null;
  imageSeason: string | null;
  badgeUrl: string | null;
  artworkSource: 'thesportsdb' | 'unavailable';
}

export function demoStock(seed: string): Record<JerseySize, number> {
  let hash = 0;
  for (const char of seed) {
    hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  }
  const stock = {} as Record<JerseySize, number>;
  JERSEY_SIZES.forEach((size, index) => {
    const bucket = (hash >> (index * 3)) & 7;
    stock[size] = bucket === 0 ? 0 : bucket + 2;
  });
  return stock;
}

export function buildDemoOffers(): DemoOffer[] {
  return FOOTBALL_CLUBS.flatMap((club) =>
    (['home', 'away'] as const).map((slot) => ({
      id: `${club.key}-${slot}`,
      clubKey: club.key,
      clubName: club.name,
      slot,
      name: `${club.name} ${slot === 'home' ? 'Home' : 'Away'} Jersey`,
      price: slot === 'home' ? club.homePrice : club.awayPrice,
      currency: 'USD' as const,
      priceSource: 'demo-catalog' as const,
      rating: slot === 'home' ? club.homeRating : club.awayRating,
      popularity: slot === 'home' ? club.homePopularity : club.awayPopularity,
      sizes: [...JERSEY_SIZES],
      stock: demoStock(`${club.key}-${slot}`),
    })),
  );
}

export const DEMO_OFFERS = buildDemoOffers();

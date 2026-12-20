/** Demo values. A real shop must take these from the server, never from the browser. */
export interface EarnOption {
  id: string;
  title: string;
  /** How many ads in a row. */
  ads: number;
  /** How long each ad stays before the learner can continue. */
  seconds: number;
  tokens: number;
}

export interface CoinPack {
  id: string;
  tokenCost: number;
  coins: number;
}

export const EARN_OPTIONS: EarnOption[] = [
  { id: 'ad-1', title: '1 ad', ads: 1, seconds: 5, tokens: 10 },
  { id: 'video-1', title: '1 video ad', ads: 1, seconds: 15, tokens: 25 },
  { id: 'video-3', title: '3 video ads', ads: 3, seconds: 15, tokens: 80 },
];

export const COIN_PACKS: CoinPack[] = [
  { id: 'coins-100', tokenCost: 10, coins: 100 },
  { id: 'coins-550', tokenCost: 50, coins: 550 },
  { id: 'coins-1200', tokenCost: 100, coins: 1200 },
  { id: 'coins-6500', tokenCost: 500, coins: 6500 },
];

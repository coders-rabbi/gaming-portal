/** Demo prices. A real shop must take these from the server, never from the browser. */
export interface DepositPack {
  id: string;
  tokens: number;
  priceBdt: number;
}

export interface CoinPack {
  id: string;
  tokenCost: number;
  coins: number;
}

export const DEPOSIT_PACKS: DepositPack[] = [
  { id: 'tokens-100', tokens: 100, priceBdt: 100 },
  { id: 'tokens-500', tokens: 500, priceBdt: 480 },
  { id: 'tokens-1000', tokens: 1000, priceBdt: 900 },
  { id: 'tokens-2500', tokens: 2500, priceBdt: 2100 },
];

export const COIN_PACKS: CoinPack[] = [
  { id: 'coins-100', tokenCost: 10, coins: 100 },
  { id: 'coins-550', tokenCost: 50, coins: 550 },
  { id: 'coins-1200', tokenCost: 100, coins: 1200 },
  { id: 'coins-6500', tokenCost: 500, coins: 6500 },
];

export const PAYMENT_METHODS = ['bKash', 'Nagad', 'Card'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

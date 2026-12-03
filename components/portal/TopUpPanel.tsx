"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { Coins, Crown, History, Info } from 'lucide-react';
import { usePortal } from '@/components/portal/PortalProvider';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  COIN_PACKS,
  DEPOSIT_PACKS,
  PAYMENT_METHODS,
  type CoinPack,
  type DepositPack,
  type PaymentMethod,
} from '@/data/wallet';

type PendingOrder =
  | { kind: 'deposit'; pack: DepositPack }
  | { kind: 'coins'; pack: CoinPack };

const CARD = 'bg-surface rounded-2xl border border-line p-5 sm:p-6';
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD54F]';
const format = (value: number) => value.toLocaleString('en-US');

export function TopUpPanel() {
  const { isLoggedIn, hydrated, wallet, depositTokens, buyCoins } = usePortal();
  const [method, setMethod] = useState<PaymentMethod>('bKash');
  const [order, setOrder] = useState<PendingOrder | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [notice, setNotice] = useState('');

  if (!hydrated) return null;

  if (!isLoggedIn) {
    return (
      <div className={`${CARD} text-center py-12`}>
        <h2 className="font-display text-2xl font-bold uppercase text-ink">Log in to top up</h2>
        <p className="mt-2 text-sm text-subtle">Your tokens and coins are tied to your account.</p>
        <Link
          href="/login"
          className="mt-5 inline-flex items-center justify-center h-10 px-6 rounded-full bg-[#FFD54F] text-[#172554] text-sm font-bold hover:bg-[#FFC928] transition-colors"
        >
          Login
        </Link>
      </div>
    );
  }

  const openOrder = (next: PendingOrder) => {
    setNotice('');
    setOrder(next);
    setDialogOpen(true);
  };

  const confirmOrder = () => {
    if (!order) return;
    if (order.kind === 'deposit') {
      depositTokens(order.pack.tokens, `Deposit ৳${format(order.pack.priceBdt)} via ${method} (demo)`);
      setNotice(`${format(order.pack.tokens)} tokens added to your wallet.`);
    } else if (buyCoins(order.pack.tokenCost, order.pack.coins)) {
      setNotice(`${format(order.pack.coins)} coins added to your wallet.`);
    } else {
      setNotice('Not enough tokens. Deposit first.');
    }
    setDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      <p className="flex items-start gap-2.5 rounded-xl border border-[#FFD54F]/40 bg-[#FFD54F]/10 px-4 py-3 text-sm text-ink">
        <Info className="w-4 h-4 mt-0.5 shrink-0 text-highlight" aria-hidden="true" />
        Demo mode: no real money is charged. Ask a parent or guardian before buying anything.
      </p>

      <div className="grid grid-cols-2 gap-4">
        <Balance label="Tokens" value={wallet.tokens} icon={<Crown className="w-5 h-5" />} tone="bg-[#8B5CF6] text-white" />
        <Balance label="Coins" value={wallet.coins} icon={<Coins className="w-5 h-5" />} tone="bg-[#FFD54F] text-[#172554]" />
      </div>

      <p role="status" className={notice ? 'text-sm font-semibold text-success' : 'sr-only'}>
        {notice}
      </p>

      {/* Step 1: money -> tokens */}
      <section aria-labelledby="deposit-heading" className={CARD}>
        <h2 id="deposit-heading" className="font-display text-2xl font-bold uppercase text-ink">
          Deposit &amp; get tokens
        </h2>
        <p className="mt-1 text-sm text-subtle">Tokens can only be bought with a deposit.</p>

        <fieldset className="mt-4">
          <legend className="text-xs font-bold uppercase tracking-wider text-subtle mb-2">
            Payment method
          </legend>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={method === item}
                onClick={() => setMethod(item)}
                className={`h-10 px-5 rounded-full text-sm font-semibold border transition-colors cursor-pointer ${FOCUS} ${
                  method === item
                    ? 'bg-[#FFD54F] border-[#FFD54F] text-[#172554]'
                    : 'border-line-strong text-ink hover:bg-soft'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-5 grid grid-cols-2 xl:grid-cols-4 gap-3">
          {DEPOSIT_PACKS.map((pack) => (
            <div key={pack.id} className="rounded-xl bg-soft border border-line p-4 text-center">
              <Crown className="w-6 h-6 mx-auto text-[#A78BFA]" aria-hidden="true" />
              <p className="mt-2 font-heading text-xl font-bold text-ink tabular-nums">{format(pack.tokens)}</p>
              <p className="text-xs text-subtle">Tokens</p>
              <Button
                type="button"
                onClick={() => openOrder({ kind: 'deposit', pack })}
                className="mt-3 w-full h-10 rounded-full bg-[#FFD54F] text-[#172554] hover:bg-[#FFC928] font-bold cursor-pointer"
              >
                ৳{format(pack.priceBdt)}
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* Step 2: tokens -> coins */}
      <section aria-labelledby="coins-heading" className={CARD}>
        <h2 id="coins-heading" className="font-display text-2xl font-bold uppercase text-ink">
          Buy coins with tokens
        </h2>
        <p className="mt-1 text-sm text-subtle">Bigger packs give bonus coins.</p>

        <div className="mt-5 grid grid-cols-2 xl:grid-cols-4 gap-3">
          {COIN_PACKS.map((pack) => {
            const missing = pack.tokenCost - wallet.tokens;
            return (
              <div key={pack.id} className="rounded-xl bg-soft border border-line p-4 text-center">
                <Coins className="w-6 h-6 mx-auto text-highlight" aria-hidden="true" />
                <p className="mt-2 font-heading text-xl font-bold text-ink tabular-nums">{format(pack.coins)}</p>
                <p className="text-xs text-subtle">Coins</p>
                <Button
                  type="button"
                  disabled={missing > 0}
                  onClick={() => openOrder({ kind: 'coins', pack })}
                  className="mt-3 w-full h-10 rounded-full bg-[#FFD54F] text-[#172554] hover:bg-[#FFC928] font-bold cursor-pointer"
                >
                  {format(pack.tokenCost)} Tokens
                </Button>
                {missing > 0 && (
                  <p className="mt-2 text-xs text-danger">Need {format(missing)} more tokens</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="history-heading" className={CARD}>
        <h2 id="history-heading" className="flex items-center gap-2 font-heading text-lg font-bold text-ink">
          <History className="w-4 h-4 text-link" aria-hidden="true" />
          Recent transactions
        </h2>
        {wallet.history.length === 0 ? (
          <p className="mt-3 text-sm text-subtle">No transactions yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {wallet.history.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span className="min-w-0">
                  <span className="block text-ink truncate">{item.label}</span>
                  <span className="block text-xs text-subtle">{item.at}</span>
                </span>
                <span className="shrink-0 text-right font-mono tabular-nums">
                  <span className={`block ${item.tokens < 0 ? 'text-danger' : 'text-success'}`}>
                    {item.tokens > 0 ? '+' : ''}{format(item.tokens)} tokens
                  </span>
                  {item.coins > 0 && <span className="block text-highlight">+{format(item.coins)} coins</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-surface text-ink p-5">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-bold uppercase">Confirm purchase</DialogTitle>
            <DialogDescription className="text-subtle">
              {order?.kind === 'deposit' &&
                `Deposit ৳${format(order.pack.priceBdt)} via ${method} for ${format(order.pack.tokens)} tokens. Demo mode: nothing is charged.`}
              {order?.kind === 'coins' &&
                `Spend ${format(order.pack.tokenCost)} tokens for ${format(order.pack.coins)} coins.`}
            </DialogDescription>
          </DialogHeader>
          <Button
            type="button"
            onClick={confirmOrder}
            className="h-11 rounded-full bg-[#FFD54F] text-[#172554] hover:bg-[#FFC928] font-bold cursor-pointer"
          >
            Confirm
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Balance({ label, value, icon, tone }: { label: string; value: number; icon: React.ReactNode; tone: string }) {
  return (
    <div className={`${CARD} flex items-center gap-3`}>
      <span className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${tone}`} aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs text-subtle">{label}</p>
        <p className="font-heading text-xl sm:text-2xl font-bold text-ink tabular-nums">{format(value)}</p>
      </div>
    </div>
  );
}

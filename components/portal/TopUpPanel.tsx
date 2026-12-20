"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { Coins, Crown, History, Info } from 'lucide-react';
import { EarnAdDialog } from '@/components/portal/EarnAdDialog';
import { usePortal } from '@/components/portal/PortalProvider';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { COIN_PACKS, EARN_OPTIONS, type CoinPack, type EarnOption } from '@/data/wallet';

const CARD = 'bg-surface rounded-2xl border border-line p-5 sm:p-6';
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kl-violet';
const format = (value: number) => value.toLocaleString('en-US');

export function TopUpPanel() {
  const { isLoggedIn, hydrated, wallet, earnTokens, buyCoins } = usePortal();
  const [order, setOrder] = useState<CoinPack | null>(null);
  const [earning, setEarning] = useState<EarnOption | null>(null);
  const [earnOpen, setEarnOpen] = useState(false);
  const [earnRun, setEarnRun] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [notice, setNotice] = useState('');

  if (!hydrated) return null;

  if (!isLoggedIn) {
    return (
      <div className={`${CARD} text-center py-12`}>
        <h2 className="font-display text-2xl font-bold uppercase text-ink">Log in to earn tokens</h2>
        <p className="mt-2 text-sm text-subtle">Your tokens and coins are tied to your account.</p>
        <Link
          href="/learner-login"
          className="mt-5 inline-flex items-center justify-center h-10 px-6 rounded-full bg-kl-violet text-white text-sm font-bold hover:bg-[#9D74F8] transition-colors"
        >
          Login
        </Link>
      </div>
    );
  }

  const openEarn = (option: EarnOption) => {
    setNotice('');
    setEarning(option);
    setEarnRun((run) => run + 1);
    setEarnOpen(true);
  };

  const completeEarn = (option: EarnOption) => {
    earnTokens(option.tokens, `Watched ${option.title}`);
    setNotice(`${format(option.tokens)} tokens added to your wallet.`);
    setEarnOpen(false);
  };

  const openOrder = (next: CoinPack) => {
    setNotice('');
    setOrder(next);
    setDialogOpen(true);
  };

  const confirmOrder = () => {
    if (!order) return;
    if (buyCoins(order.tokenCost, order.coins)) {
      setNotice(`${format(order.coins)} coins added to your wallet.`);
    } else {
      setNotice('Not enough tokens. Earn some first.');
    }
    setDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      <p className="flex items-start gap-2.5 rounded-xl border border-kl-violet/40 bg-kl-violet/10 px-4 py-3 text-sm text-ink">
        <Info className="w-4 h-4 mt-0.5 shrink-0 text-highlight" aria-hidden="true" />
        Demo mode: tokens and coins have no real money value.
      </p>

      <div className="grid grid-cols-2 gap-4">
        <Balance label="Tokens" value={wallet.tokens} icon={<Crown className="w-5 h-5" />} tone="bg-[#8B5CF6] text-white" />
        <Balance label="Coins" value={wallet.coins} icon={<Coins className="w-5 h-5" />} tone="bg-[#FFD54F] text-[#172554]" />
      </div>

      <p role="status" className={notice ? 'text-sm font-semibold text-success' : 'sr-only'}>
        {notice}
      </p>

      {/* Step 1: ads -> tokens */}
      <section aria-labelledby="earn-heading" className={CARD}>
        <h2 id="earn-heading" className="font-display text-2xl font-bold uppercase text-ink">
          Earn Token
        </h2>
        <p className="mt-1 text-sm text-subtle">Watch ads to earn free tokens.</p>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {EARN_OPTIONS.map((option) => (
            <div key={option.id} className="flex flex-col rounded-xl bg-soft border border-line p-4 text-center">
              <Crown className="w-6 h-6 mx-auto text-[#A78BFA]" aria-hidden="true" />
              <p className="mt-2 font-heading text-xl font-bold text-ink tabular-nums">+{format(option.tokens)}</p>
              <p className="text-xs text-subtle">Tokens</p>
              <p className="mt-2 mb-3 text-sm font-semibold text-ink">Watch {option.title}</p>
              <Button
                type="button"
                onClick={() => openEarn(option)}
                aria-label={`Earn ${option.tokens} tokens: watch ${option.title}`}
                className="mt-auto w-full h-10 rounded-full bg-kl-violet text-white hover:bg-[#9D74F8] font-bold cursor-pointer"
              >
                Earn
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
                  onClick={() => openOrder(pack)}
                  className="mt-3 w-full h-10 rounded-full bg-kl-violet text-white hover:bg-[#9D74F8] font-bold cursor-pointer"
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
              {order && `Spend ${format(order.tokenCost)} tokens for ${format(order.coins)} coins.`}
            </DialogDescription>
          </DialogHeader>
          <Button
            type="button"
            onClick={confirmOrder}
            className="h-11 rounded-full bg-kl-violet text-white hover:bg-[#9D74F8] font-bold cursor-pointer"
          >
            Confirm
          </Button>
        </DialogContent>
      </Dialog>

      <EarnAdDialog option={earning} open={earnOpen} runId={earnRun} onOpenChange={setEarnOpen} onComplete={completeEarn} />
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

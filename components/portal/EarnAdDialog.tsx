"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { NativeAd } from "@/components/ads/NativeAd";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { EarnOption } from "@/data/wallet";

/** How long to wait for an ad before saying it could not load. */
const LOAD_TIMEOUT_MS = 10_000;

const PRIMARY =
  "h-11 rounded-full bg-kl-violet text-white hover:bg-[#9D74F8] font-bold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed";

interface EarnAdDialogProps {
  option: EarnOption | null;
  open: boolean;
  /** Changes on every "Earn" click, so each run starts from the first ad. */
  runId: number;
  onOpenChange: (open: boolean) => void;
  /** Called once, after every ad of the option has been watched. */
  onComplete: (option: EarnOption) => void;
}

/** Shows the ads for one earn option. Closing early gives no reward. */
export function EarnAdDialog({
  option,
  open,
  runId,
  onOpenChange,
  onComplete,
}: EarnAdDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-surface text-ink p-5 sm:max-w-md max-h-[90svh] overflow-y-auto">
        {option && <AdRun key={runId} option={option} onComplete={onComplete} />}
      </DialogContent>
    </Dialog>
  );
}

function AdRun({
  option,
  onComplete,
}: {
  option: EarnOption;
  onComplete: (option: EarnOption) => void;
}) {
  const [step, setStep] = useState(0);
  const claimed = useRef(false);
  const isLast = step === option.ads - 1;

  const next = () => {
    if (!isLast) {
      setStep((s) => s + 1);
    } else if (!claimed.current) {
      claimed.current = true;
      onComplete(option);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-display text-2xl font-bold uppercase">
          {option.ads > 1 ? `Ad ${step + 1} of ${option.ads}` : "Watch the ad"}
        </DialogTitle>
        <DialogDescription className="text-subtle">
          Keep this open until the timer ends to get {option.tokens} tokens.
        </DialogDescription>
      </DialogHeader>
      <AdStep
        key={step}
        seconds={option.seconds}
        actionLabel={isLast ? `Claim ${option.tokens} tokens` : "Next ad"}
        onDone={next}
      />
    </>
  );
}

function AdStep({
  seconds,
  actionLabel,
  onDone,
}: {
  seconds: number;
  actionLabel: string;
  onDone: () => void;
}) {
  const [ready, setReady] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [left, setLeft] = useState(seconds);
  const handleFilled = useCallback(() => setReady(true), []);

  useEffect(() => {
    const id = window.setTimeout(() => setTimedOut(true), LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(id);
  }, []);

  // The countdown only runs while an ad is on screen and the tab is visible
  useEffect(() => {
    if (!ready) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setLeft((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [ready]);

  return (
    <>
      {/* Video ad slots also use the native banner until a video ad API exists */}
      <NativeAd onFilled={handleFilled} />

      {!ready && (
        <p role="status" className="py-6 text-center text-sm text-subtle">
          {timedOut
            ? "The ad could not load. Turn off any ad blocker and try again."
            : "Loading ad..."}
        </p>
      )}

      <Button
        type="button"
        disabled={!ready || left > 0}
        onClick={onDone}
        className={PRIMARY}
      >
        {ready && left > 0 ? `Wait ${left}s` : actionLabel}
      </Button>
    </>
  );
}

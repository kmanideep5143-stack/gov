import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Crosshair,
  RotateCcw,
  ShieldAlert,
  XCircle,
  Zap,
} from "lucide-react";
import { INITIAL_TRIAGE_ITEMS } from "../data/seedData";
import { fetchTriageItems, scoreTriage } from "../lib/api";
import { useGovPrep } from "../context/GovPrepContext";
import type { TriageDecision, TriageItem, TriageScoreResult } from "../types";

const WINDOW_MS = 15000;

export function TriageView() {
  const { addXp, showToast } = useGovPrep();

  const [items, setItems] = useState<TriageItem[]>(INITIAL_TRIAGE_ITEMS);
  const [idx, setIdx] = useState(0);
  const [remainingMs, setRemainingMs] = useState(WINDOW_MS);
  const [decisions, setDecisions] = useState<TriageDecision[]>([]);
  const [result, setResult] = useState<TriageScoreResult | null>(null);
  const startRef = useRef<number>(performance.now());
  const lockedRef = useRef(false);

  useEffect(() => {
    void fetchTriageItems().then((res) => {
      if (res.items.length > 0) setItems(res.items);
    });
  }, []);

  const currentItem = items[idx];

  const handleDecision = useCallback(
    async (action: "ATTEMPT" | "SKIP") => {
      if (!currentItem || result || lockedRef.current) return;
      lockedRef.current = true;
      const decisionMs = Math.min(
        WINDOW_MS,
        Math.round(performance.now() - startRef.current),
      );
      const nextDecisions: TriageDecision[] = [
        ...decisions,
        { item_id: currentItem.id, action, decision_ms: decisionMs },
      ];
      setDecisions(nextDecisions);

      if (idx + 1 >= items.length) {
        const scored = await scoreTriage(nextDecisions);
        setResult(scored);
        addXp(Math.round(scored.selection_iq * 0.8));
        showToast(`Selection IQ: ${scored.selection_iq}/100`);
      } else {
        setIdx((prev) => prev + 1);
        startRef.current = performance.now();
        setRemainingMs(WINDOW_MS);
      }
      lockedRef.current = false;
    },
    [currentItem, decisions, idx, items.length, result, addXp, showToast],
  );

  // 15-Second Countdown Tick
  useEffect(() => {
    if (result || !currentItem) return;
    startRef.current = performance.now();
    setRemainingMs(WINDOW_MS);
    const timer = window.setInterval(() => {
      const left = Math.max(0, WINDOW_MS - (performance.now() - startRef.current));
      setRemainingMs(left);
      if (left <= 0) {
        void handleDecision("SKIP");
      }
    }, 60);
    return () => window.clearInterval(timer);
  }, [idx, result, currentItem, handleDecision]);

  // Keyboard shortcuts [A] and [S]
  useEffect(() => {
    if (result) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === "a") {
        e.preventDefault();
        void handleDecision("ATTEMPT");
      } else if (key === "s") {
        e.preventDefault();
        void handleDecision("SKIP");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [result, handleDecision]);

  function restart() {
    setIdx(0);
    setDecisions([]);
    setResult(null);
    startRef.current = performance.now();
    setRemainingMs(WINDOW_MS);
  }

  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const progress = remainingMs / WINDOW_MS;
  const strokeOffset = circumference * (1 - progress);
  const ringStroke =
    remainingMs > 7000
      ? "#48C8FF"
      : remainingMs > 3500
        ? "#FBBF24"
        : "#FB7185";

  if (result) {
    return (
      <div className="h-full flex flex-col gap-3.5 min-h-0">
        {/* Top Summary KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
          <div className="aurora-panel rounded-2xl p-4">
            <div className="text-xs text-[#929BB5]">Selection IQ</div>
            <div className="mt-1 font-mono text-3xl font-bold text-[#B9F36A] tabular-nums">
              {result.selection_iq}
              <span className="text-sm text-[#929BB5]">/100</span>
            </div>
          </div>
          <div className="aurora-panel rounded-2xl p-4">
            <div className="text-xs text-[#929BB5]">Optimal Calls</div>
            <div className="mt-1 font-mono text-3xl font-bold text-[#F5F6FF] tabular-nums">
              {result.correct_decisions}/{result.total}
            </div>
          </div>
          <div className="aurora-panel rounded-2xl p-4">
            <div className="text-xs text-[#929BB5]">Traps Avoided</div>
            <div className="mt-1 font-mono text-3xl font-bold text-[#48C8FF] tabular-nums">
              {result.traps_avoided}
            </div>
          </div>
          <div className="aurora-panel rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-[#929BB5]">Sitters Caught</div>
              <div className="mt-1 font-mono text-3xl font-bold text-[#9B8CFF] tabular-nums">
                {result.sitters_caught}
              </div>
            </div>
            <button
              type="button"
              onClick={restart}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#9B8CFF] px-3.5 py-2 text-xs font-semibold text-[#080B18] hover:brightness-110"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Retry
            </button>
          </div>
        </div>

        {/* Internally-Scrolling Audit Table */}
        <section className="flex-1 min-h-0 aurora-panel rounded-2xl flex flex-col overflow-hidden">
          <div className="border-b border-white/[0.07] px-4 py-3 shrink-0 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-[#F5F6FF]">
              Question Selection Audit Trail
            </h2>
            <span className="font-mono text-[11px] text-[#929BB5]">
              Pass-1 Ego-Trap Elimination Report
            </span>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto thin-scroll">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-[#121833] text-[10.5px] font-mono text-[#929BB5]">
                <tr className="border-b border-white/[0.08]">
                  <th className="py-2.5 px-4">Topic</th>
                  <th className="py-2.5 px-3">Your Call</th>
                  <th className="py-2.5 px-3">Optimal</th>
                  <th className="py-2.5 px-3 text-right">Speed</th>
                  <th className="py-2.5 px-4">Tactical Reason</th>
                </tr>
              </thead>
              <tbody>
                {result.audit.map((row) => (
                  <tr
                    key={row.item_id}
                    className="border-b border-white/[0.05] hover:bg-white/[0.02]"
                  >
                    <td className="py-2.5 px-4 font-medium text-[#F5F6FF]">
                      <div className="flex items-center gap-2">
                        {row.is_optimal ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#B9F36A]" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                        )}
                        <span>{row.topic}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono">
                      <span
                        className={
                          row.action === "ATTEMPT"
                            ? "text-[#B9F36A]"
                            : "text-[#FBBF24]"
                        }
                      >
                        {row.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[#48C8FF]">
                      {row.recommended_action}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#C8D0E8]">
                      {(row.decision_ms / 1000).toFixed(1)}s
                    </td>
                    <td className="py-2.5 px-4 text-[#929BB5]">{row.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="h-full aurora-panel rounded-2xl p-6 flex flex-col justify-between gap-4 overflow-y-auto thin-scroll">
      {/* Top Progress */}
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Crosshair className="h-4 w-4 text-[#48C8FF]" />
          <h1 className="font-display text-base font-bold text-[#F5F6FF]">
            Skip-in-15s Triage Trainer
          </h1>
        </div>
        <div className="font-mono text-xs text-[#929BB5] tabular-nums">
          Card <strong className="text-[#F5F6FF]">{idx + 1}</strong> / {items.length}
        </div>
      </div>

      {/* Center Stage: Massive 15s Radial SVG Countdown Ring + Question Preview */}
      {currentItem && (
        <div className="my-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-center max-w-5xl mx-auto w-full">
          {/* Massive Radial SVG Ring */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center">
            <div className="relative h-[210px] w-[210px]">
              <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="12"
                />
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke={ringStroke}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  className="transition-[stroke] duration-200"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-4xl font-bold text-[#F5F6FF] tabular-nums">
                  {(remainingMs / 1000).toFixed(1)}s
                </span>
                <span className="mt-1 font-mono text-[10px] tracking-widest text-[#929BB5]">
                  DECIDE NOW
                </span>
              </div>
            </div>
          </div>

          {/* Question Scan Preview */}
          <div className="lg:col-span-8 rounded-2xl border border-white/[0.09] bg-[#0B1024]/85 p-5 space-y-3">
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="text-[#9B8CFF] font-semibold">
                {currentItem.subject}
              </span>
              <span className="text-white/25">·</span>
              <span className="text-[#48C8FF]">{currentItem.exam_tag}</span>
              <span className="text-white/25">·</span>
              <span className="text-[#929BB5]">{currentItem.topic}</span>
            </div>
            <p className="text-base leading-relaxed font-medium text-[#F5F6FF]">
              {currentItem.preview}
            </p>
            <div className="text-xs text-[#929BB5]">
              Scan structure, variable count, and anchors — do NOT solve fully. Decide whether to harvest in Pass 1 or skip the time trap.
            </div>
          </div>
        </div>
      )}

      {/* Huge Tactile ATTEMPT NOW [A] vs SKIP TRAP [S] Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-3xl mx-auto w-full shrink-0">
        <button
          type="button"
          onClick={() => void handleDecision("ATTEMPT")}
          className="flex items-center justify-between rounded-2xl border border-[#B9F36A]/45 bg-[#B9F36A]/14 px-6 py-4 text-left transition-all hover:bg-[#B9F36A]/22 active:scale-[0.98]"
        >
          <div>
            <div className="flex items-center gap-2 font-display text-lg font-bold text-[#B9F36A]">
              <Zap className="h-5 w-5" /> ATTEMPT NOW
            </div>
            <div className="text-xs text-[#D8F9A9]/80">
              High-ROI sitter · Solve in Pass 1
            </div>
          </div>
          <kbd className="rounded-lg border border-[#B9F36A]/40 bg-[#080B18]/70 px-3 py-1.5 font-mono text-sm font-bold text-[#B9F36A]">
            A
          </kbd>
        </button>

        <button
          type="button"
          onClick={() => void handleDecision("SKIP")}
          className="flex items-center justify-between rounded-2xl border border-rose-400/45 bg-rose-500/14 px-6 py-4 text-left transition-all hover:bg-rose-500/22 active:scale-[0.98]"
        >
          <div>
            <div className="flex items-center gap-2 font-display text-lg font-bold text-rose-300">
              <ShieldAlert className="h-5 w-5" /> SKIP TRAP
            </div>
            <div className="text-xs text-rose-200/80">
              Multi-case / heavy arithmetic ego trap
            </div>
          </div>
          <kbd className="rounded-lg border border-rose-400/40 bg-[#080B18]/70 px-3 py-1.5 font-mono text-sm font-bold text-rose-300">
            S
          </kbd>
        </button>
      </div>
    </div>
  );
}

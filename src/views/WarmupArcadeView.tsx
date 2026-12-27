import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  BookOpenCheck,
  Calculator,
  Check,
  CheckCircle2,
  Eye,
  Flame,
  Loader2,
  Newspaper,
  RefreshCw,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { INITIAL_VOCAB_ITEMS, generateMentalMathDrills } from "../data/seedData";
import { fetchMentalMath, refreshDailyCapsule } from "../lib/api";
import { useGovPrep } from "../context/GovPrepContext";
import type { MentalMathDrill } from "../types";

type WarmupTab = "MATH" | "CAPSULE" | "VOCAB";

const TAG_STYLE: Record<string, string> = {
  RBI: "text-[#48C8FF]",
  BANKING: "text-[#9B8CFF]",
  SSC_STATIC: "text-[#B9F36A]",
  AP_STATE: "text-[#FBBF24]",
  ECONOMY: "text-emerald-300",
};

export function WarmupArcadeView() {
  const {
    dailyCapsule,
    setDailyCapsule,
    vocabDoneIds,
    toggleVocabDone,
    addXp,
    showToast,
  } = useGovPrep();

  const [tab, setTab] = useState<WarmupTab>("MATH");

  // --- MATH ARCADE STATE ---
  const [drills, setDrills] = useState<MentalMathDrill[]>(() =>
    generateMentalMathDrills(24),
  );
  const [drillIdx, setDrillIdx] = useState(0);
  const [answerInput, setAnswerInput] = useState("");
  const [mathStreak, setMathStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [sessionXp, setSessionXp] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [timesMs, setTimesMs] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const startTimeRef = useRef<number>(performance.now());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void fetchMentalMath().then((res) => {
      if (res.drills.length > 0) setDrills(res.drills);
    });
  }, []);

  useEffect(() => {
    if (tab !== "MATH") return;
    startTimeRef.current = performance.now();
    const timer = window.setInterval(() => {
      setElapsedMs(Math.round(performance.now() - startTimeRef.current));
    }, 50);
    return () => window.clearInterval(timer);
  }, [tab, drillIdx]);

  const currentDrill = drills[drillIdx % drills.length];
  const multiplier =
    mathStreak >= 15 ? 5 : mathStreak >= 10 ? 3 : mathStreak >= 5 ? 2 : 1;

  function submitMath(e: React.FormEvent) {
    e.preventDefault();
    if (!currentDrill || !answerInput.trim()) return;
    const ms = Math.round(performance.now() - startTimeRef.current);
    const cleanedUser = answerInput.trim().replace("%", "");
    const cleanedAns = currentDrill.answer.trim().replace("%", "");
    const isCorrect =
      cleanedUser === cleanedAns ||
      (Number.isFinite(Number(cleanedUser)) &&
        Number.isFinite(Number(cleanedAns)) &&
        Math.abs(Number(cleanedUser) - Number(cleanedAns)) <= 0.05);

    if (isCorrect) {
      const nextStreak = mathStreak + 1;
      setMathStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      const earned = 10 * multiplier;
      setSessionXp((s) => s + earned);
      addXp(earned);
      setTimesMs((prev) => [...prev.slice(-19), ms]);
      setFeedback({
        ok: true,
        text: `Correct in ${(ms / 1000).toFixed(2)}s · +${earned} XP`,
      });
      if (nextStreak === 5 || nextStreak === 10 || nextStreak === 15) {
        confetti({
          particleCount: 55,
          spread: 65,
          origin: { y: 0.65 },
        });
        showToast(`${nextStreak}× Math Reflex Streak Milestone!`);
      }
      setAnswerInput("");
      setShowHint(false);
      if (drillIdx + 2 >= drills.length) {
        setDrills((prev) => [...prev, ...generateMentalMathDrills(16)]);
      }
      setDrillIdx((i) => i + 1);
      inputRef.current?.focus();
    } else {
      setMathStreak(0);
      setFeedback({
        ok: false,
        text: `Expected ${currentDrill.answer} — ${currentDrill.hint}`,
      });
      setAnswerInput("");
      inputRef.current?.focus();
    }
  }

  // --- DAILY GA CAPSULE STATE ---
  const [refreshingCapsule, setRefreshingCapsule] = useState(false);
  const [capsuleError, setCapsuleError] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  async function handleRefreshCapsule() {
    if (refreshingCapsule) return;
    setRefreshingCapsule(true);
    setCapsuleError(null);
    try {
      const fresh = await refreshDailyCapsule();
      setDailyCapsule(fresh);
      setQuizAnswers({});
      showToast("Fresh Daily GA Capsule synthesized via Gemini");
    } catch (err) {
      setCapsuleError(
        err instanceof Error ? err.message : "Failed to refresh GA Capsule.",
      );
    } finally {
      setRefreshingCapsule(false);
    }
  }

  const capsuleScore = dailyCapsule.quiz.reduce(
    (acc, q) => (quizAnswers[q.id] === q.correct_option ? acc + 1 : acc),
    0,
  );

  // --- VOCAB & IDIOM SPRINT STATE ---
  const [activeVocabId, setActiveVocabId] = useState(INITIAL_VOCAB_ITEMS[0].id);
  const [clozeChoice, setClozeChoice] = useState<number | null>(null);
  const activeVocab =
    INITIAL_VOCAB_ITEMS.find((v) => v.id === activeVocabId) ??
    INITIAL_VOCAB_ITEMS[0];

  function selectCloze(idx: number) {
    setClozeChoice(idx);
    if (idx === activeVocab.correctOption && !vocabDoneIds.includes(activeVocab.id)) {
      toggleVocabDone(activeVocab.id);
    }
  }

  const avgMs = timesMs.length
    ? Math.round(timesMs.reduce((a, b) => a + b, 0) / timesMs.length)
    : 0;
  const bestMs = timesMs.length ? Math.min(...timesMs) : 0;

  return (
    <div className="h-full flex flex-col gap-3 min-h-0">
      {/* Segmented 3-Mode Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0D1329] p-1">
          {(
            [
              { id: "MATH", label: "Math Arcade", icon: Calculator },
              { id: "CAPSULE", label: "Daily GA Capsule", icon: Newspaper },
              { id: "VOCAB", label: "Vocab & Idiom Sprint", icon: BookOpenCheck },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active ? "text-[#F5F6FF]" : "text-[#929BB5] hover:text-[#F5F6FF]"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="warmupTabPill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-[#9B8CFF]/20 border border-[#9B8CFF]/35"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 font-mono text-xs tabular-nums text-[#929BB5]">
          <span className="text-[#B9F36A]">+{sessionXp} Session XP</span>
          <span className="text-white/20">·</span>
          <span>15-Min Daily Neuro-Warmup</span>
        </div>
      </div>

      {/* MODE 1: MATH ARCADE */}
      {tab === "MATH" && currentDrill && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* Main Drill Stage */}
          <section className="lg:col-span-8 aurora-panel rounded-2xl p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-mono text-xs">
                <span className="text-[#48C8FF] font-semibold">
                  {currentDrill.category.replace("_", " ")}
                </span>
                <span className="text-white/20">·</span>
                <span className="text-[#929BB5] tabular-nums">
                  Target {(currentDrill.target_ms / 1000).toFixed(1)}s
                </span>
              </div>

              <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                <span className="inline-flex items-center gap-1 text-[#B9F36A]">
                  <Flame className="h-3.5 w-3.5" /> {mathStreak} streak ({multiplier}×)
                </span>
                <span
                  className={`rounded-md border px-2 py-0.5 font-semibold ${
                    elapsedMs <= currentDrill.target_ms
                      ? "border-[#B9F36A]/35 bg-[#B9F36A]/10 text-[#B9F36A]"
                      : "border-[#FBBF24]/35 bg-[#FBBF24]/10 text-[#FBBF24]"
                  }`}
                >
                  {(elapsedMs / 1000).toFixed(2)}s
                </span>
              </div>
            </div>

            {/* Huge Prompt & Input */}
            <div className="my-auto py-6 text-center max-w-lg mx-auto w-full">
              <div className="font-mono text-4xl sm:text-5xl font-bold tracking-tight text-[#F5F6FF] tabular-nums">
                {currentDrill.prompt}
              </div>

              <form onSubmit={submitMath} className="mt-6 flex items-center gap-2.5">
                <input
                  ref={inputRef}
                  autoFocus
                  value={answerInput}
                  onChange={(e) => setAnswerInput(e.target.value)}
                  placeholder="Type answer & press Enter..."
                  className="flex-1 rounded-xl border border-white/[0.12] bg-[#0A0F22] px-4 py-3 text-center font-mono text-xl text-[#F5F6FF] placeholder-[#929BB5] focus:border-[#48C8FF] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#9B8CFF] px-5 py-3.5 text-sm font-semibold text-[#080B18] hover:brightness-110 whitespace-nowrap"
                >
                  Check
                </button>
              </form>

              <div className="mt-4 flex items-center justify-center gap-4 text-xs">
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="inline-flex items-center gap-1.5 text-[#929BB5] hover:text-[#48C8FF]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {showHint ? "Hide Shortcut" : "Reveal Vedic Hint"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrillIdx((i) => i + 1);
                    setShowHint(false);
                    setFeedback(null);
                    setAnswerInput("");
                  }}
                  className="inline-flex items-center gap-1.5 text-[#929BB5] hover:text-[#F5F6FF]"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Skip Drill
                </button>
              </div>

              {showHint && (
                <div className="mt-3 rounded-lg border border-[#48C8FF]/25 bg-[#48C8FF]/10 px-3.5 py-2 text-xs text-[#48C8FF]">
                  {currentDrill.hint}
                </div>
              )}

              {feedback && (
                <div
                  className={`mt-3 rounded-lg border px-3.5 py-2 text-xs font-medium ${
                    feedback.ok
                      ? "border-[#B9F36A]/35 bg-[#B9F36A]/10 text-[#B9F36A]"
                      : "border-rose-400/35 bg-rose-500/10 text-rose-300"
                  }`}
                >
                  {feedback.text}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.07] pt-3 text-[11px] font-mono text-[#929BB5]">
              <span>Covers Squares (1–50) · Cubes (1–30) · Fraction↔% · Vedic ×</span>
              <span>5× / 10× Streak = Confetti Boost</span>
            </div>
          </section>

          {/* Reflex Benchmarks Side Panel */}
          <section className="lg:col-span-4 aurora-panel rounded-2xl p-4 flex flex-col justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#F5F6FF]">
                Reflex Benchmarks
              </h2>
              <p className="text-[11px] text-[#929BB5]">
                SBI PO & SSC CGL Topper Mental-Math Thresholds
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-white/[0.07] bg-[#0A0F22] p-3">
                  <div className="text-[10.5px] text-[#929BB5]">Avg Speed</div>
                  <div className="font-mono text-lg font-bold text-[#48C8FF] tabular-nums">
                    {avgMs ? `${(avgMs / 1000).toFixed(2)}s` : "—"}
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-[#0A0F22] p-3">
                  <div className="text-[10.5px] text-[#929BB5]">Fastest Reflex</div>
                  <div className="font-mono text-lg font-bold text-[#B9F36A] tabular-nums">
                    {bestMs ? `${(bestMs / 1000).toFixed(2)}s` : "—"}
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-[#0A0F22] p-3">
                  <div className="text-[10.5px] text-[#929BB5]">Best Streak</div>
                  <div className="font-mono text-lg font-bold text-[#9B8CFF] tabular-nums">
                    {bestStreak}×
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-[#0A0F22] p-3">
                  <div className="text-[10.5px] text-[#929BB5]">Solved</div>
                  <div className="font-mono text-lg font-bold text-[#F5F6FF] tabular-nums">
                    {timesMs.length}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-white/[0.07] pt-3">
              <div className="font-mono text-[10.5px] text-[#929BB5]">
                TOPPER SPEED STANDARDS
              </div>
              {[
                { name: "Squares (1–50)", target: "< 2.5s", color: "text-[#B9F36A]" },
                { name: "Cubes (1–30)", target: "< 3.2s", color: "text-[#48C8FF]" },
                { name: "Fraction ↔ %", target: "< 2.8s", color: "text-[#9B8CFF]" },
                { name: "Vedic Multiplication", target: "< 4.0s", color: "text-[#FBBF24]" },
              ].map((b) => (
                <div
                  key={b.name}
                  className="flex items-center justify-between rounded-lg bg-[#0A0F22]/75 px-3 py-2 text-xs"
                >
                  <span className="text-[#D2DAF0]">{b.name}</span>
                  <span className={`font-mono font-semibold tabular-nums ${b.color}`}>
                    {b.target}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* MODE 2: DAILY GA CAPSULE */}
      {tab === "CAPSULE" && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* Left: 10 Banking/SSC/AP Bullets */}
          <section className="lg:col-span-6 min-h-[340px] lg:min-h-0 aurora-panel rounded-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] p-3.5 shrink-0">
              <div>
                <h2 className="font-display text-sm font-semibold text-[#F5F6FF]">
                  Daily Banking, SSC & AP Capsule · {dailyCapsule.date}
                </h2>
                <p className="text-[11px] text-[#929BB5]">{dailyCapsule.source}</p>
              </div>
              <button
                type="button"
                disabled={refreshingCapsule}
                onClick={() => void handleRefreshCapsule()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#48C8FF]/35 bg-[#48C8FF]/12 px-3 py-1.5 text-xs font-medium text-[#48C8FF] hover:bg-[#48C8FF]/20 disabled:opacity-60 whitespace-nowrap"
              >
                {refreshingCapsule ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                Gemini Refresh
              </button>
            </div>

            {capsuleError && (
              <div className="mx-3.5 mt-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {capsuleError}
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-3.5 space-y-2">
              {dailyCapsule.bullets.map((b, idx) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-white/[0.06] bg-[#0B1024]/80 p-3"
                >
                  <div className="flex items-center gap-2 font-mono text-[10px]">
                    <span className="text-[#929BB5]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className={`font-semibold ${TAG_STYLE[b.tag] ?? "text-[#9B8CFF]"}`}>
                      {b.tag}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[#F5F6FF]">
                    {b.headline}
                  </div>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#929BB5]">
                    {b.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Right: Interactive 5-MCQ Retention Quiz */}
          <section className="lg:col-span-6 min-h-[340px] lg:min-h-0 aurora-panel rounded-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/[0.07] p-3.5 shrink-0">
              <div>
                <h2 className="font-display text-sm font-semibold text-[#F5F6FF]">
                  5-MCQ Retention Check
                </h2>
                <p className="text-[11px] text-[#929BB5]">
                  Lock today’s facts into long-term exam recall
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-[#B9F36A] tabular-nums">
                  Score {capsuleScore}/{dailyCapsule.quiz.length}
                </span>
                <button
                  type="button"
                  onClick={() => setQuizAnswers({})}
                  className="rounded-md p-1.5 text-[#929BB5] hover:bg-white/5 hover:text-[#F5F6FF]"
                  title="Reset quiz"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-3.5 space-y-3">
              {dailyCapsule.quiz.map((q, qIdx) => {
                const picked = quizAnswers[q.id];
                const answered = picked !== undefined;
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-white/[0.07] bg-[#0B1024]/80 p-3.5"
                  >
                    <div className="text-xs font-medium text-[#F5F6FF] leading-relaxed">
                      <span className="font-mono text-[#9B8CFF] mr-1.5">
                        Q{qIdx + 1}.
                      </span>
                      {q.question}
                    </div>
                    <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {q.options.map((opt, oIdx) => {
                        const isRight = oIdx === q.correct_option;
                        const isPicked = picked === oIdx;
                        let style =
                          "border-white/[0.08] bg-[#121834] text-[#D0D8EE] hover:border-[#9B8CFF]/45";
                        if (answered) {
                          if (isRight) {
                            style =
                              "border-[#B9F36A]/55 bg-[#B9F36A]/15 text-[#B9F36A]";
                          } else if (isPicked) {
                            style =
                              "border-rose-400/55 bg-rose-500/15 text-rose-200";
                          } else {
                            style =
                              "border-white/[0.05] bg-[#0D1329] text-[#929BB5] opacity-70";
                          }
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={answered}
                            onClick={() => {
                              setQuizAnswers((prev) => ({ ...prev, [q.id]: oIdx }));
                              if (oIdx === q.correct_option) addXp(15);
                            }}
                            className={`rounded-lg border px-2.5 py-2 text-left text-[11.5px] transition-colors ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {answered && (
                      <div className="mt-2 flex items-start gap-1.5 text-[11px] text-[#929BB5]">
                        {picked === q.correct_option ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#B9F36A] mt-0.5" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-400 mt-0.5" />
                        )}
                        <span>{q.explanation}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* MODE 3: VOCAB & IDIOM SPRINT */}
      {tab === "VOCAB" && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* Left: 8-Word Daily List */}
          <section className="lg:col-span-4 min-h-[300px] lg:min-h-0 aurora-panel rounded-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/[0.07] p-3.5 shrink-0">
              <div>
                <h2 className="font-display text-sm font-semibold text-[#F5F6FF]">
                  Daily 8-Word Editorial Pack
                </h2>
                <p className="text-[11px] text-[#929BB5]">
                  RBI, The Hindu & SSC CGL Idioms
                </p>
              </div>
              <span className="font-mono text-xs text-[#B9F36A] tabular-nums">
                {vocabDoneIds.length}/{INITIAL_VOCAB_ITEMS.length}
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-2.5 space-y-1.5">
              {INITIAL_VOCAB_ITEMS.map((item) => {
                const done = vocabDoneIds.includes(item.id);
                const active = activeVocab.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveVocabId(item.id);
                      setClozeChoice(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-all ${
                      active
                        ? "border-[#9B8CFF]/50 bg-[#182042]"
                        : "border-white/[0.06] bg-[#0B1024]/75 hover:border-white/[0.15]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#F5F6FF] truncate">
                        {item.word}
                      </div>
                      <div className="font-mono text-[10px] text-[#929BB5]">
                        {item.partOfSpeech}
                      </div>
                    </div>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        done
                          ? "border-[#B9F36A]/50 bg-[#B9F36A]/20 text-[#B9F36A]"
                          : "border-white/[0.12] text-transparent"
                      }`}
                    >
                      <Check className="h-3 w-3" />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Right: Active Word + Interactive Cloze Drill */}
          <section className="lg:col-span-8 aurora-panel rounded-2xl p-6 flex flex-col justify-between gap-4 overflow-y-auto thin-scroll">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-mono text-xs text-[#48C8FF]">
                    {activeVocab.partOfSpeech} · {activeVocab.examContext}
                  </div>
                  <h2 className="mt-1 font-display text-3xl font-bold text-[#F5F6FF]">
                    {activeVocab.word}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => toggleVocabDone(activeVocab.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    vocabDoneIds.includes(activeVocab.id)
                      ? "border-[#B9F36A]/45 bg-[#B9F36A]/15 text-[#B9F36A]"
                      : "border-white/[0.12] bg-white/[0.04] text-[#F5F6FF] hover:border-[#B9F36A]/40"
                  }`}
                >
                  {vocabDoneIds.includes(activeVocab.id)
                    ? "Mastered ✓"
                    : "Mark Mastered"}
                </button>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#D6DCF0]">
                {activeVocab.meaning}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#929BB5]">
                <span className="font-mono text-[10.5px] text-[#9B8CFF]">
                  SYNONYMS:
                </span>
                {activeVocab.synonyms.map((syn, idx) => (
                  <span key={syn}>
                    <span className="text-[#F5F6FF]">{syn}</span>
                    {idx < activeVocab.synonyms.length - 1 && (
                      <span className="ml-2 text-white/25">·</span>
                    )}
                  </span>
                ))}
              </div>
            </div>

            {/* Cloze-Test Drill */}
            <div className="rounded-xl border border-white/[0.08] bg-[#0B1024]/85 p-4">
              <div className="font-mono text-[10.5px] text-[#FBBF24] mb-1.5">
                INTERACTIVE CLOZE-TEST DRILL
              </div>
              <p className="text-sm font-medium text-[#F5F6FF] leading-relaxed">
                {activeVocab.clozeSentence}
              </p>

              <div className="mt-3.5 grid grid-cols-2 gap-2">
                {activeVocab.clozeOptions.map((opt, idx) => {
                  const answered = clozeChoice !== null;
                  const isRight = idx === activeVocab.correctOption;
                  const isPicked = idx === clozeChoice;
                  let cls =
                    "border-white/[0.09] bg-[#141B38] text-[#F5F6FF] hover:border-[#9B8CFF]/50";
                  if (answered) {
                    if (isRight) {
                      cls = "border-[#B9F36A]/60 bg-[#B9F36A]/15 text-[#B9F36A]";
                    } else if (isPicked) {
                      cls = "border-rose-400/60 bg-rose-500/15 text-rose-200";
                    } else {
                      cls = "border-white/[0.05] bg-[#0E142C] text-[#929BB5] opacity-60";
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => selectCloze(idx)}
                      className={`rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors ${cls}`}
                    >
                      <span className="font-mono text-[10px] mr-2 opacity-70">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

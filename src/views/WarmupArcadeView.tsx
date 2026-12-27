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
  RBI: "text-[#38BDF8]",
  BANKING: "text-[#E4E4E9]",
  SSC_STATIC: "text-[#10B981]",
  AP_STATE: "text-[#F59E0B]",
  ECONOMY: "text-[#10B981]",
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
          particleCount: 50,
          spread: 60,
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
        <div className="flex items-center gap-1 rounded-lg border border-[#25252B] bg-[#111114] p-1">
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
                className={`relative flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active ? "text-[#0A0A0C]" : "text-[#8C8C96] hover:text-[#F2F2F5]"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="warmupTabPill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-md bg-[#F2F2F5]"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-[#8C8C96]">
          <span className="text-[#10B981]">+{sessionXp} SESSION XP</span>
          <span className="text-[#35353E]">·</span>
          <span>15-MIN DAILY WARMUP</span>
        </div>
      </div>

      {/* MODE 1: MATH ARCADE */}
      {tab === "MATH" && currentDrill && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* Main Drill Stage */}
          <section className="lg:col-span-8 obsidian-panel rounded-lg p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <span className="text-[#38BDF8] font-medium">
                  {currentDrill.category.replace("_", " ")}
                </span>
                <span className="text-[#35353E]">·</span>
                <span className="text-[#8C8C96] tabular-nums">
                  TARGET {(currentDrill.target_ms / 1000).toFixed(1)}s
                </span>
              </div>

              <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
                <span className="inline-flex items-center gap-1 text-[#10B981]">
                  <Flame className="h-3.5 w-3.5" /> {mathStreak} streak ({multiplier}×)
                </span>
                <span
                  className={`rounded border px-2 py-0.5 font-medium ${
                    elapsedMs <= currentDrill.target_ms
                      ? "border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]"
                      : "border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#F59E0B]"
                  }`}
                >
                  {(elapsedMs / 1000).toFixed(2)}s
                </span>
              </div>
            </div>

            {/* Huge Prompt & Input */}
            <div className="my-auto py-6 text-center max-w-lg mx-auto w-full">
              <div className="font-mono text-4xl sm:text-5xl font-bold tracking-tight text-[#F2F2F5] tabular-nums">
                {currentDrill.prompt}
              </div>

              <form onSubmit={submitMath} className="mt-6 flex items-center gap-2.5">
                <input
                  ref={inputRef}
                  autoFocus
                  value={answerInput}
                  onChange={(e) => setAnswerInput(e.target.value)}
                  placeholder="Type answer & press Enter..."
                  className="flex-1 rounded-lg border border-[#35353E] bg-[#0A0A0C] px-4 py-3 text-center font-mono text-xl text-[#F2F2F5] placeholder-[#686873] focus:border-[#F2F2F5] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#F2F2F5] px-5 py-3.5 text-sm font-semibold text-[#0A0A0C] hover:bg-white transition-colors whitespace-nowrap"
                >
                  Check
                </button>
              </form>

              <div className="mt-4 flex items-center justify-center gap-5 text-xs">
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="inline-flex items-center gap-1.5 text-[#8C8C96] hover:text-[#F2F2F5] transition-colors"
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
                  className="inline-flex items-center gap-1.5 text-[#8C8C96] hover:text-[#F2F2F5] transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Skip Drill
                </button>
              </div>

              {showHint && (
                <div className="mt-3 rounded-lg border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-3.5 py-2 text-xs text-[#38BDF8]">
                  {currentDrill.hint}
                </div>
              )}

              {feedback && (
                <div
                  className={`mt-3 rounded-lg border px-3.5 py-2 text-xs font-medium ${
                    feedback.ok
                      ? "border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]"
                      : "border-[#F43F5E]/35 bg-[#F43F5E]/10 text-[#FDA4AF]"
                  }`}
                >
                  {feedback.text}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[#25252B] pt-3 text-[11px] font-mono text-[#686873]">
              <span>SQUARES 1–50 · CUBES 1–30 · FRACTION↔% · VEDIC ×</span>
              <span>5× / 10× STREAK MILESTONE</span>
            </div>
          </section>

          {/* Reflex Benchmarks Side Panel */}
          <section className="lg:col-span-4 obsidian-panel rounded-lg p-5 flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-[#F2F2F5]">
                Reflex Benchmarks
              </h2>
              <p className="text-[11px] text-[#8C8C96] mt-0.5">
                SBI PO &amp; SSC CGL topper mental-math thresholds
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-[#25252B] bg-[#0F0F12] p-3">
                  <div className="font-mono text-[10px] text-[#686873]">AVG SPEED</div>
                  <div className="mt-1 font-mono text-lg font-bold text-[#38BDF8] tabular-nums">
                    {avgMs ? `${(avgMs / 1000).toFixed(2)}s` : "—"}
                  </div>
                </div>
                <div className="rounded-lg border border-[#25252B] bg-[#0F0F12] p-3">
                  <div className="font-mono text-[10px] text-[#686873]">FASTEST</div>
                  <div className="mt-1 font-mono text-lg font-bold text-[#10B981] tabular-nums">
                    {bestMs ? `${(bestMs / 1000).toFixed(2)}s` : "—"}
                  </div>
                </div>
                <div className="rounded-lg border border-[#25252B] bg-[#0F0F12] p-3">
                  <div className="font-mono text-[10px] text-[#686873]">BEST STREAK</div>
                  <div className="mt-1 font-mono text-lg font-bold text-[#F2F2F5] tabular-nums">
                    {bestStreak}×
                  </div>
                </div>
                <div className="rounded-lg border border-[#25252B] bg-[#0F0F12] p-3">
                  <div className="font-mono text-[10px] text-[#686873]">SOLVED</div>
                  <div className="mt-1 font-mono text-lg font-bold text-[#F2F2F5] tabular-nums">
                    {timesMs.length}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-[#25252B] pt-4">
              <div className="font-mono text-[10px] tracking-[0.12em] text-[#686873]">
                TOPPER SPEED STANDARDS
              </div>
              {[
                { name: "Squares (1–50)", target: "< 2.5s", color: "text-[#10B981]" },
                { name: "Cubes (1–30)", target: "< 3.2s", color: "text-[#38BDF8]" },
                { name: "Fraction ↔ %", target: "< 2.8s", color: "text-[#F2F2F5]" },
                { name: "Vedic Multiplication", target: "< 4.0s", color: "text-[#F59E0B]" },
              ].map((b) => (
                <div
                  key={b.name}
                  className="flex items-center justify-between rounded-lg border border-[#25252B]/70 bg-[#0F0F12] px-3 py-2 text-xs"
                >
                  <span className="text-[#C8C8D2]">{b.name}</span>
                  <span className={`font-mono font-medium tabular-nums ${b.color}`}>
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
          <section className="lg:col-span-6 min-h-[340px] lg:min-h-0 obsidian-panel rounded-lg flex flex-col overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-[#25252B] p-4 shrink-0">
              <div>
                <h2 className="text-sm font-semibold text-[#F2F2F5]">
                  Daily Banking, SSC &amp; AP Capsule · {dailyCapsule.date}
                </h2>
                <p className="text-[11px] text-[#8C8C96]">{dailyCapsule.source}</p>
              </div>
              <button
                type="button"
                disabled={refreshingCapsule}
                onClick={() => void handleRefreshCapsule()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#35353E] bg-[#1D1D22] px-3 py-1.5 text-xs font-medium text-[#F2F2F5] hover:border-[#F2F2F5]/60 disabled:opacity-60 whitespace-nowrap transition-colors"
              >
                {refreshingCapsule ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                Refresh Capsule
              </button>
            </div>

            {capsuleError && (
              <div className="mx-3.5 mt-2.5 rounded-lg border border-[#F43F5E]/35 bg-[#F43F5E]/10 px-3 py-2 text-xs text-[#FDA4AF]">
                {capsuleError}
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-3.5 space-y-2">
              {dailyCapsule.bullets.map((b, idx) => (
                <div
                  key={b.id}
                  className="rounded-lg border border-[#25252B] bg-[#0F0F12] p-3"
                >
                  <div className="flex items-center gap-2 font-mono text-[10px]">
                    <span className="text-[#686873]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className={`font-medium ${TAG_STYLE[b.tag] ?? "text-[#F2F2F5]"}`}>
                      {b.tag}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[#F2F2F5]">
                    {b.headline}
                  </div>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#8C8C96]">
                    {b.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Right: Interactive 5-MCQ Retention Quiz */}
          <section className="lg:col-span-6 min-h-[340px] lg:min-h-0 obsidian-panel rounded-lg flex flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#25252B] p-4 shrink-0">
              <div>
                <h2 className="text-sm font-semibold text-[#F2F2F5]">
                  5-MCQ Retention Check
                </h2>
                <p className="text-[11px] text-[#8C8C96]">
                  Lock today’s facts into long-term exam recall
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-[#10B981] tabular-nums">
                  {capsuleScore}/{dailyCapsule.quiz.length}
                </span>
                <button
                  type="button"
                  onClick={() => setQuizAnswers({})}
                  className="rounded-md p-1.5 text-[#8C8C96] hover:bg-[#1D1D22] hover:text-[#F2F2F5] transition-colors"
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
                    className="rounded-lg border border-[#25252B] bg-[#0F0F12] p-3.5"
                  >
                    <div className="text-xs font-medium text-[#F2F2F5] leading-relaxed">
                      <span className="font-mono text-[#686873] mr-1.5">
                        Q{qIdx + 1}.
                      </span>
                      {q.question}
                    </div>
                    <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {q.options.map((opt, oIdx) => {
                        const isRight = oIdx === q.correct_option;
                        const isPicked = picked === oIdx;
                        let style =
                          "border-[#25252B] bg-[#17171B] text-[#C8C8D2] hover:border-[#4B4B56] hover:text-[#F2F2F5]";
                        if (answered) {
                          if (isRight) {
                            style =
                              "border-[#10B981]/55 bg-[#10B981]/12 text-[#10B981]";
                          } else if (isPicked) {
                            style =
                              "border-[#F43F5E]/55 bg-[#F43F5E]/12 text-[#FDA4AF]";
                          } else {
                            style =
                              "border-[#25252B]/60 bg-[#111114] text-[#686873] opacity-65";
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
                            className={`rounded-md border px-2.5 py-2 text-left text-[11.5px] transition-colors ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {answered && (
                      <div className="mt-2 flex items-start gap-1.5 text-[11px] text-[#8C8C96]">
                        {picked === q.correct_option ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981] mt-0.5" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 shrink-0 text-[#F43F5E] mt-0.5" />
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
          <section className="lg:col-span-4 min-h-[300px] lg:min-h-0 obsidian-panel rounded-lg flex flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#25252B] p-4 shrink-0">
              <div>
                <h2 className="text-sm font-semibold text-[#F2F2F5]">
                  Daily 8-Word Editorial Pack
                </h2>
                <p className="text-[11px] text-[#8C8C96]">
                  RBI, The Hindu &amp; SSC CGL Idioms
                </p>
              </div>
              <span className="font-mono text-xs text-[#10B981] tabular-nums">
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
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      active
                        ? "border-[#F2F2F5]/45 bg-[#1D1D22]"
                        : "border-[#25252B] bg-[#0F0F12] hover:border-[#35353E]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#F2F2F5] truncate">
                        {item.word}
                      </div>
                      <div className="font-mono text-[10px] text-[#686873]">
                        {item.partOfSpeech}
                      </div>
                    </div>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        done
                          ? "border-[#10B981]/50 bg-[#10B981]/15 text-[#10B981]"
                          : "border-[#35353E] text-transparent"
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
          <section className="lg:col-span-8 obsidian-panel rounded-lg p-6 flex flex-col justify-between gap-4 overflow-y-auto thin-scroll">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-mono text-[11px] text-[#38BDF8]">
                    {activeVocab.partOfSpeech} · {activeVocab.examContext}
                  </div>
                  <h2 className="mt-1.5 text-3xl font-semibold tracking-tight text-[#F2F2F5]">
                    {activeVocab.word}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => toggleVocabDone(activeVocab.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    vocabDoneIds.includes(activeVocab.id)
                      ? "border-[#10B981]/45 bg-[#10B981]/12 text-[#10B981]"
                      : "border-[#35353E] bg-[#17171B] text-[#F2F2F5] hover:border-[#F2F2F5]/60"
                  }`}
                >
                  {vocabDoneIds.includes(activeVocab.id)
                    ? "Mastered"
                    : "Mark Mastered"}
                </button>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#C8C8D2]">
                {activeVocab.meaning}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#8C8C96]">
                <span className="font-mono text-[10px] tracking-[0.12em] text-[#686873]">
                  SYNONYMS:
                </span>
                {activeVocab.synonyms.map((syn, idx) => (
                  <span key={syn}>
                    <span className="text-[#F2F2F5]">{syn}</span>
                    {idx < activeVocab.synonyms.length - 1 && (
                      <span className="ml-2 text-[#35353E]">·</span>
                    )}
                  </span>
                ))}
              </div>
            </div>

            {/* Cloze-Test Drill */}
            <div className="rounded-lg border border-[#25252B] bg-[#0F0F12] p-4">
              <div className="font-mono text-[10px] tracking-[0.12em] text-[#F59E0B] mb-2">
                INTERACTIVE CLOZE-TEST DRILL
              </div>
              <p className="text-sm font-medium text-[#F2F2F5] leading-relaxed">
                {activeVocab.clozeSentence}
              </p>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeVocab.clozeOptions.map((opt, idx) => {
                  const answered = clozeChoice !== null;
                  const isRight = idx === activeVocab.correctOption;
                  const isPicked = idx === clozeChoice;
                  let cls =
                    "border-[#25252B] bg-[#17171B] text-[#F2F2F5] hover:border-[#4B4B56]";
                  if (answered) {
                    if (isRight) {
                      cls = "border-[#10B981]/60 bg-[#10B981]/12 text-[#10B981]";
                    } else if (isPicked) {
                      cls = "border-[#F43F5E]/60 bg-[#F43F5E]/12 text-[#FDA4AF]";
                    } else {
                      cls = "border-[#25252B]/60 bg-[#111114] text-[#686873] opacity-60";
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => selectCloze(idx)}
                      className={`rounded-md border px-3 py-2.5 text-left text-xs font-medium transition-colors ${cls}`}
                    >
                      <span className="font-mono text-[10px] mr-2 opacity-60">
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

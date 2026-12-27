import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Loader2,
  Sparkles,
  Table2,
  XCircle,
} from "lucide-react";
import { useGovPrep } from "../context/GovPrepContext";
import { generateQuestions, submitQuestionAttempt } from "../lib/api";

interface AttemptRecord {
  selected: number;
  correct: boolean;
  timeSec: number;
  explanation: string;
}

export function SpeedArenaView() {
  const { questions, prependQuestions, addXp, showToast } = useGovPrep();

  const [activeId, setActiveId] = useState<string>(() => questions[0]?.id ?? "");
  const [attempts, setAttempts] = useState<Record<string, AttemptRecord>>({});
  const [combo, setCombo] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [generating, setGenerating] = useState<"MCQ_5" | "DI_SET_5" | null>(null);
  const [genError, setGenError] = useState<string | null>(null);
  const startRef = useRef<number>(performance.now());

  const activeQuestion = useMemo(
    () => questions.find((q) => q.id === activeId) ?? questions[0],
    [questions, activeId],
  );

  const activeAttempt = activeQuestion ? attempts[activeQuestion.id] : undefined;

  useEffect(() => {
    if (!activeQuestion || activeAttempt) return;
    startRef.current = performance.now();
    setElapsedSec(0);
    const timer = window.setInterval(() => {
      setElapsedSec(Number(((performance.now() - startRef.current) / 1000).toFixed(1)));
    }, 100);
    return () => window.clearInterval(timer);
  }, [activeQuestion?.id, activeAttempt]);

  const stats = useMemo(() => {
    const vals = Object.values(attempts);
    const total = vals.length;
    const right = vals.filter((v) => v.correct).length;
    const avg = total
      ? Math.round(vals.reduce((s, v) => s + v.timeSec, 0) / total)
      : 0;
    return {
      total,
      accuracy: total ? Math.round((right / total) * 100) : 0,
      avgSec: avg,
    };
  }, [attempts]);

  async function handleSelectOption(optIdx: number) {
    if (!activeQuestion || activeAttempt) return;
    const ms = Math.round(performance.now() - startRef.current);
    const isCorrectLocal = optIdx === activeQuestion.correct_option;

    // Immediate optimistic UX feedback
    setAttempts((prev) => ({
      ...prev,
      [activeQuestion.id]: {
        selected: optIdx,
        correct: isCorrectLocal,
        timeSec: Math.max(1, Math.round(ms / 1000)),
        explanation: activeQuestion.explanation,
      },
    }));

    if (isCorrectLocal) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      addXp(ms <= activeQuestion.target_sec * 1000 ? 40 : 25);
      if (nextCombo === 5 || nextCombo === 10) {
        confetti({ particleCount: 55, spread: 70, origin: { y: 0.65 } });
        showToast(`${nextCombo}× Speed Arena Combo!`);
      }
    } else {
      setCombo(0);
      addXp(5);
    }

    try {
      await submitQuestionAttempt(activeQuestion.id, optIdx, ms);
    } catch {
      // Local feedback already logged
    }
  }

  async function handleGenerate(mode: "MCQ_5" | "DI_SET_5") {
    if (generating) return;
    setGenerating(mode);
    setGenError(null);
    try {
      const res = await generateQuestions({
        mode,
        exam_track: mode === "DI_SET_5" ? "SBI_PO" : "COMMON",
      });
      if (res.questions.length > 0) {
        prependQuestions(res.questions);
        setActiveId(res.questions[0].id);
        showToast(
          mode === "DI_SET_5"
            ? `Generated ${res.questions.length}-Q SBI PO DI Set via Gemini`
            : `Added ${res.questions.length} fresh AI MCQs to your queue`,
        );
      }
    } catch (err) {
      setGenError(
        err instanceof Error ? err.message : "Failed to generate AI questions.",
      );
    } finally {
      setGenerating(null);
    }
  }

  function goNextQuestion() {
    const idx = questions.findIndex((q) => q.id === activeQuestion?.id);
    if (idx !== -1 && idx + 1 < questions.length) {
      setActiveId(questions[idx + 1].id);
    } else if (questions[0]) {
      setActiveId(questions[0].id);
    }
  }

  // Pace Gauge: Green (#B9F36A) -> Cyan (#48C8FF) -> Rose (#FB7185)
  const target = activeQuestion?.target_sec ?? 45;
  const shownSec = activeAttempt ? activeAttempt.timeSec : elapsedSec;
  const pacePct = Math.min(100, Math.round((shownSec / (target * 1.4)) * 100));
  const paceColor =
    shownSec <= target * 0.65
      ? "bg-[#B9F36A]"
      : shownSec <= target
        ? "bg-[#48C8FF]"
        : "bg-rose-500";
  const paceTextColor =
    shownSec <= target * 0.65
      ? "text-[#B9F36A]"
      : shownSec <= target
        ? "text-[#48C8FF]"
        : "text-rose-400";

  return (
    <div className="h-full grid grid-cols-1 lg:grid-cols-12 gap-3.5 min-h-0">
      {/* LEFT (8 COLS): Speed Arena Stage */}
      <section className="lg:col-span-8 min-h-[420px] lg:min-h-0 aurora-panel rounded-2xl flex flex-col overflow-hidden">
        {/* Top Bar + Live Pace Gauge */}
        <div className="p-3.5 border-b border-white/[0.07] shrink-0 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-mono text-[10.5px] text-[#929BB5]">
                <span className="text-[#48C8FF]">{activeQuestion?.subject}</span>
                <span>·</span>
                <span>{activeQuestion?.exam_track}</span>
                <span>·</span>
                <span>{activeQuestion?.difficulty}</span>
              </div>
              <h1 className="font-display text-sm font-semibold text-[#F5F6FF] truncate">
                {activeQuestion?.topic_name}
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={generating !== null}
                onClick={() => void handleGenerate("MCQ_5")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#9B8CFF]/40 bg-[#9B8CFF]/15 px-3 py-1.5 text-xs font-medium text-[#C9C0FF] hover:bg-[#9B8CFF]/25 disabled:opacity-60 whitespace-nowrap"
              >
                {generating === "MCQ_5" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                AI +5 MCQs
              </button>
              <button
                type="button"
                disabled={generating !== null}
                onClick={() => void handleGenerate("DI_SET_5")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#48C8FF]/40 bg-[#48C8FF]/12 px-3 py-1.5 text-xs font-medium text-[#48C8FF] hover:bg-[#48C8FF]/20 disabled:opacity-60 whitespace-nowrap"
              >
                {generating === "DI_SET_5" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Table2 className="h-3.5 w-3.5" />
                )}
                AI 5-Q DI Set
              </button>
            </div>
          </div>

          {/* Topper Pace Gauge Bar */}
          <div>
            <div className="flex items-center justify-between font-mono text-[10.5px] mb-1 tabular-nums">
              <span className="text-[#929BB5]">TOPPER PACE GAUGE</span>
              <span className={paceTextColor}>
                {shownSec.toFixed(1)}s / {target}s target
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-white/[0.07] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-150 ${paceColor}`}
                style={{ width: `${pacePct}%` }}
              />
            </div>
          </div>

          {genError && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-200">
              {genError}
            </div>
          )}
        </div>

        {/* Scrollable Question + Optional Split DI Table + 2x2 Options */}
        {activeQuestion && (
          <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-4 space-y-4">
            <div
              className={
                activeQuestion.di_table || activeQuestion.passage
                  ? "grid grid-cols-1 xl:grid-cols-2 gap-4"
                  : ""
              }
            >
              {/* Split DI Table or RC Passage */}
              {activeQuestion.di_table && (
                <div className="rounded-xl border border-white/[0.08] bg-[#0B1024]/85 p-3.5 overflow-x-auto">
                  <div className="font-display text-xs font-semibold text-[#F5F6FF]">
                    {activeQuestion.di_table.title}
                  </div>
                  {activeQuestion.di_table.subtitle && (
                    <div className="text-[10.5px] text-[#929BB5] mb-2">
                      {activeQuestion.di_table.subtitle}
                    </div>
                  )}
                  <table className="w-full text-xs font-mono tabular-nums border-collapse">
                    <thead>
                      <tr className="border-b border-white/[0.1] text-[#48C8FF]">
                        {activeQuestion.di_table.headers.map((h) => (
                          <th key={h} className="py-1.5 px-2 text-left font-semibold">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {activeQuestion.di_table.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className="border-b border-white/[0.05] text-[#D6DCF0]"
                        >
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`py-1.5 px-2 ${cIdx === 0 ? "font-sans font-medium text-[#F5F6FF]" : ""}`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {activeQuestion.passage && (
                <div className="rounded-xl border border-white/[0.08] bg-[#0B1024]/85 p-3.5">
                  <div className="font-mono text-[10px] text-[#48C8FF] mb-1.5">
                    EDITORIAL PASSAGE
                  </div>
                  <p className="text-xs leading-relaxed text-[#D6DCF0]">
                    {activeQuestion.passage}
                  </p>
                </div>
              )}

              {/* Question Stem + 2x2 Options */}
              <div className="flex flex-col justify-between gap-4">
                <p className="text-sm font-medium leading-relaxed text-[#F5F6FF]">
                  {activeQuestion.stem}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeQuestion.options.map((opt, idx) => {
                    const isRight = idx === activeQuestion.correct_option;
                    const isSelected = activeAttempt?.selected === idx;
                    let cls =
                      "border-white/[0.09] bg-[#121834] text-[#F5F6FF] hover:border-[#9B8CFF]/55 hover:bg-[#192145]";
                    if (activeAttempt) {
                      if (isRight) {
                        cls =
                          "border-[#B9F36A]/65 bg-[#B9F36A]/14 text-[#B9F36A]";
                      } else if (isSelected) {
                        cls =
                          "border-rose-400/65 bg-rose-500/14 text-rose-200";
                      } else {
                        cls =
                          "border-white/[0.05] bg-[#0B1024] text-[#929BB5] opacity-65";
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={Boolean(activeAttempt)}
                        onClick={() => void handleSelectOption(idx)}
                        className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-left text-xs font-medium transition-all active:scale-[0.99] ${cls}`}
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/[0.07] font-mono text-[11px]">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="leading-snug">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Animated Explanation Card */}
            <AnimatePresence>
              {activeAttempt && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={`rounded-xl border p-4 ${
                    activeAttempt.correct
                      ? "border-[#B9F36A]/35 bg-[#B9F36A]/10"
                      : "border-rose-400/35 bg-rose-500/10"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      {activeAttempt.correct ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-[#B9F36A]" />
                          <span className="text-[#B9F36A]">
                            Correct in {activeAttempt.timeSec}s
                          </span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 text-rose-400" />
                          <span className="text-rose-300">
                            Incorrect · Correct Option:{" "}
                            {String.fromCharCode(65 + activeQuestion.correct_option)}
                          </span>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={goNextQuestion}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#9B8CFF] px-3 py-1.5 text-xs font-semibold text-[#080B18] hover:brightness-110"
                    >
                      Next Question <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#E2E8F8]">
                    {activeAttempt.explanation}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </section>

      {/* RIGHT (4 COLS): Combo/Accuracy/Speed KPIs + Scrollable Queue */}
      <section className="lg:col-span-4 min-h-[320px] lg:min-h-0 flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-2 shrink-0">
          <div className="aurora-panel rounded-xl p-3">
            <div className="text-[10.5px] text-[#929BB5]">Combo</div>
            <div className="mt-0.5 flex items-center gap-1 font-mono text-base font-bold text-[#B9F36A] tabular-nums">
              <Flame className="h-3.5 w-3.5" /> {combo}×
            </div>
          </div>
          <div className="aurora-panel rounded-xl p-3">
            <div className="text-[10.5px] text-[#929BB5]">Accuracy</div>
            <div className="mt-0.5 font-mono text-base font-bold text-[#48C8FF] tabular-nums">
              {stats.accuracy}%
            </div>
          </div>
          <div className="aurora-panel rounded-xl p-3">
            <div className="text-[10.5px] text-[#929BB5]">Avg Speed</div>
            <div className="mt-0.5 font-mono text-base font-bold text-[#9B8CFF] tabular-nums">
              {stats.avgSec ? `${stats.avgSec}s` : "—"}
            </div>
          </div>
        </div>

        <div className="flex-1 min-h-0 aurora-panel rounded-2xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-3.5 py-2.5 shrink-0">
            <span className="font-display text-xs font-semibold text-[#F5F6FF]">
              Question Queue ({questions.length})
            </span>
            <span className="font-mono text-[10.5px] text-[#929BB5] tabular-nums">
              {stats.total} solved
            </span>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-2.5 space-y-1.5">
            {questions.map((q, idx) => {
              const rec = attempts[q.id];
              const isCurrent = activeQuestion?.id === q.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setActiveId(q.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                    isCurrent
                      ? "border-[#9B8CFF]/55 bg-[#192145]"
                      : "border-white/[0.06] bg-[#0B1024]/75 hover:border-white/[0.15]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-medium text-[#F5F6FF] truncate">
                      <span className="font-mono text-[#929BB5] mr-1.5">
                        #{idx + 1}
                      </span>
                      {q.topic_name}
                    </div>
                    <div className="font-mono text-[9.5px] text-[#929BB5]">
                      {q.exam_track} · {q.difficulty} · {q.target_sec}s
                    </div>
                  </div>
                  {rec ? (
                    rec.correct ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#B9F36A]" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                    )
                  ) : (
                    <span className="font-mono text-[10px] text-[#929BB5]">
                      OPEN
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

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
        confetti({ particleCount: 50, spread: 65, origin: { y: 0.65 } });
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

  const target = activeQuestion?.target_sec ?? 45;
  const shownSec = activeAttempt ? activeAttempt.timeSec : elapsedSec;
  const pacePct = Math.min(100, Math.round((shownSec / (target * 1.4)) * 100));
  const paceColor =
    shownSec <= target * 0.65
      ? "bg-[#10B981]"
      : shownSec <= target
        ? "bg-[#38BDF8]"
        : "bg-[#F43F5E]";
  const paceTextColor =
    shownSec <= target * 0.65
      ? "text-[#10B981]"
      : shownSec <= target
        ? "text-[#38BDF8]"
        : "text-[#F43F5E]";

  return (
    <div className="h-full grid grid-cols-1 lg:grid-cols-12 gap-3.5 min-h-0">
      {/* LEFT (8 COLS): Speed Arena Stage */}
      <section className="lg:col-span-8 min-h-[420px] lg:min-h-0 obsidian-panel rounded-lg flex flex-col overflow-hidden">
        {/* Top Bar + Live Pace Gauge */}
        <div className="p-4 border-b border-[#25252B] shrink-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-mono text-[10.5px] text-[#8C8C96]">
                <span className="text-[#38BDF8]">{activeQuestion?.subject}</span>
                <span className="text-[#35353E]">·</span>
                <span>{activeQuestion?.exam_track}</span>
                <span className="text-[#35353E]">·</span>
                <span>{activeQuestion?.difficulty}</span>
              </div>
              <h1 className="text-sm font-semibold text-[#F2F2F5] truncate mt-0.5">
                {activeQuestion?.topic_name}
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={generating !== null}
                onClick={() => void handleGenerate("MCQ_5")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#35353E] bg-[#1D1D22] px-3 py-1.5 text-xs font-medium text-[#F2F2F5] hover:border-[#F2F2F5]/60 disabled:opacity-60 whitespace-nowrap transition-colors"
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F2F2F5] px-3 py-1.5 text-xs font-semibold text-[#0A0A0C] hover:bg-white disabled:opacity-60 whitespace-nowrap transition-colors"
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
            <div className="flex items-center justify-between font-mono text-[10px] mb-1.5 tabular-nums">
              <span className="tracking-[0.1em] text-[#686873]">TOPPER PACE GAUGE</span>
              <span className={paceTextColor}>
                {shownSec.toFixed(1)}s / {target}s TARGET
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#25252B] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-150 ${paceColor}`}
                style={{ width: `${pacePct}%` }}
              />
            </div>
          </div>

          {genError && (
            <div className="rounded-lg border border-[#F43F5E]/35 bg-[#F43F5E]/10 px-3 py-1.5 text-xs text-[#FDA4AF]">
              {genError}
            </div>
          )}
        </div>

        {/* Scrollable Question + Optional Split DI Table + 2x2 Options */}
        {activeQuestion && (
          <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-5 space-y-4">
            <div
              className={
                activeQuestion.di_table || activeQuestion.passage
                  ? "grid grid-cols-1 xl:grid-cols-2 gap-4"
                  : ""
              }
            >
              {/* Split DI Table or RC Passage */}
              {activeQuestion.di_table && (
                <div className="rounded-lg border border-[#25252B] bg-[#0F0F12] p-3.5 overflow-x-auto">
                  <div className="text-xs font-semibold text-[#F2F2F5]">
                    {activeQuestion.di_table.title}
                  </div>
                  {activeQuestion.di_table.subtitle && (
                    <div className="text-[10.5px] text-[#8C8C96] mb-2">
                      {activeQuestion.di_table.subtitle}
                    </div>
                  )}
                  <table className="w-full text-xs font-mono tabular-nums border-collapse">
                    <thead>
                      <tr className="border-b border-[#25252B] text-[#38BDF8]">
                        {activeQuestion.di_table.headers.map((h) => (
                          <th key={h} className="py-1.5 px-2 text-left font-medium">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {activeQuestion.di_table.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className="border-b border-[#25252B]/60 text-[#C8C8D2]"
                        >
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`py-1.5 px-2 ${cIdx === 0 ? "font-sans font-medium text-[#F2F2F5]" : ""}`}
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
                <div className="rounded-lg border border-[#25252B] bg-[#0F0F12] p-3.5">
                  <div className="font-mono text-[10px] tracking-[0.12em] text-[#38BDF8] mb-1.5">
                    EDITORIAL PASSAGE
                  </div>
                  <p className="text-xs leading-relaxed text-[#C8C8D2]">
                    {activeQuestion.passage}
                  </p>
                </div>
              )}

              {/* Question Stem + 2x2 Options */}
              <div className="flex flex-col justify-between gap-4">
                <p className="text-sm font-medium leading-relaxed text-[#F2F2F5]">
                  {activeQuestion.stem}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeQuestion.options.map((opt, idx) => {
                    const isRight = idx === activeQuestion.correct_option;
                    const isSelected = activeAttempt?.selected === idx;
                    let cls =
                      "border-[#25252B] bg-[#17171B] text-[#F2F2F5] hover:border-[#4B4B56] hover:bg-[#1D1D22]";
                    if (activeAttempt) {
                      if (isRight) {
                        cls =
                          "border-[#10B981]/60 bg-[#10B981]/12 text-[#10B981]";
                      } else if (isSelected) {
                        cls =
                          "border-[#F43F5E]/60 bg-[#F43F5E]/12 text-[#FDA4AF]";
                      } else {
                        cls =
                          "border-[#25252B]/60 bg-[#111114] text-[#686873] opacity-65";
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={Boolean(activeAttempt)}
                        onClick={() => void handleSelectOption(idx)}
                        className={`flex items-center gap-2.5 rounded-lg border px-3.5 py-3 text-left text-xs font-medium transition-all active:scale-[0.99] ${cls}`}
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[#35353E] bg-[#0A0A0C] font-mono text-[10.5px]">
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
                  className={`rounded-lg border p-4 ${
                    activeAttempt.correct
                      ? "border-[#10B981]/35 bg-[#10B981]/10"
                      : "border-[#F43F5E]/35 bg-[#F43F5E]/10"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      {activeAttempt.correct ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                          <span className="text-[#10B981]">
                            Correct in {activeAttempt.timeSec}s
                          </span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 text-[#F43F5E]" />
                          <span className="text-[#FDA4AF]">
                            Incorrect · Correct Option:{" "}
                            {String.fromCharCode(65 + activeQuestion.correct_option)}
                          </span>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={goNextQuestion}
                      className="inline-flex items-center gap-1 rounded-md bg-[#F2F2F5] px-3 py-1.5 text-xs font-semibold text-[#0A0A0C] hover:bg-white transition-colors"
                    >
                      Next Question <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#E4E4E9]">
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
          <div className="obsidian-panel rounded-lg p-3">
            <div className="font-mono text-[10px] text-[#686873]">COMBO</div>
            <div className="mt-1 flex items-center gap-1 font-mono text-base font-bold text-[#10B981] tabular-nums">
              <Flame className="h-3.5 w-3.5" /> {combo}×
            </div>
          </div>
          <div className="obsidian-panel rounded-lg p-3">
            <div className="font-mono text-[10px] text-[#686873]">ACCURACY</div>
            <div className="mt-1 font-mono text-base font-bold text-[#38BDF8] tabular-nums">
              {stats.accuracy}%
            </div>
          </div>
          <div className="obsidian-panel rounded-lg p-3">
            <div className="font-mono text-[10px] text-[#686873]">AVG TIME</div>
            <div className="mt-1 font-mono text-base font-bold text-[#F2F2F5] tabular-nums">
              {stats.avgSec ? `${stats.avgSec}s` : "—"}
            </div>
          </div>
        </div>

        <div className="flex-1 min-h-0 obsidian-panel rounded-lg flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#25252B] px-3.5 py-2.5 shrink-0">
            <span className="text-xs font-semibold text-[#F2F2F5]">
              Question Queue ({questions.length})
            </span>
            <span className="font-mono text-[10.5px] text-[#8C8C96] tabular-nums">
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
                  className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors ${
                    isCurrent
                      ? "border-[#F2F2F5]/45 bg-[#1D1D22]"
                      : "border-[#25252B] bg-[#0F0F12] hover:border-[#35353E]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-medium text-[#F2F2F5] truncate">
                      <span className="font-mono text-[#686873] mr-1.5">
                        #{idx + 1}
                      </span>
                      {q.topic_name}
                    </div>
                    <div className="font-mono text-[9.5px] text-[#686873]">
                      {q.exam_track} · {q.difficulty} · {q.target_sec}s
                    </div>
                  </div>
                  {rec ? (
                    rec.correct ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-[#F43F5E]" />
                    )
                  ) : (
                    <span className="font-mono text-[9.5px] text-[#686873]">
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

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Clock,
  FileEdit,
  Keyboard,
  Loader2,
  Lock,
  Moon,
  Send,
  Sun,
  X,
} from "lucide-react";
import { useGovPrep } from "../context/GovPrepContext";
import {
  evaluateDescriptive,
  patchAttemptResponse,
  submitDestTest,
} from "../lib/api";
import type {
  CBTResponseRecord,
  CBTStatus,
  DescriptiveEvalResult,
  DESTResult,
} from "../types";

const DEST_PASSAGE =
  "Public sector banking and civil administration in India play a pivotal role in translating macroeconomic policy into inclusive last-mile prosperity. Officers selected through competitive generalist examinations are entrusted with credit discipline, grievance redressal, transparent governance, and digital financial inclusion across both urban centers and rural hinterlands. Consistent speed paired with high accuracy ensures reliable public documentation and timely citizen service delivery.";

const DESCRIPTIVE_PROMPTS = {
  ESSAY:
    "Digital Public Infrastructure (UPI, Account Aggregator & ONDC) as a catalyst for MSME formalization in Tier-2 and Tier-3 India (250 words).",
  LETTER:
    "Write a formal letter to the Regional Manager, State Bank of India, Amaravati Circle, proposing a targeted financial literacy and KCC renewal camp for smallholder farmers in Guntur district (150 words).",
};

function formatClock(sec: number): string {
  const s = Math.max(0, sec);
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

// Floating SBI Mains Calculator with M+, M-, MR, MC, √x, %
function SBICalculator({
  dark,
  onClose,
}: {
  dark: boolean;
  onClose: () => void;
}) {
  const [display, setDisplay] = useState("0");
  const [stored, setStored] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [fresh, setFresh] = useState(true);
  const [memory, setMemory] = useState(0);

  function inputDigit(d: string) {
    if (fresh) {
      setDisplay(d === "." ? "0." : d);
      setFresh(false);
    } else {
      if (d === "." && display.includes(".")) return;
      setDisplay(display === "0" && d !== "." ? d : display + d);
    }
  }

  function applyOp(nextOp: string) {
    const val = parseFloat(display);
    if (stored === null) {
      setStored(val);
    } else if (op && !fresh) {
      const res = compute(stored, val, op);
      setStored(res);
      setDisplay(String(Number(res.toFixed(6))));
    }
    setOp(nextOp);
    setFresh(true);
  }

  function compute(a: number, b: number, operator: string): number {
    if (operator === "+") return a + b;
    if (operator === "-") return a - b;
    if (operator === "×") return a * b;
    if (operator === "÷") return b === 0 ? 0 : a / b;
    return b;
  }

  function handleEquals() {
    if (stored === null || !op) return;
    const val = parseFloat(display);
    const res = compute(stored, val, op);
    setDisplay(String(Number(res.toFixed(6))));
    setStored(null);
    setOp(null);
    setFresh(true);
  }

  const val = parseFloat(display) || 0;

  return (
    <div
      className={`fixed bottom-16 right-6 z-50 w-[264px] rounded-xl border shadow-2xl overflow-hidden ${
        dark
          ? "border-white/15 bg-[#121833] text-[#F5F6FF]"
          : "border-slate-300 bg-white text-slate-900"
      }`}
    >
      <div className="flex items-center justify-between bg-[#1D4ED8] px-3 py-2 text-white">
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <Calculator className="h-3.5 w-3.5" />
          SBI Mains Calculator
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-0.5 hover:bg-white/20"
          aria-label="Close calculator"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="p-3 space-y-2">
        <div
          className={`rounded-lg border px-2.5 py-2 text-right font-mono tabular-nums ${
            dark
              ? "border-white/10 bg-[#080B18] text-[#F5F6FF]"
              : "border-slate-300 bg-slate-50 text-slate-900"
          }`}
        >
          <div className="flex items-center justify-between text-[10px] opacity-65">
            <span>{memory !== 0 ? `M: ${Number(memory.toFixed(2))}` : " "}</span>
            <span>{op ? `${stored} ${op}` : " "}</span>
          </div>
          <div className="text-lg font-bold truncate">{display}</div>
        </div>

        {/* Memory Row */}
        <div className="grid grid-cols-4 gap-1 font-mono text-[11px]">
          {[
            { label: "MC", run: () => setMemory(0) },
            { label: "MR", run: () => { setDisplay(String(Number(memory.toFixed(6)))); setFresh(true); } },
            { label: "M+", run: () => setMemory((m) => m + val) },
            { label: "M-", run: () => setMemory((m) => m - val) },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={btn.run}
              className={`rounded py-1.5 font-semibold ${
                dark
                  ? "bg-white/10 hover:bg-white/15 text-[#48C8FF]"
                  : "bg-blue-50 hover:bg-blue-100 text-blue-700"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {/* Scientific / Function Row */}
        <div className="grid grid-cols-4 gap-1 font-mono text-xs">
          <button
            type="button"
            onClick={() => {
              setDisplay("0");
              setStored(null);
              setOp(null);
              setFresh(true);
            }}
            className="rounded bg-rose-600 py-1.5 font-semibold text-white hover:bg-rose-500"
          >
            C
          </button>
          <button
            type="button"
            onClick={() => {
              if (val >= 0) {
                setDisplay(String(Number(Math.sqrt(val).toFixed(6))));
                setFresh(true);
              }
            }}
            className={`rounded py-1.5 font-semibold ${dark ? "bg-white/10 hover:bg-white/15" : "bg-slate-100 hover:bg-slate-200"}`}
          >
            √x
          </button>
          <button
            type="button"
            onClick={() => {
              setDisplay(String(Number((val / 100).toFixed(6))));
              setFresh(true);
            }}
            className={`rounded py-1.5 font-semibold ${dark ? "bg-white/10 hover:bg-white/15" : "bg-slate-100 hover:bg-slate-200"}`}
          >
            %
          </button>
          <button
            type="button"
            onClick={() => applyOp("÷")}
            className="rounded bg-[#1D4ED8] py-1.5 font-bold text-white hover:bg-blue-600"
          >
            ÷
          </button>

          {["7", "8", "9"].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => inputDigit(d)}
              className={`rounded py-1.5 font-semibold ${dark ? "bg-white/[0.06] hover:bg-white/12" : "bg-slate-100 hover:bg-slate-200"}`}
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => applyOp("×")}
            className="rounded bg-[#1D4ED8] py-1.5 font-bold text-white hover:bg-blue-600"
          >
            ×
          </button>

          {["4", "5", "6"].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => inputDigit(d)}
              className={`rounded py-1.5 font-semibold ${dark ? "bg-white/[0.06] hover:bg-white/12" : "bg-slate-100 hover:bg-slate-200"}`}
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => applyOp("-")}
            className="rounded bg-[#1D4ED8] py-1.5 font-bold text-white hover:bg-blue-600"
          >
            −
          </button>

          {["1", "2", "3"].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => inputDigit(d)}
              className={`rounded py-1.5 font-semibold ${dark ? "bg-white/[0.06] hover:bg-white/12" : "bg-slate-100 hover:bg-slate-200"}`}
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => applyOp("+")}
            className="rounded bg-[#1D4ED8] py-1.5 font-bold text-white hover:bg-blue-600"
          >
            +
          </button>

          <button
            type="button"
            onClick={() => inputDigit("0")}
            className={`col-span-2 rounded py-1.5 font-semibold ${dark ? "bg-white/[0.06] hover:bg-white/12" : "bg-slate-100 hover:bg-slate-200"}`}
          >
            0
          </button>
          <button
            type="button"
            onClick={() => inputDigit(".")}
            className={`rounded py-1.5 font-semibold ${dark ? "bg-white/[0.06] hover:bg-white/12" : "bg-slate-100 hover:bg-slate-200"}`}
          >
            .
          </button>
          <button
            type="button"
            onClick={handleEquals}
            className="rounded bg-emerald-600 py-1.5 font-bold text-white hover:bg-emerald-500"
          >
            =
          </button>
        </div>
      </div>
    </div>
  );
}

export function CBTMockArenaView({ attemptId }: { attemptId: string }) {
  const { attempts, upsertAttempt, navigate, addXp, showToast } = useGovPrep();

  const attempt = useMemo(
    () => attempts.find((a) => a.id === attemptId) ?? attempts[0],
    [attempts, attemptId],
  );

  // Authentic Light TCS iON theme by default + one-click Dark Mode toggle
  const [darkTheme, setDarkTheme] = useState(false);
  const [arenaMode, setArenaMode] = useState<"CBT" | "DESCRIPTIVE" | "DEST">("CBT");
  const [showCalc, setShowCalc] = useState(false);

  const [sectionIdx, setSectionIdx] = useState(0);
  const [lockedSections, setLockedSections] = useState<number[]>([]);
  const [secRemaining, setSecRemaining] = useState<number>(
    () => attempt?.sections[0]?.duration_sec ?? 1200,
  );

  const [activeQId, setActiveQId] = useState<string>(
    () => attempt?.sections[0]?.question_ids[0] ?? attempt?.questions[0]?.id ?? "",
  );
  const [responses, setResponses] = useState<Record<string, CBTResponseRecord>>(
    () => attempt?.responses ?? {},
  );
  const [draftOption, setDraftOption] = useState<number | null>(null);
  const dwellStartRef = useRef<number>(performance.now());

  // Descriptive State (30-min timer)
  const [descType, setDescType] = useState<"ESSAY" | "LETTER">("ESSAY");
  const [descText, setDescText] = useState("");
  const [descTimer, setDescTimer] = useState(30 * 60);
  const [descLoading, setDescLoading] = useState(false);
  const [descError, setDescError] = useState<string | null>(null);
  const [descResult, setDescResult] = useState<DescriptiveEvalResult | undefined>(
    attempt?.descriptive,
  );

  // DEST Typing Test State (15-min timer)
  const [destText, setDestText] = useState("");
  const [destTimer, setDestTimer] = useState(15 * 60);
  const [destStarted, setDestStarted] = useState(false);
  const [destResult, setDestResult] = useState<DESTResult | undefined>(
    attempt?.dest,
  );

  const currentSection = attempt?.sections[sectionIdx];
  const currentQuestion = useMemo(
    () => attempt?.questions.find((q) => q.id === activeQId),
    [attempt, activeQId],
  );

  // Sync draft option on question switch
  useEffect(() => {
    if (!activeQId) return;
    const rec = responses[activeQId];
    setDraftOption(rec?.selected_option ?? null);
    dwellStartRef.current = performance.now();
  }, [activeQId]);

  const lockAndAdvanceSection = useCallback(() => {
    if (!attempt) return;
    setLockedSections((prev) =>
      prev.includes(sectionIdx) ? prev : [...prev, sectionIdx],
    );
    if (sectionIdx + 1 < attempt.sections.length) {
      const nextIdx = sectionIdx + 1;
      setSectionIdx(nextIdx);
      setSecRemaining(attempt.sections[nextIdx].duration_sec);
      const firstQ = attempt.sections[nextIdx].question_ids[0];
      if (firstQ) setActiveQId(firstQ);
      showToast(`Section locked · Moved to ${attempt.sections[nextIdx].name}`);
    } else {
      showToast("All CBT sections completed — ready to submit exam.");
    }
  }, [attempt, sectionIdx, showToast]);

  // Sectional Auto-Locking Countdown
  useEffect(() => {
    if (arenaMode !== "CBT" || !currentSection) return;
    const id = window.setInterval(() => {
      setSecRemaining((prev) => {
        if (prev <= 1) {
          lockAndAdvanceSection();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [arenaMode, currentSection, lockAndAdvanceSection]);

  // Descriptive 30-min Countdown
  useEffect(() => {
    if (arenaMode !== "DESCRIPTIVE" || descResult) return;
    const id = window.setInterval(() => {
      setDescTimer((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [arenaMode, descResult]);

  // DEST 15-min Countdown
  useEffect(() => {
    if (arenaMode !== "DEST" || !destStarted || destResult) return;
    const id = window.setInterval(() => {
      setDestTimer((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [arenaMode, destStarted, destResult]);

  const commitQuestion = useCallback(
    (
      nextStatus: CBTStatus,
      selectedOpt: number | null,
      moveToNextQ: boolean,
    ) => {
      if (!attempt || !activeQId || !currentSection) return;
      const elapsed = Math.round(performance.now() - dwellStartRef.current);
      const prevRec = responses[activeQId];
      const wasMarkedBefore =
        prevRec?.visited_marked_before ||
        prevRec?.status === "MARKED" ||
        prevRec?.status === "ANSWERED_MARKED";
      const passNumber: 1 | 2 = wasMarkedBefore ? 2 : 1;

      const updated: CBTResponseRecord = {
        question_id: activeQId,
        selected_option: selectedOpt,
        status: nextStatus,
        dwell_ms: (prevRec?.dwell_ms ?? 0) + elapsed,
        pass_number: passNumber,
        visited_marked_before:
          wasMarkedBefore ||
          nextStatus === "MARKED" ||
          nextStatus === "ANSWERED_MARKED",
      };

      const nextResponses = { ...responses, [activeQId]: updated };
      setResponses(nextResponses);
      dwellStartRef.current = performance.now();

      void patchAttemptResponse(attempt.id, {
        question_id: activeQId,
        selected_option: selectedOpt,
        status: nextStatus,
        dwell_ms: updated.dwell_ms,
        pass_number: passNumber,
      });

      if (moveToNextQ) {
        const qList = currentSection.question_ids;
        const pos = qList.indexOf(activeQId);
        if (pos !== -1 && pos + 1 < qList.length) {
          const nextId = qList[pos + 1];
          if (nextResponses[nextId]?.status === "NOT_VISITED") {
            nextResponses[nextId] = {
              ...nextResponses[nextId],
              status: "NOT_ANSWERED",
            };
            setResponses({ ...nextResponses });
          }
          setActiveQId(nextId);
        }
      }
    },
    [attempt, activeQId, currentSection, responses],
  );

  // Keyboard shortcuts: 1-5 select option, Enter Save & Next, M Mark for Review
  useEffect(() => {
    if (arenaMode !== "CBT") return;
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (["1", "2", "3", "4", "5"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (currentQuestion && idx < currentQuestion.options.length) {
          setDraftOption(idx);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        commitQuestion(
          draftOption !== null ? "ANSWERED" : "NOT_ANSWERED",
          draftOption,
          true,
        );
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        commitQuestion(
          draftOption !== null ? "ANSWERED_MARKED" : "MARKED",
          draftOption,
          true,
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [arenaMode, currentQuestion, draftOption, commitQuestion]);

  async function handleSubmitDescriptive() {
    if (!attempt || descLoading) return;
    setDescLoading(true);
    setDescError(null);
    try {
      const res = await evaluateDescriptive({
        attempt_id: attempt.id,
        task_type: descType,
        prompt: DESCRIPTIVE_PROMPTS[descType],
        content: descText,
      });
      setDescResult(res);
      upsertAttempt({ ...attempt, responses, descriptive: res });
      addXp(60);
      showToast(`Descriptive scored ${res.score}/${res.max_score}`);
    } catch (err) {
      setDescError(
        err instanceof Error ? err.message : "Failed to evaluate descriptive response.",
      );
    } finally {
      setDescLoading(false);
    }
  }

  async function handleSubmitDest() {
    if (!attempt) return;
    const elapsed = Math.max(15, 15 * 60 - destTimer);
    const res = await submitDestTest(attempt.id, {
      typed_text: destText,
      reference_text: DEST_PASSAGE,
      elapsed_seconds: elapsed,
    });
    setDestResult(res);
    upsertAttempt({ ...attempt, responses, dest: res, computer_score_pct: 78 });
    addXp(50);
    showToast(`DEST Completed · ${res.net_wpm} WPM · ${res.error_pct}% Error`);
  }

  function handleFinalSubmitExam() {
    if (!attempt) return;
    const finalized = {
      ...attempt,
      responses,
      descriptive: descResult,
      dest: destResult,
      status: "SUBMITTED" as const,
      submitted_at: new Date().toISOString(),
    };
    upsertAttempt(finalized);
    addXp(120);
    navigate(`/analytics/${attempt.id}`);
  }

  const statusCounts = useMemo(() => {
    const counts: Record<CBTStatus, number> = {
      ANSWERED: 0,
      NOT_ANSWERED: 0,
      NOT_VISITED: 0,
      MARKED: 0,
      ANSWERED_MARKED: 0,
    };
    Object.values(responses).forEach((r) => {
      counts[r.status] = (counts[r.status] ?? 0) + 1;
    });
    return counts;
  }, [responses]);

  if (!attempt) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 text-slate-900">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Return to Command Center
        </button>
      </div>
    );
  }

  // Palette color mapping matching authentic TCS iON conventions
  function paletteClass(status: CBTStatus): string {
    switch (status) {
      case "ANSWERED":
        return "bg-emerald-600 text-white border-emerald-700";
      case "NOT_ANSWERED":
        return "bg-rose-600 text-white border-rose-700";
      case "MARKED":
        return "bg-purple-600 text-white border-purple-700 rounded-full";
      case "ANSWERED_MARKED":
        return "bg-indigo-600 text-white border-emerald-400 ring-2 ring-emerald-400 rounded-full";
      default:
        return darkTheme
          ? "bg-[#1A2242] text-[#929BB5] border-white/10"
          : "bg-slate-100 text-slate-700 border-slate-300";
    }
  }

  const destWordsTyped = destText.trim().split(/\s+/).filter(Boolean).length;
  const destElapsedMin = Math.max(0.25, (15 * 60 - destTimer) / 60);
  const liveWpm = destStarted ? Math.round(destText.length / 5 / destElapsedMin) : 0;

  return (
    <div
      className={`h-screen overflow-hidden flex flex-col ${
        darkTheme
          ? "bg-[#080B18] text-[#F5F6FF]"
          : "bg-white text-slate-900"
      }`}
    >
      {/* TOP EXAM BAR (Authentic TCS iON Blue Header) */}
      <header className="h-12 shrink-0 flex items-center justify-between gap-3 bg-[#1E3A8A] px-4 text-white border-b border-blue-950">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-1 text-xs hover:bg-white/20 whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Exit
          </button>
          <div className="min-w-0">
            <div className="font-display text-xs sm:text-sm font-bold truncate">
              TCS iON CBT · {attempt.title}
            </div>
          </div>
        </div>

        {/* Mode Switcher + Calculator + Light/Dark Toggle + Submit */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:flex items-center rounded-md bg-blue-950/70 p-0.5 text-[11px] font-medium">
            <button
              type="button"
              onClick={() => setArenaMode("CBT")}
              className={`rounded px-2.5 py-1 transition-colors ${
                arenaMode === "CBT" ? "bg-white text-blue-900 font-semibold" : "text-blue-200 hover:text-white"
              }`}
            >
              Objective CBT
            </button>
            <button
              type="button"
              onClick={() => setArenaMode("DESCRIPTIVE")}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 transition-colors ${
                arenaMode === "DESCRIPTIVE"
                  ? "bg-white text-blue-900 font-semibold"
                  : "text-blue-200 hover:text-white"
              }`}
            >
              <FileEdit className="h-3 w-3" /> Descriptive (30m)
            </button>
            <button
              type="button"
              onClick={() => setArenaMode("DEST")}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 transition-colors ${
                arenaMode === "DEST"
                  ? "bg-white text-blue-900 font-semibold"
                  : "text-blue-200 hover:text-white"
              }`}
            >
              <Keyboard className="h-3 w-3" /> SSC DEST (15m)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowCalc((c) => !c)}
            className={`inline-flex items-center gap-1 rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              showCalc
                ? "bg-amber-400 text-slate-950"
                : "bg-white/15 text-white hover:bg-white/25"
            }`}
          >
            <Calculator className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Calc</span>
          </button>

          <button
            type="button"
            onClick={() => setDarkTheme((d) => !d)}
            className="inline-flex items-center gap-1 rounded bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/25 whitespace-nowrap"
            title="Toggle authentic light TCS iON vs dark mode"
          >
            {darkTheme ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{darkTheme ? "Light iON" : "Dark"}</span>
          </button>

          <button
            type="button"
            onClick={handleFinalSubmitExam}
            className="inline-flex items-center gap-1 rounded bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
          >
            Submit Exam
          </button>
        </div>
      </header>

      {/* OBJECTIVE CBT WORKSPACE */}
      {arenaMode === "CBT" && currentSection && (
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* LEFT MAIN QUESTION AREA */}
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            {/* Sectional Bar + Auto-Locking Timer */}
            <div
              className={`shrink-0 flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 ${
                darkTheme
                  ? "border-white/10 bg-[#10162E]"
                  : "border-slate-200 bg-slate-100"
              }`}
            >
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {attempt.sections.map((sec, idx) => {
                  const isLocked = lockedSections.includes(idx);
                  const isActive = idx === sectionIdx;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      disabled={isLocked}
                      onClick={() => {
                        if (isLocked || isActive) return;
                        setSectionIdx(idx);
                        setSecRemaining(sec.duration_sec);
                        if (sec.question_ids[0]) setActiveQId(sec.question_ids[0]);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                        isActive
                          ? "bg-[#2563EB] text-white"
                          : isLocked
                            ? "bg-slate-300/60 text-slate-500 cursor-not-allowed dark:bg-white/5"
                            : darkTheme
                              ? "bg-white/5 text-[#C8D0E8] hover:bg-white/10"
                              : "bg-white text-slate-700 border border-slate-300 hover:bg-blue-50"
                      }`}
                    >
                      {isLocked && <Lock className="h-3 w-3" />}
                      {sec.name}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="flex items-center gap-1.5 font-mono text-xs font-bold tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-rose-500" />
                  <span className={secRemaining < 180 ? "text-rose-500" : ""}>
                    Section Time: {formatClock(secRemaining)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={lockAndAdvanceSection}
                  className={`rounded border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
                    darkTheme
                      ? "border-white/15 text-[#FBBF24] hover:bg-white/5"
                      : "border-amber-500/50 bg-amber-50 text-amber-800 hover:bg-amber-100"
                  }`}
                >
                  Lock & Next Sec
                </button>
              </div>
            </div>

            {/* Question Header Strip */}
            {currentQuestion && (
              <div
                className={`shrink-0 flex items-center justify-between border-b px-4 py-2 text-xs ${
                  darkTheme
                    ? "border-white/10 bg-[#0D1329]"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="font-semibold">
                  Question No.{" "}
                  <span className="font-mono">
                    {currentSection.question_ids.indexOf(currentQuestion.id) + 1}
                  </span>{" "}
                  <span className="ml-2 font-mono text-[11px] opacity-70">
                    (Pass {responses[currentQuestion.id]?.pass_number ?? 1})
                  </span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[11px]">
                  <span className="text-emerald-600 dark:text-[#B9F36A]">
                    +{currentSection.marks_correct} Correct
                  </span>
                  <span className="text-rose-600 dark:text-rose-400">
                    −{currentSection.marks_wrong} Wrong
                  </span>
                </div>
              </div>
            )}

            {/* Split-Screen Question Canvas (DI Table / Chart / Passage + Options) */}
            {currentQuestion && (
              <div
                className={`flex-1 min-h-0 overflow-y-auto p-5 ${
                  darkTheme ? "thin-scroll" : "thin-scroll-light"
                }`}
              >
                <div
                  className={
                    currentQuestion.di_table || currentQuestion.passage
                      ? "grid grid-cols-1 xl:grid-cols-2 gap-5 h-full"
                      : "max-w-3xl"
                  }
                >
                  {/* Split Left: DI Table + Recharts Bar Chart or RC Passage */}
                  {(currentQuestion.di_table || currentQuestion.passage) && (
                    <div
                      className={`rounded-xl border p-4 space-y-4 ${
                        darkTheme
                          ? "border-white/10 bg-[#10162E]"
                          : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      {currentQuestion.di_table && (
                        <>
                          <div>
                            <div className="font-display text-sm font-bold">
                              {currentQuestion.di_table.title}
                            </div>
                            {currentQuestion.di_table.subtitle && (
                              <div className="text-xs opacity-70">
                                {currentQuestion.di_table.subtitle}
                              </div>
                            )}
                          </div>
                          <table className="w-full text-xs font-mono tabular-nums border-collapse">
                            <thead>
                              <tr
                                className={
                                  darkTheme
                                    ? "bg-white/10 text-[#48C8FF]"
                                    : "bg-blue-50 text-blue-900"
                                }
                              >
                                {currentQuestion.di_table.headers.map((h) => (
                                  <th
                                    key={h}
                                    className="border border-slate-300/40 px-2.5 py-1.5 text-left"
                                  >
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {currentQuestion.di_table.rows.map((r, rIdx) => (
                                <tr key={rIdx}>
                                  {r.map((cell, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className="border border-slate-300/30 px-2.5 py-1.5"
                                    >
                                      {cell}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {currentQuestion.di_table.chartData && (
                            <div className="h-[175px] w-full pt-2">
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={currentQuestion.di_table.chartData}>
                                  <CartesianGrid
                                    strokeDasharray="3 3"
                                    stroke={darkTheme ? "rgba(255,255,255,0.08)" : "#e2e8f0"}
                                  />
                                  <XAxis
                                    dataKey="label"
                                    tick={{
                                      fontSize: 11,
                                      fill: darkTheme ? "#929BB5" : "#475569",
                                    }}
                                  />
                                  <YAxis
                                    tick={{
                                      fontSize: 11,
                                      fill: darkTheme ? "#929BB5" : "#475569",
                                    }}
                                  />
                                  <Tooltip />
                                  <Bar
                                    dataKey="primary"
                                    name={currentQuestion.di_table.chartPrimaryLabel ?? "Series 1"}
                                    fill="#2563EB"
                                    radius={[4, 4, 0, 0]}
                                  />
                                  <Bar
                                    dataKey="secondary"
                                    name={currentQuestion.di_table.chartSecondaryLabel ?? "Series 2"}
                                    fill="#10B981"
                                    radius={[4, 4, 0, 0]}
                                  />
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          )}
                        </>
                      )}

                      {currentQuestion.passage && (
                        <div>
                          <div className="font-mono text-xs font-semibold text-blue-600 dark:text-[#48C8FF] mb-2">
                            READING PASSAGE
                          </div>
                          <p className="text-sm leading-relaxed">
                            {currentQuestion.passage}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Question Stem & Radio Options */}
                  <div className="space-y-4">
                    <p className="text-[15px] font-medium leading-relaxed">
                      {currentQuestion.stem}
                    </p>
                    <div className="space-y-2.5">
                      {currentQuestion.options.map((opt, idx) => {
                        const checked = draftOption === idx;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setDraftOption(idx)}
                            className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors ${
                              checked
                                ? darkTheme
                                  ? "border-[#48C8FF] bg-[#48C8FF]/15 text-[#F5F6FF]"
                                  : "border-blue-600 bg-blue-50 text-blue-950 font-medium"
                                : darkTheme
                                  ? "border-white/10 bg-[#121833] hover:border-white/25"
                                  : "border-slate-200 bg-white hover:bg-slate-50"
                            }`}
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] ${
                                checked
                                  ? "border-blue-600 bg-blue-600 text-white"
                                  : "border-slate-400"
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Action Footer */}
            <div
              className={`shrink-0 flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 ${
                darkTheme
                  ? "border-white/10 bg-[#10162E]"
                  : "border-slate-200 bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    commitQuestion(
                      draftOption !== null ? "ANSWERED_MARKED" : "MARKED",
                      draftOption,
                      true,
                    )
                  }
                  className="rounded-md bg-purple-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-purple-500 whitespace-nowrap"
                >
                  Mark for Review & Next [M]
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftOption(null);
                    commitQuestion("NOT_ANSWERED", null, false);
                  }}
                  className={`rounded-md border px-3 py-2 text-xs font-medium whitespace-nowrap ${
                    darkTheme
                      ? "border-white/15 hover:bg-white/5"
                      : "border-slate-300 bg-white hover:bg-slate-100"
                  }`}
                >
                  Clear Response
                </button>
              </div>

              <div className="flex items-center gap-3">
                <span className="hidden xl:inline font-mono text-[11px] opacity-65">
                  Keys: 1–4 Option · Enter Save · M Mark
                </span>
                <button
                  type="button"
                  onClick={() =>
                    commitQuestion(
                      draftOption !== null ? "ANSWERED" : "NOT_ANSWERED",
                      draftOption,
                      true,
                    )
                  }
                  className="rounded-md bg-[#2563EB] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 whitespace-nowrap"
                >
                  Save & Next [Enter]
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT SIDEBAR: 5-STATUS QUESTION PALETTE */}
          <aside
            className={`w-full lg:w-[276px] shrink-0 border-t lg:border-t-0 lg:border-l flex flex-col overflow-hidden ${
              darkTheme
                ? "border-white/10 bg-[#0D1329]"
                : "border-slate-200 bg-[#F8FAFC]"
            }`}
          >
            {/* Candidate Info */}
            <div
              className={`p-3 border-b shrink-0 ${
                darkTheme ? "border-white/10" : "border-slate-200 bg-blue-50/70"
              }`}
            >
              <div className="text-xs font-bold">AP B.Tech ’27 Candidate</div>
              <div className="font-mono text-[10.5px] opacity-70">
                Exam: {attempt.exam_code} · Target Cutoff: {attempt.cutoff_score}
              </div>
            </div>

            {/* 5-Status Legend */}
            <div
              className={`grid grid-cols-2 gap-1.5 p-3 border-b text-[10.5px] shrink-0 ${
                darkTheme ? "border-white/10" : "border-slate-200"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-emerald-600 font-mono text-[10px] font-bold text-white">
                  {statusCounts.ANSWERED}
                </span>
                <span>Answered</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-rose-600 font-mono text-[10px] font-bold text-white">
                  {statusCounts.NOT_ANSWERED}
                </span>
                <span>Not Answered</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-slate-400 bg-slate-200 font-mono text-[10px] font-bold text-slate-800">
                  {statusCounts.NOT_VISITED}
                </span>
                <span>Not Visited</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-purple-600 font-mono text-[10px] font-bold text-white">
                  {statusCounts.MARKED}
                </span>
                <span>Marked</span>
              </div>
              <div className="col-span-2 flex items-center gap-1.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 ring-2 ring-emerald-400 font-mono text-[10px] font-bold text-white">
                  {statusCounts.ANSWERED_MARKED}
                </span>
                <span>Answered & Marked for Review</span>
              </div>
            </div>

            {/* Palette Grid (Scrollable) */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3">
              <div className="mb-2 text-[11px] font-semibold opacity-75">
                {currentSection.name}
              </div>
              <div className="grid grid-cols-5 gap-2">
                {currentSection.question_ids.map((qid, i) => {
                  const st = responses[qid]?.status ?? "NOT_VISITED";
                  const isCurr = qid === activeQId;
                  return (
                    <button
                      key={qid}
                      type="button"
                      onClick={() => {
                        setActiveQId(qid);
                        if (st === "NOT_VISITED") {
                          setResponses((prev) => ({
                            ...prev,
                            [qid]: { ...prev[qid], status: "NOT_ANSWERED" },
                          }));
                        }
                      }}
                      className={`h-9 w-9 flex items-center justify-center rounded border font-mono text-xs font-bold transition-transform ${paletteClass(st)} ${
                        isCurr ? "scale-105 ring-2 ring-amber-400" : ""
                      }`}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* 30-MIN DESCRIPTIVE EDITOR (SBI PO MAINS) */}
      {arenaMode === "DESCRIPTIVE" && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 overflow-hidden">
          <div
            className={`lg:col-span-7 flex flex-col rounded-xl border overflow-hidden ${
              darkTheme ? "border-white/10 bg-[#10162E]" : "border-slate-200 bg-white"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/20 px-4 py-3 shrink-0">
              <div className="flex items-center gap-2">
                {(["ESSAY", "LETTER"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setDescType(t)}
                    className={`rounded px-3 py-1 text-xs font-semibold ${
                      descType === t
                        ? "bg-blue-600 text-white"
                        : darkTheme
                          ? "bg-white/5 text-[#929BB5]"
                          : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {t === "ESSAY" ? "Essay (15 Marks)" : "Formal Letter (10 Marks)"}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3 font-mono text-xs font-bold tabular-nums">
                <span>
                  {descText.trim().split(/\s+/).filter(Boolean).length} words
                </span>
                <span className="text-rose-500">{formatClock(descTimer)}</span>
              </div>
            </div>

            <div className="px-4 py-3 text-xs opacity-85 border-b border-slate-200/20 shrink-0">
              <strong>Prompt:</strong> {DESCRIPTIVE_PROMPTS[descType]}
            </div>

            <textarea
              value={descText}
              onChange={(e) => setDescText(e.target.value)}
              placeholder="Draft your structured response here (Introduction, 2 analytical body paragraphs with RBI/economic data, and balanced conclusion)..."
              className={`flex-1 min-h-0 w-full resize-none p-4 text-sm leading-relaxed focus:outline-none ${
                darkTheme ? "bg-[#0A0F22] text-[#F5F6FF]" : "bg-white text-slate-900"
              }`}
            />

            <div className="flex items-center justify-between border-t border-slate-200/20 px-4 py-2.5 shrink-0">
              {descError ? (
                <span className="text-xs text-rose-500">{descError}</span>
              ) : (
                <span className="text-xs opacity-70">
                  Evaluated by Gemini SBI Examiner Rubric
                </span>
              )}
              <button
                type="button"
                disabled={descLoading}
                onClick={() => void handleSubmitDescriptive()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {descLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Evaluate with Gemini
              </button>
            </div>
          </div>

          {/* Right: Examiner Rubric Scorecard */}
          <div
            className={`lg:col-span-5 rounded-xl border p-4 overflow-y-auto ${
              darkTheme
                ? "border-white/10 bg-[#10162E] thin-scroll"
                : "border-slate-200 bg-slate-50 thin-scroll-light"
            }`}
          >
            <h2 className="font-display text-sm font-bold">
              SBI Mains Descriptive Rubric
            </h2>
            {descResult ? (
              <div className="mt-4 space-y-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs opacity-70">{descResult.source}</span>
                  <span className="font-mono text-2xl font-bold text-emerald-500 tabular-nums">
                    {descResult.score} / {descResult.max_score}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {Object.entries(descResult.rubric).map(([k, v]) => (
                    <div key={k}>
                      <div className="flex justify-between text-xs mb-1 capitalize">
                        <span>{k.replace("_", " ")}</span>
                        <span className="font-mono font-semibold">{v}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-300/30 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{ width: `${v}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="rounded-lg border border-blue-500/25 bg-blue-500/10 p-3 text-xs leading-relaxed">
                  {descResult.feedback}
                </div>
                {descResult.improvements.length > 0 && (
                  <ul className="space-y-1.5 text-xs list-disc pl-4">
                    {descResult.improvements.map((imp) => (
                      <li key={imp}>{imp}</li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <p className="mt-3 text-xs opacity-70 leading-relaxed">
                Submit your essay or formal letter (minimum 15 words) to receive live IBPS/SBI rubric grading across Structure, Banking Depth, Grammar, and Relevance.
              </p>
            )}
          </div>
        </div>
      )}

      {/* 15-MIN SSC DEST TYPING TEST */}
      {arenaMode === "DEST" && (
        <div className="flex-1 min-h-0 flex flex-col gap-3.5 p-4 overflow-hidden max-w-5xl mx-auto w-full">
          <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div>
              <h2 className="font-display text-base font-bold">
                SSC CGL Tier-II Data Entry Speed Test (DEST · 15 Min)
              </h2>
              <p className="text-xs opacity-70">
                Qualifying Target: ≥ 27 WPM & ≤ 20% Error Percentage
              </p>
            </div>
            <div className="flex items-center gap-4 font-mono text-xs font-bold tabular-nums">
              <span>Live WPM: {liveWpm}</span>
              <span>Keystrokes: {destText.length}</span>
              <span>Words: {destWordsTyped}</span>
              <span className="text-rose-500">{formatClock(destTimer)}</span>
            </div>
          </div>

          <div
            className={`rounded-xl border p-4 text-sm leading-relaxed select-none shrink-0 ${
              darkTheme
                ? "border-white/10 bg-[#10162E] text-[#D6DCF0]"
                : "border-slate-300 bg-slate-50 text-slate-800"
            }`}
          >
            {DEST_PASSAGE}
          </div>

          <textarea
            value={destText}
            onChange={(e) => {
              if (!destStarted) setDestStarted(true);
              setDestText(e.target.value);
            }}
            placeholder="Start typing the passage above accurately to begin the 15-minute DEST clock..."
            className={`flex-1 min-h-0 w-full rounded-xl border p-4 font-mono text-sm leading-relaxed focus:outline-none ${
              darkTheme
                ? "border-white/15 bg-[#0A0F22] text-[#F5F6FF]"
                : "border-slate-300 bg-white text-slate-900"
            }`}
          />

          <div className="flex items-center justify-between shrink-0">
            {destResult ? (
              <div className="flex items-center gap-3 text-xs font-mono">
                <CheckCircle2
                  className={`h-4 w-4 ${destResult.passed ? "text-emerald-500" : "text-rose-500"}`}
                />
                <span>
                  Net WPM: <strong>{destResult.net_wpm}</strong> · Error:{" "}
                  <strong>{destResult.error_pct}%</strong> ·{" "}
                  <strong>{destResult.passed ? "QUALIFIED" : "RETRY NEEDED"}</strong>
                </span>
              </div>
            ) : (
              <span className="text-xs opacity-70">
                Feeds directly into the SSC CGL Tier-2 Dual-Pass Validator
              </span>
            )}
            <button
              type="button"
              disabled={!destText.trim()}
              onClick={() => void handleSubmitDest()}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              Submit DEST Evaluation
            </button>
          </div>
        </div>
      )}

      {/* Floating SBI Mains Calculator */}
      {showCalc && (
        <SBICalculator dark={darkTheme} onClose={() => setShowCalc(false)} />
      )}
    </div>
  );
}

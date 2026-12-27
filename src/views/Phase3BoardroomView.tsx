import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  UserCheck,
} from "lucide-react";
import { PSYCHOMETRIC_STATEMENTS } from "../data/seedData";
import { evaluatePsychometric, sendPhase3Interview } from "../lib/api";
import { useGovPrep } from "../context/GovPrepContext";
import type { PsychometricEvaluation } from "../types";

type Phase3Mode = "PANEL" | "PSYCHOMETRIC";

const STARTER_ANSWERS = [
  "My B.Tech analytical training helps evaluate credit risk & MSME cashflows objectively while serving rural AP inclusion.",
  "RBI's Standing Deposit Facility absorbs surplus liquidity without collateral, anchoring the LAF floor 25 bps below Repo.",
];

export function Phase3BoardroomView() {
  const {
    interviewHistory,
    interviewScores,
    appendInterviewTurns,
    resetInterview,
    psychometricAnswers,
    setPsychometricAnswer,
    resetPsychometric,
    addXp,
    showToast,
  } = useGovPrep();

  const [mode, setMode] = useState<Phase3Mode>("PANEL");

  // --- INTERVIEW BOARDROOM STATE ---
  const [replyInput, setReplyInput] = useState("");
  const [sending, setSending] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [interviewHistory.length]);

  async function handleSendInterview(overrideText?: string) {
    const text = (overrideText ?? replyInput).trim();
    if (!text || sending) return;
    setSending(true);
    setPanelError(null);
    if (!overrideText) setReplyInput("");

    const candidateTurn = {
      id: `c-${Date.now()}`,
      role: "candidate" as const,
      text,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    try {
      const res = await sendPhase3Interview({
        message: text,
        history: interviewHistory.map((h) => ({ role: h.role, text: h.text })),
      });
      const panelTurn = {
        id: `p-${Date.now() + 1}`,
        role: "panel" as const,
        panelist: res.panelist,
        text: res.reply,
        tip: res.tip,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      appendInterviewTurns([candidateTurn, panelTurn], {
        communication: res.communication_score,
        bankingDepth: res.banking_depth_score,
        composure: res.composure_score,
      });
      addXp(25);
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : "Boardroom AI panel unavailable.",
      );
    } finally {
      setSending(false);
    }
  }

  // --- 60-Q PSYCHOMETRIC CONSISTENCY AUDIT ---
  const [page, setPage] = useState(0); // 0..5 (10 statements/page)
  const [audit, setAudit] = useState<PsychometricEvaluation | null>(null);
  const pageStatements = useMemo(
    () => PSYCHOMETRIC_STATEMENTS.slice(page * 10, page * 10 + 10),
    [page],
  );

  // Live evaluation whenever answers change
  useEffect(() => {
    let active = true;
    void evaluatePsychometric(psychometricAnswers).then((res) => {
      if (active) setAudit(res);
    });
    return () => {
      active = false;
    };
  }, [psychometricAnswers]);

  const answeredCount = Object.keys(psychometricAnswers).length;

  return (
    <div className="h-full flex flex-col gap-3 min-h-0">
      {/* Segmented Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0D1329] p-1">
          {(
            [
              { id: "PANEL", label: "AI Panel Studio", icon: MessageSquare },
              {
                id: "PSYCHOMETRIC",
                label: "60-Q Psychometric Audit",
                icon: Brain,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`relative flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active ? "text-[#F5F6FF]" : "text-[#929BB5] hover:text-[#F5F6FF]"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="phase3TabPill"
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

        <span className="font-mono text-xs text-[#929BB5]">
          SBI PO Phase-III · 50 Marks Interview + Qualifying Psychometric Test
        </span>
      </div>

      {/* MODE 1: AI PANEL STUDIO */}
      {mode === "PANEL" && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* Left 4 Cols: Candidate Dossier + Live Scorecards */}
          <section className="lg:col-span-4 aurora-panel rounded-2xl p-4 flex flex-col justify-between gap-3 overflow-y-auto thin-scroll">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-[#48C8FF]" />
                  <h2 className="font-display text-sm font-semibold text-[#F5F6FF]">
                    Candidate Dossier
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetInterview();
                    showToast("Boardroom session reset");
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-[#929BB5] hover:text-[#F5F6FF]"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              </div>

              <div className="rounded-xl border border-white/[0.07] bg-[#0B1024]/80 p-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#929BB5]">Profile</span>
                  <span className="font-medium text-[#F5F6FF]">B.Tech (June 2027)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#929BB5]">Home Circle</span>
                  <span className="font-medium text-[#FBBF24]">Andhra Pradesh (Amaravati)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#929BB5]">Target Cadre</span>
                  <span className="font-medium text-[#48C8FF]">SBI PO Generalist</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#929BB5]">Focus Areas</span>
                  <span className="font-medium text-[#C8D0E8]">RBI · MSME · Ethics</span>
                </div>
              </div>

              {/* Live Scorecards */}
              <div className="space-y-2.5 pt-1">
                <div className="font-mono text-[10.5px] text-[#929BB5]">
                  LIVE BOARD SCORECARD
                </div>
                {[
                  {
                    label: "Communication Clarity",
                    val: interviewScores.communication,
                    bar: "bg-[#48C8FF]",
                    txt: "text-[#48C8FF]",
                  },
                  {
                    label: "Banking & Economy Depth",
                    val: interviewScores.bankingDepth,
                    bar: "bg-[#9B8CFF]",
                    txt: "text-[#9B8CFF]",
                  },
                  {
                    label: "Officer Composure",
                    val: interviewScores.composure,
                    bar: "bg-[#B9F36A]",
                    txt: "text-[#B9F36A]",
                  },
                ].map((s) => (
                  <div key={s.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-[#D2DAF0]">{s.label}</span>
                      <span className={`font-mono font-bold tabular-nums ${s.txt}`}>
                        {s.val}/100
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${s.bar} transition-all duration-500`}
                        style={{ width: `${s.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Starter Answers */}
            <div className="space-y-1.5 border-t border-white/[0.07] pt-3">
              <div className="font-mono text-[10px] text-[#929BB5]">
                SAMPLE RESPONSES (CLICK TO SEND)
              </div>
              {STARTER_ANSWERS.map((ans) => (
                <button
                  key={ans}
                  type="button"
                  disabled={sending}
                  onClick={() => void handleSendInterview(ans)}
                  className="w-full rounded-lg border border-white/[0.07] bg-[#0B1024]/75 p-2 text-left text-[11px] text-[#C8D0E8] hover:border-[#48C8FF]/45 hover:text-[#F5F6FF] transition-colors"
                >
                  “{ans}”
                </button>
              ))}
            </div>
          </section>

          {/* Right 8 Cols: Full-Height Conversational Gemini Interview Boardroom */}
          <section className="lg:col-span-8 min-h-[380px] lg:min-h-0 aurora-panel rounded-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3 shrink-0">
              <div>
                <h1 className="font-display text-sm font-semibold text-[#F5F6FF]">
                  Gemini Interview Boardroom · SBI PO Panel
                </h1>
                <p className="text-[11px] text-[#929BB5]">
                  Live multi-turn cross-examination with instant panelist scoring
                </p>
              </div>
              <span className="font-mono text-[10.5px] text-[#B9F36A]">
                {interviewHistory.length} turns
              </span>
            </div>

            {/* Scrollable Chat History */}
            <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-4 space-y-3">
              {interviewHistory.map((turn) => (
                <div
                  key={turn.id}
                  className={`flex flex-col ${
                    turn.role === "candidate" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl border p-3.5 text-xs leading-relaxed ${
                      turn.role === "candidate"
                        ? "border-[#9B8CFF]/40 bg-[#9B8CFF]/15 text-[#F5F6FF]"
                        : "border-white/[0.09] bg-[#0B1024]/90 text-[#E0E6F8]"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-3 font-mono text-[10px]">
                      <span
                        className={
                          turn.role === "candidate"
                            ? "text-[#C7BDFF]"
                            : "text-[#48C8FF]"
                        }
                      >
                        {turn.role === "candidate"
                          ? "You (Candidate)"
                          : turn.panelist ?? "SBI Interview Board"}
                      </span>
                      <span className="text-[#929BB5]">{turn.timestamp}</span>
                    </div>
                    <p>{turn.text}</p>
                    {turn.tip && (
                      <div className="mt-2 rounded-lg border border-[#B9F36A]/25 bg-[#B9F36A]/10 px-2.5 py-1.5 text-[11px] text-[#B9F36A]">
                        Board Tip: {turn.tip}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex items-center gap-2 text-xs text-[#48C8FF]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Panelist is evaluating your response...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {panelError && (
              <div className="mx-4 mb-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-200">
                {panelError}
              </div>
            )}

            {/* Answer Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSendInterview();
              }}
              className="flex items-center gap-2 border-t border-white/[0.07] p-3 shrink-0"
            >
              <input
                value={replyInput}
                onChange={(e) => setReplyInput(e.target.value)}
                placeholder="Type your structured answer to the SBI Board..."
                className="flex-1 rounded-xl border border-white/[0.1] bg-[#0A0F22] px-3.5 py-2.5 text-xs text-[#F5F6FF] placeholder-[#929BB5] focus:border-[#9B8CFF] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !replyInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#9B8CFF] px-4 py-2.5 text-xs font-semibold text-[#080B18] hover:brightness-110 disabled:opacity-50 whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5" /> Respond
              </button>
            </form>
          </section>
        </div>
      )}

      {/* MODE 2: 60-Q PSYCHOMETRIC CONSISTENCY AUDIT */}
      {mode === "PSYCHOMETRIC" && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* Left 7 Cols: Paginated Behavioral Statements (10/page, 1-5 Likert) */}
          <section className="lg:col-span-7 min-h-[380px] lg:min-h-0 aurora-panel rounded-2xl flex flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3 shrink-0">
              <div>
                <h2 className="font-display text-sm font-semibold text-[#F5F6FF]">
                  60-Statement Behavioral Inventory (Page {page + 1} of 6)
                </h2>
                <p className="text-[11px] text-[#929BB5]">
                  1 = Strongly Disagree · 3 = Neutral · 5 = Strongly Agree
                </p>
              </div>
              <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                <span className="text-[#B9F36A]">{answeredCount}/60 rated</span>
                <button
                  type="button"
                  onClick={() => {
                    resetPsychometric();
                    showToast("Psychometric responses cleared");
                  }}
                  className="rounded border border-white/10 px-2 py-1 text-[10.5px] text-[#929BB5] hover:text-[#F5F6FF]"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-3.5 space-y-2.5">
              {pageStatements.map((st) => {
                const currentVal = psychometricAnswers[String(st.id)];
                return (
                  <div
                    key={st.id}
                    className="rounded-xl border border-white/[0.07] bg-[#0B1024]/80 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] text-[#9B8CFF]">
                        Q{String(st.id).padStart(2, "0")} · {st.trait}
                      </div>
                      <p className="mt-0.5 text-xs text-[#F5F6FF] leading-snug">
                        {st.text}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setPsychometricAnswer(st.id, n)}
                          className={`h-8 w-8 rounded-lg border font-mono text-xs font-bold transition-colors ${
                            currentVal === n
                              ? "border-[#48C8FF] bg-[#48C8FF] text-[#080B18]"
                              : "border-white/[0.1] bg-[#141B38] text-[#C8D0E8] hover:border-[#9B8CFF]/50"
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Footer */}
            <div className="flex items-center justify-between border-t border-white/[0.07] px-4 py-2.5 shrink-0">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[#F5F6FF] hover:bg-white/5 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev 10
              </button>
              <div className="flex items-center gap-1">
                {[0, 1, 2, 3, 4, 5].map((pIdx) => (
                  <button
                    key={pIdx}
                    type="button"
                    onClick={() => setPage(pIdx)}
                    className={`h-7 w-7 rounded-md font-mono text-xs ${
                      page === pIdx
                        ? "bg-[#9B8CFF] text-[#080B18] font-bold"
                        : "bg-white/5 text-[#929BB5] hover:text-[#F5F6FF]"
                    }`}
                  >
                    {pIdx + 1}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={page === 5}
                onClick={() => setPage((p) => Math.min(5, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[#F5F6FF] hover:bg-white/5 disabled:opacity-40"
              >
                Next 10 <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </section>

          {/* Right 5 Cols: Consistency Index %, 6-Trait Bars & Contradictions Detector */}
          <section className="lg:col-span-5 min-h-[340px] lg:min-h-0 aurora-panel rounded-2xl p-4 flex flex-col gap-3 overflow-hidden">
            <div className="flex items-center justify-between shrink-0">
              <div>
                <h2 className="font-display text-sm font-semibold text-[#F5F6FF]">
                  Live Consistency Index
                </h2>
                <p className="text-[11px] text-[#929BB5]">
                  Cross-checks mirrored pairs (Q1–30 vs Q31–60)
                </p>
              </div>
              <div
                className={`font-mono text-3xl font-bold tabular-nums ${
                  (audit?.consistency_index ?? 100) >= 85
                    ? "text-[#B9F36A]"
                    : (audit?.consistency_index ?? 100) >= 70
                      ? "text-[#FBBF24]"
                      : "text-rose-400"
                }`}
              >
                {audit?.consistency_index ?? 100}%
              </div>
            </div>

            {/* 6-Trait Profile Bars */}
            <div className="space-y-2 shrink-0 border-y border-white/[0.07] py-3">
              {(audit?.traits ?? []).map((t) => (
                <div key={t.trait}>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-[#D2DAF0]">{t.trait}</span>
                    <span className="font-mono font-semibold text-[#48C8FF] tabular-nums">
                      {t.score}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#9B8CFF] to-[#48C8FF]"
                      style={{ width: `${t.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Contradictory Pairs Detector (Scrollable) */}
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              <div className="flex items-center justify-between mb-2 shrink-0">
                <span className="font-mono text-[10.5px] text-[#929BB5]">
                  CONTRADICTORY PAIRS DETECTOR
                </span>
                <span className="font-mono text-[10.5px] text-[#FBBF24]">
                  {audit?.contradictions.length ?? 0} flagged
                </span>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto thin-scroll space-y-2 pr-0.5">
                {!audit || audit.contradictions.length === 0 ? (
                  <div className="rounded-xl border border-[#B9F36A]/30 bg-[#B9F36A]/10 p-3 flex items-start gap-2 text-xs text-[#B9F36A]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      {audit?.summary ??
                        "Zero contradictions detected across your answered pairs. Try rating mirrored statements on Pages 4–6 to stress-test consistency."}
                    </span>
                  </div>
                ) : (
                  audit.contradictions.map((c) => (
                    <div
                      key={c.pair_label}
                      className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-3 space-y-1.5 text-[11px]"
                    >
                      <div className="flex items-center justify-between font-mono text-rose-300 font-semibold">
                        <span className="inline-flex items-center gap-1">
                          <AlertTriangle className="h-3.5 w-3.5" /> {c.pair_label}
                        </span>
                        <span>{c.severity}</span>
                      </div>
                      <div className="text-[#E2E8F8]">
                        <strong>Q{c.statement_a_id} ({c.score_a}/5):</strong>{" "}
                        {c.statement_a}
                      </div>
                      <div className="text-[#C8D0E8]">
                        <strong>Q{c.statement_b_id} ({c.score_b}/5):</strong>{" "}
                        {c.statement_b}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

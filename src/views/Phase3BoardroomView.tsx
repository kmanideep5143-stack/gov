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
} from "lucide-react";
import { PSYCHOMETRIC_STATEMENTS } from "../data/seedData";
import { evaluatePsychometric, sendPhase3Interview } from "../lib/api";
import { useGovPrep } from "../context/GovPrepContext";
import { LiveOrb, type OrbMood } from "../components/LiveOrb";
import { CornerBracketFrame } from "../components/CornerBracketFrame";
import type { PsychometricEvaluation } from "../types";

type Phase3Mode = "PANEL" | "PSYCHOMETRIC";

const STARTER_ANSWERS = [
  "My B.Tech analytical rigor helps appraise MSME cashflows objectively while serving AP rural inclusion.",
  "RBI's SDF absorbs surplus liquidity without collateral, anchoring the LAF corridor floor 25 bps below Repo.",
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
  const [replyInput, setReplyInput] = useState("");
  const [sending, setSending] = useState(false);
  const [orbMood, setOrbMood] = useState<OrbMood>("neutral");
  const [panelError, setPanelError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [interviewHistory.length]);

  async function handleSendInterview(overrideText?: string) {
    const text = (overrideText ?? replyInput).trim();
    if (!text || sending) return;
    setSending(true);
    setOrbMood("running");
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
      setOrbMood(res.banking_depth_score >= 70 ? "completed" : "alert");
      addXp(25);
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : "Boardroom AI panel unavailable.",
      );
      setOrbMood("alert");
    } finally {
      setSending(false);
    }
  }

  // --- 60-Q Psychometric Audit ---
  const [page, setPage] = useState(0);
  const [audit, setAudit] = useState<PsychometricEvaluation | null>(null);
  const pageStatements = useMemo(
    () => PSYCHOMETRIC_STATEMENTS.slice(page * 10, page * 10 + 10),
    [page],
  );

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
    <div className="h-full flex flex-col gap-3.5 min-h-0">
      {/* Clean 2-Pill Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="inline-flex items-center gap-1 rounded-full border border-[#25252B] bg-[#111114] p-1">
          {(
            [
              { id: "PANEL", label: "AI Boardroom", icon: MessageSquare },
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
                className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active ? "text-[#0A0A0C]" : "text-[#8C8C96] hover:text-[#F2F2F5]"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="phase3ModePill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#F2F2F5]"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>

        <span className="font-mono text-[10.5px] tracking-[0.1em] text-[#8C8C96] uppercase">
          SBI PO Phase-III · Interview + Consistency Audit
        </span>
      </div>

      {/* MODE 1: AI BOARDROOM WITH LIVE ORB */}
      {mode === "PANEL" && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left 4 Cols: WebGL LiveOrb + Live Meters */}
          <CornerBracketFrame
            className="lg:col-span-4 min-h-0 flex flex-col"
            innerClassName="p-5 flex-1 min-h-0 flex flex-col justify-between gap-4 overflow-y-auto thin-scroll"
          >
            <div className="flex flex-col items-center gap-3 pt-1">
              <LiveOrb
                mood={orbMood}
                size={136}
                label={
                  orbMood === "running"
                    ? "Panel Evaluating..."
                    : orbMood === "completed"
                      ? "Strong Response"
                      : orbMood === "alert"
                        ? "Refine Depth"
                        : "SBI PO Board Panel"
                }
              />
              <button
                type="button"
                onClick={() => {
                  resetInterview();
                  setOrbMood("neutral");
                  showToast("Boardroom session reset");
                }}
                className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#8C8C96] hover:text-[#F2F2F5]"
              >
                <RotateCcw className="h-3 w-3" /> Reset Session
              </button>
            </div>

            {/* Live Score Meters */}
            <div className="space-y-3 border-t border-[#25252B] pt-4">
              {[
                { label: "Communication", val: interviewScores.communication, bar: "bg-[#38BDF8]", txt: "text-[#38BDF8]" },
                { label: "Banking Depth", val: interviewScores.bankingDepth, bar: "bg-[#F2F2F5]", txt: "text-[#F2F2F5]" },
                { label: "Composure", val: interviewScores.composure, bar: "bg-[#10B981]", txt: "text-[#10B981]" },
              ].map((m) => (
                <div key={m.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#CACAD2]">{m.label}</span>
                    <span className={`font-mono font-semibold tabular-nums ${m.txt}`}>
                      {m.val}/100
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#1D1D22] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${m.bar}`}
                      style={{ width: `${m.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Reply Chips */}
            <div className="space-y-1.5 border-t border-[#25252B] pt-3">
              <div className="font-mono text-[10px] tracking-wider text-[#8C8C96] uppercase">
                Sample Candidate Prompts
              </div>
              {STARTER_ANSWERS.map((ans) => (
                <button
                  key={ans}
                  type="button"
                  disabled={sending}
                  onClick={() => void handleSendInterview(ans)}
                  className="w-full border border-[#25252B] bg-[#17171B] p-2 text-left text-[11px] text-[#CACAD2] hover:border-[#35353E] hover:text-[#F2F2F5] transition-colors"
                >
                  “{ans}”
                </button>
              ))}
            </div>
          </CornerBracketFrame>

          {/* Right 8 Cols: Full-Height Clean Interview Chat */}
          <section className="lg:col-span-8 min-h-[380px] lg:min-h-0 border border-[#25252B] bg-[#111114] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#25252B] px-5 py-3 shrink-0">
              <div>
                <h1 className="font-display text-sm font-semibold text-[#F2F2F5]">
                  SBI PO Phase-III Interview Transcript
                </h1>
                <p className="text-[11px] text-[#8C8C96]">
                  Andhra Pradesh · B.Tech ’27 Generalist Track
                </p>
              </div>
              <span className="font-mono text-[10.5px] text-[#8C8C96] tabular-nums">
                {interviewHistory.length} turns
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-5 space-y-3.5">
              {interviewHistory.map((turn) => (
                <div
                  key={turn.id}
                  className={`flex flex-col ${
                    turn.role === "candidate" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] border p-3.5 text-xs leading-relaxed ${
                      turn.role === "candidate"
                        ? "border-[#35353E] bg-[#1D1D22] text-[#F2F2F5]"
                        : "border-[#25252B] bg-[#17171B] text-[#CACAD2]"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-3 font-mono text-[10px]">
                      <span
                        className={
                          turn.role === "candidate"
                            ? "text-[#F2F2F5]"
                            : "text-[#38BDF8]"
                        }
                      >
                        {turn.role === "candidate"
                          ? "Candidate"
                          : turn.panelist ?? "Chairperson"}
                      </span>
                      <span className="text-[#8C8C96]">{turn.timestamp}</span>
                    </div>
                    <p>{turn.text}</p>
                    {turn.tip && (
                      <div className="mt-2 border-t border-[#25252B] pt-2 text-[11px] text-[#10B981]">
                        Coaching note: {turn.tip}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex items-center gap-2 text-xs text-[#38BDF8]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Panel is preparing follow-up...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {panelError && (
              <div className="mx-5 mb-2 border border-[#F43F5E]/40 bg-[#F43F5E]/10 px-3 py-1.5 text-xs text-[#F43F5E]">
                {panelError}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSendInterview();
              }}
              className="flex items-center gap-2 border-t border-[#25252B] p-3.5 shrink-0"
            >
              <input
                value={replyInput}
                onChange={(e) => setReplyInput(e.target.value)}
                placeholder="Type your response to the SBI Board..."
                className="flex-1 border border-[#25252B] bg-[#0A0A0C] px-3.5 py-2.5 text-xs text-[#F2F2F5] placeholder-[#8C8C96] focus:border-[#4B4B56] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !replyInput.trim()}
                className="inline-flex items-center gap-1.5 bg-[#F2F2F5] px-4 py-2.5 text-xs font-semibold text-[#0A0A0C] hover:opacity-90 disabled:opacity-40 whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5" /> Respond
              </button>
            </form>
          </section>
        </div>
      )}

      {/* MODE 2: 60-Q PSYCHOMETRIC CONSISTENCY AUDIT */}
      {mode === "PSYCHOMETRIC" && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
          <section className="lg:col-span-7 min-h-[380px] lg:min-h-0 border border-[#25252B] bg-[#111114] flex flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#25252B] px-5 py-3 shrink-0">
              <div>
                <h2 className="font-display text-sm font-semibold text-[#F2F2F5]">
                  60-Statement Inventory · Page {page + 1}/6
                </h2>
                <p className="text-[11px] text-[#8C8C96]">
                  1 = Strongly Disagree · 3 = Neutral · 5 = Strongly Agree
                </p>
              </div>
              <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                <span className="text-[#10B981]">{answeredCount}/60 rated</span>
                <button
                  type="button"
                  onClick={() => {
                    resetPsychometric();
                    showToast("Psychometric inventory cleared");
                  }}
                  className="text-[10.5px] text-[#8C8C96] hover:text-[#F2F2F5]"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-4 space-y-2.5">
              {pageStatements.map((st) => {
                const currentVal = psychometricAnswers[String(st.id)];
                return (
                  <div
                    key={st.id}
                    className="border border-[#25252B] bg-[#17171B] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] text-[#8C8C96]">
                        Q{String(st.id).padStart(2, "0")} · {st.trait}
                      </div>
                      <p className="mt-0.5 text-xs text-[#F2F2F5] leading-snug">
                        {st.text}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setPsychometricAnswer(st.id, n)}
                          className={`h-8 w-8 border font-mono text-xs font-semibold transition-colors ${
                            currentVal === n
                              ? "border-[#F2F2F5] bg-[#F2F2F5] text-[#0A0A0C]"
                              : "border-[#25252B] bg-[#111114] text-[#CACAD2] hover:border-[#4B4B56]"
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

            <div className="flex items-center justify-between border-t border-[#25252B] px-5 py-2.5 shrink-0">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="inline-flex items-center gap-1 border border-[#25252B] px-3 py-1.5 text-xs text-[#F2F2F5] hover:border-[#4B4B56] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <div className="flex items-center gap-1">
                {[0, 1, 2, 3, 4, 5].map((pIdx) => (
                  <button
                    key={pIdx}
                    type="button"
                    onClick={() => setPage(pIdx)}
                    className={`h-7 w-7 font-mono text-xs ${
                      page === pIdx
                        ? "bg-[#F2F2F5] text-[#0A0A0C] font-bold"
                        : "border border-[#25252B] text-[#8C8C96] hover:text-[#F2F2F5]"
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
                className="inline-flex items-center gap-1 border border-[#25252B] px-3 py-1.5 text-xs text-[#F2F2F5] hover:border-[#4B4B56] disabled:opacity-40"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </section>

          <CornerBracketFrame
            className="lg:col-span-5 min-h-[340px] lg:min-h-0 flex flex-col overflow-hidden"
            innerClassName="p-5 flex-1 min-h-0 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between shrink-0">
              <div>
                <h2 className="font-display text-sm font-semibold text-[#F2F2F5]">
                  Consistency Index
                </h2>
                <p className="text-[11px] text-[#8C8C96]">
                  Mirrored pair audit (Q1–30 vs Q31–60)
                </p>
              </div>
              <div
                className={`font-mono text-3xl font-bold tabular-nums ${
                  (audit?.consistency_index ?? 100) >= 85
                    ? "text-[#10B981]"
                    : (audit?.consistency_index ?? 100) >= 70
                      ? "text-[#F59E0B]"
                      : "text-[#F43F5E]"
                }`}
              >
                {audit?.consistency_index ?? 100}%
              </div>
            </div>

            <div className="space-y-2.5 shrink-0 border-y border-[#25252B] py-4">
              {(audit?.traits ?? []).map((t) => (
                <div key={t.trait}>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-[#CACAD2]">{t.trait}</span>
                    <span className="font-mono font-semibold text-[#F2F2F5] tabular-nums">
                      {t.score}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#1D1D22] overflow-hidden">
                    <div
                      className="h-full bg-[#F2F2F5] transition-all duration-300"
                      style={{ width: `${t.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              <div className="flex items-center justify-between mb-2 shrink-0 font-mono text-[10.5px]">
                <span className="text-[#8C8C96] uppercase">Contradictory Pairs</span>
                <span className="text-[#F59E0B]">
                  {audit?.contradictions.length ?? 0} flagged
                </span>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto thin-scroll space-y-2">
                {!audit || audit.contradictions.length === 0 ? (
                  <div className="border border-[#10B981]/35 bg-[#10B981]/10 p-3 flex items-start gap-2 text-xs text-[#10B981]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{audit?.summary ?? "Zero contradictions flagged."}</span>
                  </div>
                ) : (
                  audit.contradictions.map((c) => (
                    <div
                      key={c.pair_label}
                      className="border border-[#F43F5E]/35 bg-[#F43F5E]/10 p-3 space-y-1 text-[11px]"
                    >
                      <div className="flex items-center justify-between font-mono text-[#F43F5E] font-semibold">
                        <span className="inline-flex items-center gap-1">
                          <AlertTriangle className="h-3.5 w-3.5" /> {c.pair_label}
                        </span>
                        <span>{c.severity}</span>
                      </div>
                      <div className="text-[#F2F2F5]">
                        Q{c.statement_a_id} ({c.score_a}/5): {c.statement_a}
                      </div>
                      <div className="text-[#CACAD2]">
                        Q{c.statement_b_id} ({c.score_b}/5): {c.statement_b}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </CornerBracketFrame>
        </div>
      )}
    </div>
  );
}

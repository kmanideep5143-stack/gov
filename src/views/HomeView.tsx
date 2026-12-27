import React, { useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, Loader2, Send } from "lucide-react";
import { useGovPrep } from "../context/GovPrepContext";
import { askCompanion } from "../lib/api";
import { CornerBracketFrame } from "../components/CornerBracketFrame";
import { LiveOrb, type OrbMood } from "../components/LiveOrb";
import { MarkdownMath } from "../components/MarkdownMath";

const PROMPT_CHIPS = [
  "SBI PO DI ratio shortcut",
  "RBI SDF vs Repo corridor",
  "APPSC Group-I + CGL plan",
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function getDaysToJune2027(): number {
  const target = new Date("2027-06-15T00:00:00Z").getTime();
  return Math.max(0, Math.ceil((target - Date.now()) / (1000 * 60 * 60 * 24)));
}

export function HomeView() {
  const { streak, topics, navigate, launchAdaptiveMock, launchingMock } = useGovPrep();

  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [answerSource, setAnswerSource] = useState<string | null>(null);
  const [mood, setMood] = useState<OrbMood>("neutral");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const daysLeft = useMemo(() => getDaysToJune2027(), []);
  const readinessPct = useMemo(
    () =>
      topics.length
        ? Math.round(topics.reduce((s, t) => s + t.mastery_pct, 0) / topics.length)
        : 0,
    [topics],
  );
  const dueReviews = useMemo(
    () => topics.reduce((s, t) => s + t.due_reviews, 0),
    [topics],
  );

  async function handleAsk(promptOverride?: string) {
    const q = (promptOverride ?? question).trim();
    if (!q || loading) return;
    setLoading(true);
    setError(null);
    setMood("running");
    if (!promptOverride) setQuestion("");
    try {
      const res = await askCompanion(q);
      setAnswer(res.answer);
      setAnswerSource(res.source);
      setMood("completed");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Mentor temporarily unavailable.",
      );
      setMood("alert");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="h-full flex flex-col justify-between gap-6 lg:gap-8 pt-2 lg:pt-6 min-h-0">
      {/* MAIN SERENE SPLIT: Left Editorial Hero | Right Interactive WebGL LiveOrb AI Mentor */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* LEFT (7 COLS): Calm Editorial Arrival */}
        <section className="lg:col-span-7 flex flex-col items-start justify-center space-y-6">
          <div className="font-mono text-[11px] tracking-[0.16em] text-[#8C8C96] flex flex-wrap items-center gap-2.5">
            <span className="text-[#F59E0B]">AP + CENTRAL · JUN 2027</span>
            <span className="text-[#35353E]">/</span>
            <span>{getGreeting()}</span>
          </div>

          <div className="space-y-4 max-w-2xl">
            <h1 className="font-display text-4xl sm:text-5xl xl:text-[56px] font-bold tracking-[-0.03em] leading-[1.06] text-[#F2F2F5]">
              Steady focus for generalist officer exams.
            </h1>

            <div className="flex items-baseline gap-3 pt-1">
              <span className="font-mono text-3xl sm:text-4xl font-semibold text-[#F2F2F5] tabular-nums">
                {daysLeft}
              </span>
              <span className="font-mono text-xs tracking-[0.1em] text-[#8C8C96] uppercase">
                Days to B.Tech Graduation · 15 Jun 2027
              </span>
            </div>
          </div>

          {/* 2 Clean High-Contrast Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate("/train")}
              className="inline-flex items-center gap-2 bg-[#F2F2F5] px-5 py-3 text-xs font-semibold text-[#0A0A0C] transition-transform hover:opacity-90 active:scale-[0.98] whitespace-nowrap"
            >
              Start 15-Min Warmup
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={launchingMock !== null}
              onClick={() => void launchAdaptiveMock("SBI_PO_PRE")}
              className="inline-flex items-center gap-2 border border-[#35353E] bg-[#111114] px-5 py-3 text-xs font-medium text-[#F2F2F5] transition-colors hover:border-[#F2F2F5] hover:bg-[#17171B] disabled:opacity-50 whitespace-nowrap"
            >
              {launchingMock === "SBI_PO_PRE" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ArrowUpRight className="h-3.5 w-3.5 text-[#8C8C96]" />
              )}
              Launch CBT Mock
            </button>
          </div>
        </section>

        {/* RIGHT (5 COLS): Interactive WebGL LiveOrb AI Companion + Minimal Ask Box */}
        <section className="lg:col-span-5 flex flex-col items-center justify-center gap-5 w-full max-w-md mx-auto">
          <LiveOrb
            mood={mood}
            size={188}
            label={
              mood === "running"
                ? "Thinking..."
                : mood === "completed"
                  ? "Ready · Answer Prepared"
                  : mood === "alert"
                    ? "Check Request"
                    : "AI Mentor · Online"
            }
          />

          <div className="w-full space-y-2.5">
            {/* Minimal Ask AI Mentor Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAsk();
              }}
              className="flex items-center gap-2 border border-[#25252B] bg-[#111114] px-3 py-2 transition-colors focus-within:border-[#4B4B56]"
            >
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask AI Mentor anything..."
                className="flex-1 min-w-0 bg-transparent text-xs text-[#F2F2F5] placeholder-[#8C8C96] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !question.trim()}
                className="flex h-7 w-7 shrink-0 items-center justify-center bg-[#F2F2F5] text-[#0A0A0C] transition-opacity hover:opacity-90 disabled:opacity-35"
                aria-label="Ask AI Mentor"
              >
                {loading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
              </button>
            </form>

            {/* 3 Quiet Prompt Chips */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {PROMPT_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={loading}
                  onClick={() => void handleAsk(chip)}
                  className="border border-[#25252B] bg-[#111114]/80 px-2.5 py-1 text-[10.5px] text-[#8C8C96] transition-colors hover:border-[#35353E] hover:text-[#F2F2F5]"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Clean Answer Readout (only shown after user asks or on error) */}
            {(answer || error) && (
              <CornerBracketFrame
                bracketSize="sm"
                innerClassName="p-3 max-h-[145px] overflow-y-auto thin-scroll"
              >
                {error ? (
                  <p className="text-xs text-[#F43F5E]">{error}</p>
                ) : (
                  <>
                    {answerSource && (
                      <div className="mb-1.5 font-mono text-[10px] text-[#10B981]">
                        {answerSource}
                      </div>
                    )}
                    <MarkdownMath content={answer ?? ""} compact />
                  </>
                )}
              </CornerBracketFrame>
            )}
          </div>
        </section>
      </div>

      {/* BOTTOM STRIP: Exactly 3 Quiet Corner-Bracket KPI Blocks */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 shrink-0">
        <CornerBracketFrame
          onClick={() => navigate("/mocks")}
          innerClassName="px-5 py-4 flex items-end justify-between"
        >
          <div>
            <div className="font-mono text-[10.5px] tracking-[0.1em] text-[#8C8C96] uppercase">
              Readiness
            </div>
            <div className="mt-1 font-mono text-2xl font-semibold text-[#F2F2F5] tabular-nums">
              {readinessPct}%
            </div>
          </div>
          <span className="font-mono text-[11px] text-[#10B981]">
            AP + Central
          </span>
        </CornerBracketFrame>

        <CornerBracketFrame
          onClick={() => navigate("/train")}
          innerClassName="px-5 py-4 flex items-end justify-between"
        >
          <div>
            <div className="font-mono text-[10.5px] tracking-[0.1em] text-[#8C8C96] uppercase">
              Daily Streak
            </div>
            <div className="mt-1 font-mono text-2xl font-semibold text-[#F2F2F5] tabular-nums">
              {streak}d
            </div>
          </div>
          <span className="font-mono text-[11px] text-[#8C8C96]">
            Active cadence
          </span>
        </CornerBracketFrame>

        <CornerBracketFrame
          onClick={() => navigate("/vault")}
          innerClassName="px-5 py-4 flex items-end justify-between"
        >
          <div>
            <div className="font-mono text-[10.5px] tracking-[0.1em] text-[#8C8C96] uppercase">
              Due Reviews
            </div>
            <div className="mt-1 font-mono text-2xl font-semibold text-[#F2F2F5] tabular-nums">
              {dueReviews}
            </div>
          </div>
          <span className="font-mono text-[11px] text-[#F59E0B]">
            Open Vault →
          </span>
        </CornerBracketFrame>
      </section>
    </div>
  );
}

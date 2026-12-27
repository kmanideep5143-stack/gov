import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Crosshair,
  Loader2,
  Play,
  Send,
  Sparkles,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useGovPrep } from "../context/GovPrepContext";
import { askCompanion } from "../lib/api";
import { MarkdownMath } from "../components/MarkdownMath";
import type { DiagnosisType } from "../types";

const QUICK_PROMPTS = [
  "SBI PO DI ratio shortcut",
  "RBI SDF vs Repo corridor",
  "APPSC Group-I + CGL plan",
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

function getDaysToGraduation(): number {
  const target = new Date("2027-06-15T00:00:00Z").getTime();
  const now = Date.now();
  return Math.max(0, Math.ceil((target - now) / (1000 * 60 * 60 * 24)));
}

function diagnosisLabel(d: DiagnosisType): {
  text: string;
  cls: string;
} {
  switch (d) {
    case "CRITICAL_WEAK":
      return {
        text: "CRITICAL_WEAK",
        cls: "text-rose-300 bg-rose-500/15 border-rose-400/30",
      };
    case "SPEED_BOTTLENECK":
      return {
        text: "SPEED_BOTTLENECK",
        cls: "text-[#48C8FF] bg-[#48C8FF]/12 border-[#48C8FF]/30",
      };
    case "CARELESS_TRAP":
      return {
        text: "CARELESS_TRAP",
        cls: "text-[#FBBF24] bg-[#FBBF24]/12 border-[#FBBF24]/30",
      };
    default:
      return {
        text: "OPTIMAL",
        cls: "text-[#B9F36A] bg-[#B9F36A]/12 border-[#B9F36A]/30",
      };
  }
}

export function CommandCenterView() {
  const {
    streak,
    topics,
    questions,
    jobs,
    navigate,
    setSelectedTopicId,
    launchAdaptiveMock,
    launchingMock,
  } = useGovPrep();

  const [mentorInput, setMentorInput] = useState("");
  const [mentorAnswer, setMentorAnswer] = useState<string>(
    "Ask anything on **SBI PO DI**, **SSC CGL Tier-II**, **RBI Monetary Policy**, or **APPSC Group-I/II**.",
  );
  const [mentorSource, setMentorSource] = useState<string>("Gemini Exam Mentor");
  const [mentorLoading, setMentorLoading] = useState(false);
  const [mentorError, setMentorError] = useState<string | null>(null);

  const daysLeft = useMemo(() => getDaysToGraduation(), []);
  const dueReviews = useMemo(
    () => topics.reduce((sum, t) => sum + t.due_reviews, 0),
    [topics],
  );
  const vaultedCount = useMemo(
    () => topics.filter((t) => t.ai_vaulted).length,
    [topics],
  );

  // Track Readiness Averages
  const readiness = useMemo(() => {
    const avg = (arr: typeof topics) =>
      arr.length
        ? Math.round(arr.reduce((s, t) => s + t.mastery_pct, 0) / arr.length)
        : 0;
    const common = avg(topics.filter((t) => t.track === "COMMON"));
    const sbi = avg(topics.filter((t) => t.track === "SBI_PO"));
    const ssc = avg(topics.filter((t) => t.track === "SSC_CGL"));
    const overall = avg(topics);
    return { common, sbi, ssc, overall };
  }, [topics]);

  // Subject Grouped Bar Data
  const subjectData = useMemo(() => {
    const map = new Map<
      string,
      { label: string; mSum: number; aSum: number; count: number }
    >();
    const shortName = (s: string) => {
      if (s.startsWith("Quant")) return "Quant";
      if (s.startsWith("Reason")) return "Reasoning";
      if (s.startsWith("English")) return "English";
      return "Banking & GS";
    };
    topics.forEach((t) => {
      const key = shortName(t.subject);
      const curr = map.get(key) ?? { label: key, mSum: 0, aSum: 0, count: 0 };
      curr.mSum += t.mastery_pct;
      curr.aSum += t.accuracy_pct;
      curr.count += 1;
      map.set(key, curr);
    });
    return Array.from(map.values()).map((r) => ({
      subject: r.label,
      Mastery: Math.round(r.mSum / r.count),
      Accuracy: Math.round(r.aSum / r.count),
    }));
  }, [topics]);

  const weakTopics = useMemo(() => {
    const rank: Record<DiagnosisType, number> = {
      CRITICAL_WEAK: 0,
      SPEED_BOTTLENECK: 1,
      CARELESS_TRAP: 2,
      OPTIMAL: 3,
    };
    return [...topics].sort(
      (a, b) => rank[a.diagnosis] - rank[b.diagnosis] || a.mastery_pct - b.mastery_pct,
    );
  }, [topics]);

  const upcomingJobs = useMemo(
    () =>
      [...jobs]
        .filter((j) => j.is_eligible_2027_grad)
        .sort((a, b) => a.days_left - b.days_left)
        .slice(0, 3),
    [jobs],
  );

  async function handleAskMentor(promptOverride?: string) {
    const q = (promptOverride ?? mentorInput).trim();
    if (!q || mentorLoading) return;
    setMentorLoading(true);
    setMentorError(null);
    if (!promptOverride) setMentorInput("");
    try {
      const res = await askCompanion(q);
      setMentorAnswer(res.answer);
      setMentorSource(res.source);
    } catch (err) {
      setMentorError(
        err instanceof Error ? err.message : "Unable to reach Gemini Mentor.",
      );
    } finally {
      setMentorLoading(false);
    }
  }

  const ringRadius = 48;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (readiness.overall / 100) * ringCircumference;

  return (
    <div className="h-full flex flex-col gap-3 min-h-0">
      {/* TOP ROW (12 COLS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 shrink-0">
        {/* Left 8 Cols: Editorial Hero + Aurora Orbital Countdown Sphere */}
        <section className="lg:col-span-8 aurora-panel rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 relative overflow-hidden">
          <div className="flex flex-col justify-between gap-3 flex-1 min-w-0 z-10">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#929BB5]">
                <span className="text-[#FBBF24] font-semibold">AP + CENTRAL TRACK</span>
                <span className="text-white/25">·</span>
                <span>{getGreeting()}, B.Tech ’27 Officer Aspirant</span>
              </div>
              <h1 className="mt-1 font-display text-xl xl:text-2xl font-bold tracking-tight text-[#F5F6FF] leading-snug">
                SBI PO, SSC CGL, RBI & APPSC Command Cockpit
              </h1>
              <p className="mt-1 text-xs text-[#929BB5] max-w-2xl">
                <strong className="text-[#F5F6FF] font-medium">Today’s Mission:</strong>{" "}
                Close 2 critical gaps (Mixtures & Floor Puzzles), run a 15s triage drill, and log 1 SBI PO adaptive mock.
              </p>
            </div>

            {/* Action CTAs */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate("/syllabus")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#9B8CFF] px-3.5 py-2 text-xs font-semibold text-[#080B18] shadow-md shadow-[#9B8CFF]/25 transition-transform hover:brightness-110 active:scale-[0.98] whitespace-nowrap"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Start Studying
              </button>
              <button
                type="button"
                onClick={() => navigate("/practice/triage")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#48C8FF]/35 bg-[#48C8FF]/10 px-3 py-2 text-xs font-medium text-[#48C8FF] transition-colors hover:bg-[#48C8FF]/20 whitespace-nowrap"
              >
                <Crosshair className="h-3.5 w-3.5" />
                Skip-in-15s
              </button>
              <button
                type="button"
                disabled={launchingMock !== null}
                onClick={() => void launchAdaptiveMock("SBI_PO_PRE")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] px-3 py-2 text-xs font-medium text-[#F5F6FF] transition-colors hover:border-[#B9F36A]/45 hover:text-[#B9F36A] whitespace-nowrap disabled:opacity-60"
              >
                {launchingMock === "SBI_PO_PRE" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                Adaptive SBI PO Mock
              </button>
            </div>

            {/* 4 Compact KPI Mini-Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-0.5">
              <div className="rounded-xl border border-white/[0.06] bg-[#0B1024]/75 px-3 py-2">
                <div className="text-[10.5px] text-[#929BB5]">Active Streak</div>
                <div className="font-mono text-sm font-bold text-[#B9F36A] tabular-nums">
                  {streak} Days
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-[#0B1024]/75 px-3 py-2">
                <div className="text-[10.5px] text-[#929BB5]">Due Reviews</div>
                <div className="font-mono text-sm font-bold text-[#FBBF24] tabular-nums">
                  {dueReviews} Topics
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-[#0B1024]/75 px-3 py-2">
                <div className="text-[10.5px] text-[#929BB5]">Question Bank</div>
                <div className="font-mono text-sm font-bold text-[#48C8FF] tabular-nums">
                  {questions.length} Active
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-[#0B1024]/75 px-3 py-2">
                <div className="text-[10.5px] text-[#929BB5]">AI Vault</div>
                <div className="font-mono text-sm font-bold text-[#9B8CFF] tabular-nums">
                  {vaultedCount}/{topics.length} Ready
                </div>
              </div>
            </div>
          </div>

          {/* 3D-Inspired Aurora Orbital Countdown Sphere */}
          <div className="relative flex h-[168px] w-[168px] shrink-0 items-center justify-center self-center">
            <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_32%_28%,rgba(155,140,255,0.34),rgba(72,200,255,0.16)_46%,rgba(8,11,24,0.92)_75%)] border border-white/[0.12] shadow-[inset_-14px_-18px_30px_rgba(8,11,24,0.85),inset_10px_10px_22px_rgba(155,140,255,0.22),0_0_40px_rgba(72,200,255,0.12)]" />
            <svg
              viewBox="0 0 180 180"
              className="absolute inset-0 h-full w-full animate-orbit-slow pointer-events-none"
            >
              <defs>
                <linearGradient id="orbGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#9B8CFF" stopOpacity="0.95" />
                  <stop offset="50%" stopColor="#48C8FF" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#B9F36A" stopOpacity="0.1" />
                </linearGradient>
              </defs>
              <ellipse
                cx="90"
                cy="90"
                rx="78"
                ry="30"
                fill="none"
                stroke="url(#orbGrad1)"
                strokeWidth="1.5"
                transform="rotate(-24 90 90)"
              />
              <circle cx="158" cy="60" r="3.5" fill="#48C8FF" />
            </svg>
            <svg
              viewBox="0 0 180 180"
              className="absolute inset-0 h-full w-full animate-orbit-reverse pointer-events-none"
            >
              <ellipse
                cx="90"
                cy="90"
                rx="74"
                ry="26"
                fill="none"
                stroke="rgba(185,243,106,0.45)"
                strokeWidth="1.1"
                strokeDasharray="4 6"
                transform="rotate(34 90 90)"
              />
              <circle cx="28" cy="118" r="2.8" fill="#B9F36A" />
            </svg>

            <div className="relative z-10 text-center">
              <div className="font-mono text-[9.5px] tracking-widest text-[#48C8FF]">
                T-MINUS
              </div>
              <div className="font-mono text-3xl font-bold leading-none text-[#F5F6FF] tabular-nums my-0.5">
                {daysLeft}
              </div>
              <div className="font-mono text-[10px] text-[#929BB5]">DAYS</div>
              <div className="mt-1 font-mono text-[9.5px] text-[#B9F36A]">
                15 JUN 2027
              </div>
            </div>
          </div>
        </section>

        {/* Right 4 Cols: Circular Readiness Ring + Track Progress Bars */}
        <section className="lg:col-span-4 aurora-panel rounded-2xl p-4 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#F5F6FF]">
                Officer Readiness Index
              </h2>
              <p className="text-[11px] text-[#929BB5]">
                Weighted across syllabus & accuracy
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/progress")}
              className="text-[11px] font-medium text-[#9B8CFF] hover:text-[#F5F6FF] inline-flex items-center gap-1 whitespace-nowrap"
            >
              Heatmap <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="flex items-center gap-4">
            {/* Gradient SVG Circular Readiness Ring */}
            <div className="relative h-[112px] w-[112px] shrink-0">
              <svg viewBox="0 0 116 116" className="h-full w-full -rotate-90">
                <defs>
                  <linearGradient id="readinessRing" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#9B8CFF" />
                    <stop offset="55%" stopColor="#48C8FF" />
                    <stop offset="100%" stopColor="#B9F36A" />
                  </linearGradient>
                </defs>
                <circle
                  cx="58"
                  cy="58"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="9"
                />
                <circle
                  cx="58"
                  cy="58"
                  r={ringRadius}
                  fill="none"
                  stroke="url(#readinessRing)"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-2xl font-bold text-[#F5F6FF] tabular-nums">
                  {readiness.overall}%
                </span>
                <span className="font-mono text-[9.5px] text-[#929BB5]">COMPOSITE</span>
              </div>
            </div>

            {/* 3 Track Bars */}
            <div className="flex-1 flex flex-col gap-2.5 min-w-0">
              {[
                { label: "Common Core", val: readiness.common, color: "bg-[#9B8CFF]", text: "text-[#9B8CFF]" },
                { label: "SBI PO Track", val: readiness.sbi, color: "bg-[#48C8FF]", text: "text-[#48C8FF]" },
                { label: "SSC CGL Track", val: readiness.ssc, color: "bg-[#B9F36A]", text: "text-[#B9F36A]" },
              ].map((bar) => (
                <div key={bar.label}>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-[#C8D0E8] truncate">{bar.label}</span>
                    <span className={`font-mono font-semibold tabular-nums ${bar.text}`}>
                      {bar.val}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${bar.color} transition-all duration-500`}
                      style={{ width: `${bar.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* BOTTOM ROW (12 COLS — FILLS REMAINING HEIGHT WITH ZERO OUTER SCROLL) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left 5 Cols: Recharts Grouped Bar Chart (Mastery vs Accuracy) */}
        <section className="lg:col-span-5 min-h-[240px] lg:min-h-0 aurora-panel rounded-2xl p-4 flex flex-col">
          <div className="flex items-center justify-between mb-2 shrink-0">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#F5F6FF]">
                Mastery vs. Accuracy Matrix
              </h2>
              <p className="text-[11px] text-[#929BB5]">
                Subject-wise performance across active bank
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono text-[10.5px]">
              <span className="inline-flex items-center gap-1.5 text-[#9B8CFF]">
                <span className="h-2 w-2 rounded-xs bg-[#9B8CFF]" /> Mastery
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#48C8FF]">
                <span className="h-2 w-2 rounded-xs bg-[#48C8FF]" /> Accuracy
              </span>
            </div>
          </div>
          <div className="flex-1 min-h-0 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={subjectData}
                margin={{ top: 8, right: 8, left: -22, bottom: 0 }}
                barGap={6}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.06)"
                  vertical={false}
                />
                <XAxis
                  dataKey="subject"
                  tick={{ fill: "#929BB5", fontSize: 11 }}
                  axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: "#929BB5", fontSize: 10.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "rgba(155,140,255,0.08)" }}
                  contentStyle={{
                    backgroundColor: "#10162E",
                    borderColor: "rgba(255,255,255,0.12)",
                    borderRadius: "10px",
                    fontSize: "12px",
                    color: "#F5F6FF",
                  }}
                />
                <Bar dataKey="Mastery" fill="#9B8CFF" radius={[5, 5, 0, 0]} maxBarSize={26} />
                <Bar dataKey="Accuracy" fill="#48C8FF" radius={[5, 5, 0, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Middle 4 Cols: Internally-Scrolling Priority Weak Topics */}
        <section className="lg:col-span-4 min-h-[240px] lg:min-h-0 aurora-panel rounded-2xl p-4 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between mb-2.5 shrink-0">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#F5F6FF]">
                Priority Weak Topics
              </h2>
              <p className="text-[11px] text-[#929BB5]">
                Click any chapter to open KaTeX vault & patch drills
              </p>
            </div>
            <span className="font-mono text-[10.5px] text-[#929BB5] tabular-nums">
              {weakTopics.filter((t) => t.diagnosis !== "OPTIMAL").length} flagged
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto thin-scroll pr-1 flex flex-col gap-2">
            {weakTopics.map((topic) => {
              const diag = diagnosisLabel(topic.diagnosis);
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => {
                    setSelectedTopicId(topic.id);
                    navigate("/syllabus");
                  }}
                  className="w-full rounded-xl border border-white/[0.065] bg-[#0C1126]/75 p-2.5 text-left transition-all hover:border-[#9B8CFF]/40 hover:bg-[#131A38]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#F5F6FF] truncate">
                      {topic.title}
                    </span>
                    <span
                      className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-medium ${diag.cls}`}
                    >
                      {diag.text}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between font-mono text-[10.5px] text-[#929BB5] tabular-nums">
                    <span>
                      {topic.subject.split(" ")[0]} · Mastery{" "}
                      <strong className="text-[#F5F6FF]">{topic.mastery_pct}%</strong>
                    </span>
                    <span>
                      Pace{" "}
                      <strong
                        className={
                          topic.avg_solve_sec > topic.target_solve_sec
                            ? "text-rose-300"
                            : "text-[#B9F36A]"
                        }
                      >
                        {topic.avg_solve_sec}s
                      </strong>
                      /{topic.target_solve_sec}s
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right 3 Cols: Upcoming AP + Central Deadlines + Inline Gemini AI Mentor */}
        <section className="lg:col-span-3 min-h-[260px] lg:min-h-0 flex flex-col gap-3 overflow-hidden">
          {/* Compact Deadlines Feed */}
          <div className="aurora-panel rounded-2xl p-3 shrink-0">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-display text-xs font-semibold text-[#F5F6FF]">
                AP + Central Deadlines
              </h2>
              <button
                type="button"
                onClick={() => navigate("/jobs")}
                className="font-mono text-[10px] text-[#FBBF24] hover:underline"
              >
                All Radar →
              </button>
            </div>
            <div className="flex flex-col gap-1.5">
              {upcomingJobs.map((job) => (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => navigate("/jobs")}
                  className="flex items-center justify-between gap-2 rounded-lg bg-[#0B1024]/70 px-2.5 py-1.5 text-left border border-white/[0.05] hover:border-[#FBBF24]/35 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-[#F5F6FF] truncate">
                      {job.title.split("(")[0].trim()}
                    </div>
                    <div className="font-mono text-[9.5px] text-[#929BB5]">
                      <span
                        className={
                          job.jurisdiction === "AP_STATE"
                            ? "text-[#FBBF24]"
                            : "text-[#9B8CFF]"
                        }
                      >
                        {job.jurisdiction === "AP_STATE" ? "AP" : "CENTRAL"}
                      </span>{" "}
                      · Due {job.deadline}
                    </div>
                  </div>
                  <span className="font-mono text-[10px] text-[#B9F36A] tabular-nums shrink-0">
                    {job.days_left}d
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Inline Gemini AI Mentor Quick-Ask */}
          <div className="aurora-panel rounded-2xl p-3 flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between mb-1.5 shrink-0">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#48C8FF]" />
                <h2 className="font-display text-xs font-semibold text-[#F5F6FF]">
                  Gemini AI Mentor
                </h2>
              </div>
              <span className="font-mono text-[9.5px] text-[#929BB5] truncate max-w-[110px]">
                {mentorSource}
              </span>
            </div>

            {/* 3 Clickable Prompt Chips */}
            <div className="flex flex-wrap gap-1 mb-2 shrink-0">
              {QUICK_PROMPTS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void handleAskMentor(chip)}
                  className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[10px] text-[#C6CFE8] hover:border-[#48C8FF]/45 hover:text-[#48C8FF] transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Live Markdown Answer Area (internal scroll) */}
            <div className="flex-1 min-h-0 overflow-y-auto thin-scroll rounded-lg bg-[#0A0F22]/85 border border-white/[0.06] p-2.5 mb-2">
              {mentorLoading ? (
                <div className="flex items-center gap-2 text-xs text-[#48C8FF]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Synthesizing exam strategy...
                </div>
              ) : mentorError ? (
                <div className="text-[11px] text-rose-300">{mentorError}</div>
              ) : (
                <MarkdownMath content={mentorAnswer} compact />
              )}
            </div>

            {/* Quick-Ask Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAskMentor();
              }}
              className="flex items-center gap-1.5 shrink-0"
            >
              <input
                value={mentorInput}
                onChange={(e) => setMentorInput(e.target.value)}
                placeholder="Ask formula, cutoff, RBI..."
                className="flex-1 min-w-0 rounded-lg border border-white/[0.09] bg-[#0B1024] px-2.5 py-1.5 text-xs text-[#F5F6FF] placeholder-[#929BB5] focus:border-[#9B8CFF] focus:outline-none"
              />
              <button
                type="submit"
                disabled={mentorLoading || !mentorInput.trim()}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#9B8CFF] text-[#080B18] transition-opacity hover:brightness-110 disabled:opacity-40"
                aria-label="Ask AI Mentor"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}

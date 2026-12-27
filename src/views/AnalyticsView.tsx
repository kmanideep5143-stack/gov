import React, { useMemo } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { useGovPrep } from "../context/GovPrepContext";
import { computeAttemptAnalytics } from "../lib/api";
import type { ScatterPoint } from "../types";

const QUADRANT_COLOR: Record<ScatterPoint["quadrant"], string> = {
  SITTER_ACE: "#B9F36A",
  SLOW_WIN: "#48C8FF",
  CARELESS_RUSH: "#FBBF24",
  TIME_TRAP: "#FB7185",
};

export function AnalyticsView({ attemptId }: { attemptId: string }) {
  const { attempts, navigate } = useGovPrep();

  const attempt = useMemo(
    () => attempts.find((a) => a.id === attemptId) ?? attempts[0],
    [attempts, attemptId],
  );

  const analytics = useMemo(
    () => (attempt ? computeAttemptAnalytics(attempt) : null),
    [attempt],
  );

  if (!attempt || !analytics) {
    return (
      <div className="h-full flex items-center justify-center">
        <button
          type="button"
          onClick={() => navigate("/progress")}
          className="rounded-lg bg-[#9B8CFF] px-4 py-2 text-xs font-semibold text-[#080B18]"
        >
          Back to Progress Archive
        </button>
      </div>
    );
  }

  const scorePct = Math.min(
    100,
    Math.round((analytics.projected_score / Math.max(1, analytics.max_score)) * 100),
  );
  const cutoffPct = Math.min(
    100,
    Math.round((analytics.cutoff_score / Math.max(1, analytics.max_score)) * 100),
  );
  const cleared = analytics.projected_score >= analytics.cutoff_score;

  return (
    <div className="h-full flex flex-col gap-3 min-h-0">
      {/* Header + Top Metric Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 shrink-0">
        {/* Projected Merit Score Gauge vs Cutoff Marker */}
        <section className="lg:col-span-5 aurora-panel rounded-2xl p-3.5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => navigate("/progress")}
                className="rounded-md p-1 text-[#929BB5] hover:bg-white/10 hover:text-[#F5F6FF]"
                aria-label="Back to progress"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <div className="font-mono text-[10px] text-[#48C8FF]">
                  {analytics.exam_code}
                </div>
                <h1 className="font-display text-sm font-bold text-[#F5F6FF] truncate">
                  {analytics.title}
                </h1>
              </div>
            </div>
            <span
              className={`shrink-0 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                cleared
                  ? "border-[#B9F36A]/45 bg-[#B9F36A]/15 text-[#B9F36A]"
                  : "border-rose-400/45 bg-rose-500/15 text-rose-300"
              }`}
            >
              {cleared ? "MERIT CLEARED" : "GAP TO CUTOFF"}
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between font-mono tabular-nums mb-1.5">
              <div>
                <span className="text-2xl font-bold text-[#F5F6FF]">
                  {analytics.projected_score}
                </span>
                <span className="text-xs text-[#929BB5]">
                  {" "}
                  / {analytics.max_score}
                </span>
              </div>
              <span className="text-[11px] text-[#FBBF24]">
                Cutoff Marker: {analytics.cutoff_score}
              </span>
            </div>

            <div className="relative h-3 w-full rounded-full bg-white/[0.08] overflow-visible">
              <div
                className={`h-full rounded-full ${
                  cleared
                    ? "bg-gradient-to-r from-[#9B8CFF] via-[#48C8FF] to-[#B9F36A]"
                    : "bg-gradient-to-r from-rose-500 to-[#FBBF24]"
                }`}
                style={{ width: `${scorePct}%` }}
              />
              {/* Cutoff Marker Tick */}
              <div
                className="absolute -top-1 h-5 w-0.5 bg-[#FBBF24] shadow-[0_0_8px_#FBBF24]"
                style={{ left: `${cutoffPct}%` }}
                title={`Cutoff: ${analytics.cutoff_score}`}
              />
            </div>
          </div>
        </section>

        {/* Unreached Easy, Time Traps, Pass 1 vs Pass 2 Telemetry */}
        <section className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="aurora-panel rounded-2xl p-3.5">
            <div className="text-[11px] text-[#929BB5]">Unreached Easy Qs</div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#FBBF24] tabular-nums">
              {analytics.unreached_easy}
            </div>
            <div className="text-[10px] text-[#929BB5]">Left on table</div>
          </div>
          <div className="aurora-panel rounded-2xl p-3.5">
            <div className="text-[11px] text-[#929BB5]">Time Traps (&gt;90s)</div>
            <div className="mt-1 font-mono text-2xl font-bold text-rose-400 tabular-nums">
              {analytics.time_traps_over_90s}
            </div>
            <div className="text-[10px] text-[#929BB5]">Ego-drain items</div>
          </div>
          <div className="aurora-panel rounded-2xl p-3.5">
            <div className="text-[11px] text-[#929BB5]">Pass 1 Accuracy</div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#48C8FF] tabular-nums">
              {analytics.pass1_accuracy}%
            </div>
            <div className="text-[10px] text-[#929BB5]">
              {analytics.pass1_attempted} direct solves
            </div>
          </div>
          <div className="aurora-panel rounded-2xl p-3.5">
            <div className="text-[11px] text-[#929BB5]">Pass 2 Revisited</div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#B9F36A] tabular-nums">
              {analytics.pass2_accuracy}%
            </div>
            <div className="text-[10px] text-[#929BB5]">
              {analytics.pass2_revisited} from Marked
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Row: Full-Height Quadrant Scatter + Dual-Pass Validator & Sections */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left 8 Cols: Recharts Speed-vs-Accuracy Quadrant Scatter Chart */}
        <section className="lg:col-span-8 min-h-[280px] lg:min-h-0 aurora-panel rounded-2xl p-4 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2 shrink-0">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#F5F6FF]">
                Speed-vs-Accuracy Quadrant Scatter
              </h2>
              <p className="text-[11px] text-[#929BB5]">
                X = Dwell Time (sec) · Y = Outcome (100% Correct vs 0% Wrong)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono text-[10px]">
              <span className="text-[#B9F36A]">● Sitter Ace</span>
              <span className="text-[#48C8FF]">● Slow Win</span>
              <span className="text-[#FBBF24]">● Careless Rush</span>
              <span className="text-rose-400">● Time Trap</span>
            </div>
          </div>

          <div className="flex-1 min-h-0 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 12, right: 16, bottom: 12, left: -12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                <XAxis
                  type="number"
                  dataKey="time_sec"
                  name="Time"
                  unit="s"
                  domain={[0, "dataMax + 15"]}
                  tick={{ fill: "#929BB5", fontSize: 11 }}
                  axisLine={{ stroke: "rgba(255,255,255,0.1)" }}
                />
                <YAxis
                  type="number"
                  dataKey="accuracy"
                  name="Accuracy"
                  unit="%"
                  domain={[-15, 115]}
                  ticks={[0, 50, 100]}
                  tick={{ fill: "#929BB5", fontSize: 11 }}
                  axisLine={{ stroke: "rgba(255,255,255,0.1)" }}
                />
                <ZAxis range={[90, 90]} />
                <ReferenceLine
                  x={55}
                  stroke="#9B8CFF"
                  strokeDasharray="4 4"
                  label={{
                    value: "55s Pace Line",
                    fill: "#9B8CFF",
                    fontSize: 10,
                    position: "insideTopRight",
                  }}
                />
                <ReferenceLine y={50} stroke="rgba(255,255,255,0.18)" />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload as ScatterPoint;
                    return (
                      <div className="rounded-xl border border-white/15 bg-[#10162E] p-2.5 text-xs text-[#F5F6FF] shadow-xl">
                        <div className="font-semibold">{p.label}</div>
                        <div className="font-mono text-[11px] text-[#929BB5] mt-0.5">
                          {p.subject} · Pass {p.pass_number}
                        </div>
                        <div className="font-mono text-[11px] mt-1">
                          Time: <strong className="text-[#48C8FF]">{p.time_sec}s</strong> ·{" "}
                          <strong
                            className={
                              p.accuracy === 100 ? "text-[#B9F36A]" : "text-rose-400"
                            }
                          >
                            {p.accuracy === 100 ? "CORRECT" : "WRONG"}
                          </strong>
                        </div>
                      </div>
                    );
                  }}
                />
                <Scatter data={analytics.scatter_points}>
                  {analytics.scatter_points.map((pt) => (
                    <Cell
                      key={pt.question_id}
                      fill={QUADRANT_COLOR[pt.quadrant]}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Right 4 Cols: SSC CGL Tier-2 Dual-Pass Validator + Sectional Breakdown */}
        <section className="lg:col-span-4 min-h-0 flex flex-col gap-3 overflow-hidden">
          {/* SSC CGL Tier-2 Dual-Pass Validator */}
          <div className="aurora-panel rounded-2xl p-3.5 shrink-0">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#B9F36A]" />
                <h2 className="font-display text-xs font-semibold text-[#F5F6FF]">
                  SSC CGL Tier-2 Dual-Pass Validator
                </h2>
              </div>
              <span className="font-mono text-[10px] text-[#929BB5]">
                {analytics.dual_pass ? "LIVE ATTEMPT" : "BASELINE"}
              </span>
            </div>

            {(() => {
              const dp = analytics.dual_pass ?? {
                computer_score_pct: 76,
                computer_cutoff_pct: 30,
                computer_passed: true,
                dest_error_pct: 3.8,
                dest_cutoff_pct: 20,
                dest_passed: true,
                overall_qualified: true,
              };
              return (
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded-lg bg-[#0B1024]/80 px-3 py-2 border border-white/[0.06]">
                    <span className="text-[#C8D0E8]">Computer Module</span>
                    <span className="inline-flex items-center gap-1.5 font-mono font-semibold tabular-nums">
                      <span className={dp.computer_passed ? "text-[#B9F36A]" : "text-rose-400"}>
                        {dp.computer_score_pct}% (≥{dp.computer_cutoff_pct}%)
                      </span>
                      {dp.computer_passed ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#B9F36A]" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-rose-400" />
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-[#0B1024]/80 px-3 py-2 border border-white/[0.06]">
                    <span className="text-[#C8D0E8]">DEST Typing Error</span>
                    <span className="inline-flex items-center gap-1.5 font-mono font-semibold tabular-nums">
                      <span className={dp.dest_passed ? "text-[#B9F36A]" : "text-rose-400"}>
                        {dp.dest_error_pct}% (≤{dp.dest_cutoff_pct}%)
                      </span>
                      {dp.dest_passed ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#B9F36A]" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-rose-400" />
                      )}
                    </span>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Scrollable Sectional Breakdown */}
          <div className="flex-1 min-h-0 aurora-panel rounded-2xl p-3.5 flex flex-col overflow-hidden">
            <h2 className="font-display text-xs font-semibold text-[#F5F6FF] mb-2 shrink-0">
              Sectional Performance Breakdown
            </h2>
            <div className="flex-1 min-h-0 overflow-y-auto thin-scroll space-y-2 pr-0.5">
              {analytics.section_breakdown.map((sec) => (
                <div
                  key={sec.name}
                  className="rounded-xl border border-white/[0.06] bg-[#0B1024]/80 p-2.5"
                >
                  <div className="text-xs font-medium text-[#F5F6FF] truncate">
                    {sec.name}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between font-mono text-[10.5px] text-[#929BB5] tabular-nums">
                    <span>
                      Raw{" "}
                      <strong className="text-[#F5F6FF]">
                        {sec.score}/{sec.max_score}
                      </strong>
                    </span>
                    <span className="text-[#48C8FF]">Acc {sec.accuracy}%</span>
                    <span>Avg {sec.avg_sec}s</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

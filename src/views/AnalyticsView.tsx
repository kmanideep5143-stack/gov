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
  SITTER_ACE: "#10B981",
  SLOW_WIN: "#38BDF8",
  CARELESS_RUSH: "#F59E0B",
  TIME_TRAP: "#F43F5E",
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
          className="rounded-lg bg-[#F2F2F5] px-4 py-2 text-xs font-semibold text-[#0A0A0C]"
        >
          Back to Heatmap Archive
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
        <section className="lg:col-span-5 obsidian-panel rounded-lg p-3.5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => navigate("/progress")}
                className="rounded-md p-1 text-[#8C8C96] hover:bg-[#1D1D22] hover:text-[#F2F2F5] transition-colors"
                aria-label="Back to progress"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <div className="font-mono text-[10px] text-[#38BDF8]">
                  {analytics.exam_code}
                </div>
                <h1 className="text-sm font-semibold text-[#F2F2F5] truncate">
                  {analytics.title}
                </h1>
              </div>
            </div>
            <span
              className={`shrink-0 rounded border px-2 py-0.5 font-mono text-[9.5px] font-medium ${
                cleared
                  ? "border-[#10B981]/45 bg-[#10B981]/10 text-[#10B981]"
                  : "border-[#F43F5E]/45 bg-[#F43F5E]/10 text-[#FDA4AF]"
              }`}
            >
              {cleared ? "MERIT CLEARED" : "GAP TO CUTOFF"}
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between font-mono tabular-nums mb-1.5">
              <div>
                <span className="text-2xl font-bold text-[#F2F2F5]">
                  {analytics.projected_score}
                </span>
                <span className="text-xs text-[#686873]">
                  {" "}
                  / {analytics.max_score}
                </span>
              </div>
              <span className="text-[11px] text-[#F59E0B]">
                Cutoff: {analytics.cutoff_score}
              </span>
            </div>

            <div className="relative h-2 w-full rounded-full bg-[#25252B] overflow-visible">
              <div
                className={`h-full rounded-full ${
                  cleared ? "bg-[#10B981]" : "bg-[#F43F5E]"
                }`}
                style={{ width: `${scorePct}%` }}
              />
              {/* Cutoff Marker Tick */}
              <div
                className="absolute -top-1 h-4 w-0.5 bg-[#F59E0B]"
                style={{ left: `${cutoffPct}%` }}
                title={`Cutoff: ${analytics.cutoff_score}`}
              />
            </div>
          </div>
        </section>

        {/* Unreached Easy, Time Traps, Pass 1 vs Pass 2 Telemetry */}
        <section className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="obsidian-panel rounded-lg p-3.5">
            <div className="font-mono text-[10px] tracking-[0.08em] text-[#686873]">UNREACHED EASY</div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#F59E0B] tabular-nums">
              {analytics.unreached_easy}
            </div>
            <div className="text-[10px] text-[#8C8C96]">Left on table</div>
          </div>
          <div className="obsidian-panel rounded-lg p-3.5">
            <div className="font-mono text-[10px] tracking-[0.08em] text-[#686873]">TIME TRAPS &gt;90S</div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#F43F5E] tabular-nums">
              {analytics.time_traps_over_90s}
            </div>
            <div className="text-[10px] text-[#8C8C96]">Ego-drain items</div>
          </div>
          <div className="obsidian-panel rounded-lg p-3.5">
            <div className="font-mono text-[10px] tracking-[0.08em] text-[#686873]">PASS 1 ACC</div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#38BDF8] tabular-nums">
              {analytics.pass1_accuracy}%
            </div>
            <div className="text-[10px] text-[#8C8C96]">
              {analytics.pass1_attempted} direct solves
            </div>
          </div>
          <div className="obsidian-panel rounded-lg p-3.5">
            <div className="font-mono text-[10px] tracking-[0.08em] text-[#686873]">PASS 2 ACC</div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#10B981] tabular-nums">
              {analytics.pass2_accuracy}%
            </div>
            <div className="text-[10px] text-[#8C8C96]">
              {analytics.pass2_revisited} from Marked
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Row: Full-Height Quadrant Scatter + Dual-Pass Validator & Sections */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left 8 Cols: Recharts Speed-vs-Accuracy Quadrant Scatter Chart */}
        <section className="lg:col-span-8 min-h-[280px] lg:min-h-0 obsidian-panel rounded-lg p-4 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2 shrink-0">
            <div>
              <h2 className="text-sm font-semibold text-[#F2F2F5]">
                Speed-vs-Accuracy Quadrant Scatter
              </h2>
              <p className="text-[11px] text-[#8C8C96]">
                X = Dwell Time (sec) · Y = Outcome (100% Correct vs 0% Wrong)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono text-[10px]">
              <span className="text-[#10B981]">● Sitter Ace</span>
              <span className="text-[#38BDF8]">● Slow Win</span>
              <span className="text-[#F59E0B]">● Careless Rush</span>
              <span className="text-[#F43F5E]">● Time Trap</span>
            </div>
          </div>

          <div className="flex-1 min-h-0 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 12, right: 16, bottom: 12, left: -12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#25252B" />
                <XAxis
                  type="number"
                  dataKey="time_sec"
                  name="Time"
                  unit="s"
                  domain={[0, "dataMax + 15"]}
                  tick={{ fill: "#8C8C96", fontSize: 11 }}
                  axisLine={{ stroke: "#35353E" }}
                />
                <YAxis
                  type="number"
                  dataKey="accuracy"
                  name="Accuracy"
                  unit="%"
                  domain={[-15, 115]}
                  ticks={[0, 50, 100]}
                  tick={{ fill: "#8C8C96", fontSize: 11 }}
                  axisLine={{ stroke: "#35353E" }}
                />
                <ZAxis range={[90, 90]} />
                <ReferenceLine
                  x={55}
                  stroke="#E4E4E9"
                  strokeDasharray="4 4"
                  label={{
                    value: "55s Pace Line",
                    fill: "#C8C8D2",
                    fontSize: 10,
                    position: "insideTopRight",
                  }}
                />
                <ReferenceLine y={50} stroke="#35353E" />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3", stroke: "#4B4B56" }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload as ScatterPoint;
                    return (
                      <div className="rounded-lg border border-[#35353E] bg-[#17171B] p-2.5 text-xs text-[#F2F2F5] shadow-xl">
                        <div className="font-semibold">{p.label}</div>
                        <div className="font-mono text-[10.5px] text-[#8C8C96] mt-0.5">
                          {p.subject} · Pass {p.pass_number}
                        </div>
                        <div className="font-mono text-[10.5px] mt-1">
                          Time: <strong className="text-[#38BDF8]">{p.time_sec}s</strong> ·{" "}
                          <strong
                            className={
                              p.accuracy === 100 ? "text-[#10B981]" : "text-[#F43F5E]"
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
          <div className="obsidian-panel rounded-lg p-3.5 shrink-0">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#10B981]" />
                <h2 className="text-xs font-semibold text-[#F2F2F5]">
                  SSC CGL Tier-2 Dual-Pass Validator
                </h2>
              </div>
              <span className="font-mono text-[9.5px] text-[#686873]">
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
                  <div className="flex items-center justify-between rounded-md bg-[#0F0F12] px-3 py-2 border border-[#25252B]">
                    <span className="text-[#C8C8D2]">Computer Module</span>
                    <span className="inline-flex items-center gap-1.5 font-mono font-medium tabular-nums">
                      <span className={dp.computer_passed ? "text-[#10B981]" : "text-[#F43F5E]"}>
                        {dp.computer_score_pct}% (≥{dp.computer_cutoff_pct}%)
                      </span>
                      {dp.computer_passed ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-[#F43F5E]" />
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-md bg-[#0F0F12] px-3 py-2 border border-[#25252B]">
                    <span className="text-[#C8C8D2]">DEST Typing Error</span>
                    <span className="inline-flex items-center gap-1.5 font-mono font-medium tabular-nums">
                      <span className={dp.dest_passed ? "text-[#10B981]" : "text-[#F43F5E]"}>
                        {dp.dest_error_pct}% (≤{dp.dest_cutoff_pct}%)
                      </span>
                      {dp.dest_passed ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-[#F43F5E]" />
                      )}
                    </span>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Scrollable Sectional Breakdown */}
          <div className="flex-1 min-h-0 obsidian-panel rounded-lg p-3.5 flex flex-col overflow-hidden">
            <h2 className="text-xs font-semibold text-[#F2F2F5] mb-2 shrink-0">
              Sectional Performance Breakdown
            </h2>
            <div className="flex-1 min-h-0 overflow-y-auto thin-scroll space-y-2 pr-0.5">
              {analytics.section_breakdown.map((sec) => (
                <div
                  key={sec.name}
                  className="rounded-md border border-[#25252B] bg-[#0F0F12] p-2.5"
                >
                  <div className="text-xs font-medium text-[#F2F2F5] truncate">
                    {sec.name}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between font-mono text-[10.5px] text-[#8C8C96] tabular-nums">
                    <span>
                      Raw{" "}
                      <strong className="text-[#F2F2F5]">
                        {sec.score}/{sec.max_score}
                      </strong>
                    </span>
                    <span className="text-[#38BDF8]">Acc {sec.accuracy}%</span>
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

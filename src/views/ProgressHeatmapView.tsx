import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Play,
  Wrench,
} from "lucide-react";
import { useGovPrep } from "../context/GovPrepContext";
import { autoUpdateTopic, computeAttemptAnalytics } from "../lib/api";

export function ProgressHeatmapView() {
  const {
    topics,
    attempts,
    updateTopic,
    prependQuestions,
    addXp,
    showToast,
    navigate,
    launchAdaptiveMock,
    launchingMock,
  } = useGovPrep();

  const [fixingId, setFixingId] = useState<string | null>(null);

  const kpis = useMemo(() => {
    const avgMastery = Math.round(
      topics.reduce((s, t) => s + t.mastery_pct, 0) / Math.max(1, topics.length),
    );
    const avgAcc = Math.round(
      topics.reduce((s, t) => s + t.accuracy_pct, 0) / Math.max(1, topics.length),
    );
    const weakCount = topics.filter((t) => t.diagnosis !== "OPTIMAL").length;
    const submittedCount = attempts.filter((a) => a.status === "SUBMITTED").length;
    return { avgMastery, avgAcc, weakCount, submittedCount };
  }, [topics, attempts]);

  async function handleAutoFix(topicId: string) {
    if (fixingId) return;
    setFixingId(topicId);
    try {
      const res = await autoUpdateTopic(topicId);
      updateTopic(topicId, {
        mastery_pct: res.mastery_pct,
        accuracy_pct: res.accuracy_pct,
        diagnosis: res.diagnosis,
      });
      if (res.drills.length > 0) {
        prependQuestions(res.drills);
      }
      addXp(40);
      showToast(res.message);
    } finally {
      setFixingId(null);
    }
  }

  function heatBg(mastery: number): string {
    if (mastery >= 75) return "border-[#B9F36A]/35 bg-[#B9F36A]/10";
    if (mastery >= 60) return "border-[#48C8FF]/30 bg-[#48C8FF]/10";
    if (mastery >= 50) return "border-[#FBBF24]/30 bg-[#FBBF24]/10";
    return "border-rose-400/35 bg-rose-500/12";
  }

  return (
    <div className="h-full flex flex-col gap-3 min-h-0">
      {/* Top 4 KPI Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
        <div className="aurora-panel rounded-2xl p-3.5">
          <div className="text-[11px] text-[#929BB5]">Composite Mastery</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#9B8CFF] tabular-nums">
            {kpis.avgMastery}%
          </div>
        </div>
        <div className="aurora-panel rounded-2xl p-3.5">
          <div className="text-[11px] text-[#929BB5]">Mean Accuracy</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#48C8FF] tabular-nums">
            {kpis.avgAcc}%
          </div>
        </div>
        <div className="aurora-panel rounded-2xl p-3.5">
          <div className="text-[11px] text-[#929BB5]">Flagged Weak Topics</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#FBBF24] tabular-nums">
            {kpis.weakCount}
          </div>
        </div>
        <div className="aurora-panel rounded-2xl p-3.5">
          <div className="text-[11px] text-[#929BB5]">CBT Mocks Archived</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#B9F36A] tabular-nums">
            {kpis.submittedCount}
          </div>
        </div>
      </div>

      {/* Split-Pane: 2-Col Mastery Heatmap + Scrollable CBT Attempt Archive */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Left 7 Cols: 2-Column Mastery Heatmap */}
        <section className="lg:col-span-7 min-h-[340px] lg:min-h-0 aurora-panel rounded-2xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3 shrink-0">
            <div>
              <h1 className="font-display text-sm font-semibold text-[#F5F6FF]">
                Intelligence Mastery Heatmap
              </h1>
              <p className="text-[11px] text-[#929BB5]">
                1-click Auto-Fix patches weak topics and queues fresh AI drills
              </p>
            </div>
            <span className="font-mono text-[10.5px] text-[#929BB5]">
              {topics.length} Chapters
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 content-start">
            {topics.map((t) => {
              const isWeak = t.diagnosis !== "OPTIMAL";
              const isBusy = fixingId === t.id;
              return (
                <div
                  key={t.id}
                  className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 ${heatBg(t.mastery_pct)}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="text-[#C8D0E8]">{t.track}</span>
                      <span className="font-semibold text-[#F5F6FF]">
                        {t.diagnosis}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[#F5F6FF] leading-snug">
                      {t.title}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between font-mono text-[10.5px] tabular-nums text-[#D0D8EE]">
                      <span>Mastery {t.mastery_pct}%</span>
                      <span>Acc {t.accuracy_pct}%</span>
                      <span>
                        {t.avg_solve_sec}s/{t.target_solve_sec}s
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-black/30 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-white/80"
                        style={{ width: `${t.mastery_pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-0.5">
                    {isWeak ? (
                      <button
                        type="button"
                        disabled={fixingId !== null}
                        onClick={() => void handleAutoFix(t.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#080B18]/80 border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-[#B9F36A] hover:border-[#B9F36A]/50 disabled:opacity-60"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Wrench className="h-3 w-3" />
                        )}
                        Auto-Fix Weak Topic
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#B9F36A]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Exam Ready
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right 5 Cols: Scrollable CBT Attempt Archive */}
        <section className="lg:col-span-5 min-h-[300px] lg:min-h-0 aurora-panel rounded-2xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3 shrink-0">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#F5F6FF]">
                CBT Attempt Archive
              </h2>
              <p className="text-[11px] text-[#929BB5]">
                Inspect Speed-vs-Accuracy quadrants & Dual-Pass telemetry
              </p>
            </div>
            <button
              type="button"
              disabled={launchingMock !== null}
              onClick={() => void launchAdaptiveMock("SBI_PO_PRE")}
              className="inline-flex items-center gap-1 rounded-lg bg-[#9B8CFF] px-2.5 py-1.5 text-[11px] font-semibold text-[#080B18] hover:brightness-110 whitespace-nowrap"
            >
              <Play className="h-3 w-3" /> New Mock
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-3 space-y-2.5">
            {attempts.map((a) => {
              const stats = computeAttemptAnalytics(a);
              const cleared = stats.projected_score >= stats.cutoff_score;
              return (
                <div
                  key={a.id}
                  className="rounded-xl border border-white/[0.07] bg-[#0B1024]/80 p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] text-[#48C8FF]">
                        {a.exam_code} ·{" "}
                        {new Date(a.created_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </div>
                      <div className="text-xs font-semibold text-[#F5F6FF] truncate">
                        {a.title}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                        a.status === "IN_PROGRESS"
                          ? "border-[#FBBF24]/40 bg-[#FBBF24]/15 text-[#FBBF24]"
                          : cleared
                            ? "border-[#B9F36A]/40 bg-[#B9F36A]/15 text-[#B9F36A]"
                            : "border-rose-400/40 bg-rose-500/15 text-rose-300"
                      }`}
                    >
                      {a.status === "IN_PROGRESS"
                        ? "IN PROGRESS"
                        : cleared
                          ? "ABOVE CUTOFF"
                          : "BELOW CUTOFF"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-[#929BB5]">
                    <span>
                      Score{" "}
                      <strong className="text-[#F5F6FF]">
                        {stats.projected_score}
                      </strong>
                      /{stats.max_score} (Cutoff {stats.cutoff_score})
                    </span>
                    <span>Acc {stats.accuracy_pct}%</span>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    {a.status === "IN_PROGRESS" && (
                      <button
                        type="button"
                        onClick={() => navigate(`/mock/${a.id}`)}
                        className="rounded-lg border border-[#FBBF24]/40 px-2.5 py-1 text-[11px] font-medium text-[#FBBF24] hover:bg-[#FBBF24]/15"
                      >
                        Resume CBT
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate(`/analytics/${a.id}`)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#9B8CFF]/40 bg-[#9B8CFF]/15 px-2.5 py-1 text-[11px] font-semibold text-[#D6D0FF] hover:bg-[#9B8CFF]/25"
                    >
                      Post-Mock Analytics <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

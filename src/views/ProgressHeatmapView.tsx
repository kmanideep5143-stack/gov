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

  function heatStyle(mastery: number): { card: string; bar: string } {
    if (mastery >= 75)
      return {
        card: "border-[#10B981]/30 bg-[#10B981]/[0.06]",
        bar: "bg-[#10B981]",
      };
    if (mastery >= 60)
      return {
        card: "border-[#38BDF8]/30 bg-[#38BDF8]/[0.06]",
        bar: "bg-[#38BDF8]",
      };
    if (mastery >= 50)
      return {
        card: "border-[#F59E0B]/30 bg-[#F59E0B]/[0.06]",
        bar: "bg-[#F59E0B]",
      };
    return {
      card: "border-[#F43F5E]/35 bg-[#F43F5E]/[0.08]",
      bar: "bg-[#F43F5E]",
    };
  }

  return (
    <div className="h-full flex flex-col gap-3 min-h-0">
      {/* Top 4 KPI Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
        <div className="obsidian-panel rounded-lg p-3.5">
          <div className="font-mono text-[10px] tracking-[0.12em] text-[#686873]">COMPOSITE MASTERY</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#F2F2F5] tabular-nums">
            {kpis.avgMastery}%
          </div>
        </div>
        <div className="obsidian-panel rounded-lg p-3.5">
          <div className="font-mono text-[10px] tracking-[0.12em] text-[#686873]">MEAN ACCURACY</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#38BDF8] tabular-nums">
            {kpis.avgAcc}%
          </div>
        </div>
        <div className="obsidian-panel rounded-lg p-3.5">
          <div className="font-mono text-[10px] tracking-[0.12em] text-[#686873]">WEAK TOPICS</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#F59E0B] tabular-nums">
            {kpis.weakCount}
          </div>
        </div>
        <div className="obsidian-panel rounded-lg p-3.5">
          <div className="font-mono text-[10px] tracking-[0.12em] text-[#686873]">ARCHIVED MOCKS</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#10B981] tabular-nums">
            {kpis.submittedCount}
          </div>
        </div>
      </div>

      {/* Split-Pane: 2-Col Mastery Heatmap + Scrollable CBT Attempt Archive */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Left 7 Cols: 2-Column Mastery Heatmap */}
        <section className="lg:col-span-7 min-h-[340px] lg:min-h-0 obsidian-panel rounded-lg flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#25252B] px-4 py-3 shrink-0">
            <div>
              <h1 className="text-sm font-semibold text-[#F2F2F5]">
                Intelligence Mastery Heatmap
              </h1>
              <p className="text-[11px] text-[#8C8C96]">
                1-click Auto-Fix patches weak topics and queues fresh AI drills
              </p>
            </div>
            <span className="font-mono text-[10.5px] text-[#686873]">
              {topics.length} CHAPTERS
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 content-start">
            {topics.map((t) => {
              const isWeak = t.diagnosis !== "OPTIMAL";
              const isBusy = fixingId === t.id;
              const style = heatStyle(t.mastery_pct);
              return (
                <div
                  key={t.id}
                  className={`rounded-lg border p-3 flex flex-col justify-between gap-2.5 ${style.card}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="text-[#8C8C96]">{t.track}</span>
                      <span className="font-medium text-[#F2F2F5]">
                        {t.diagnosis}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[#F2F2F5] leading-snug">
                      {t.title}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between font-mono text-[10.5px] tabular-nums text-[#C8C8D2]">
                      <span>Mastery {t.mastery_pct}%</span>
                      <span>Acc {t.accuracy_pct}%</span>
                      <span>
                        {t.avg_solve_sec}s/{t.target_solve_sec}s
                      </span>
                    </div>
                    <div className="h-1 w-full rounded-full bg-[#0A0A0C]/60 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${style.bar}`}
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
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#0A0A0C] border border-[#35353E] px-2.5 py-1 text-[11px] font-medium text-[#F2F2F5] hover:border-[#10B981]/60 hover:text-[#10B981] disabled:opacity-60 transition-colors"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Wrench className="h-3 w-3" />
                        )}
                        Auto-Fix Topic
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#10B981]">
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
        <section className="lg:col-span-5 min-h-[300px] lg:min-h-0 obsidian-panel rounded-lg flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#25252B] px-4 py-3 shrink-0">
            <div>
              <h2 className="text-sm font-semibold text-[#F2F2F5]">
                CBT Attempt Archive
              </h2>
              <p className="text-[11px] text-[#8C8C96]">
                Inspect Speed-vs-Accuracy &amp; Dual-Pass telemetry
              </p>
            </div>
            <button
              type="button"
              disabled={launchingMock !== null}
              onClick={() => void launchAdaptiveMock("SBI_PO_PRE")}
              className="inline-flex items-center gap-1 rounded-md bg-[#F2F2F5] px-2.5 py-1.5 text-[11px] font-semibold text-[#0A0A0C] hover:bg-white whitespace-nowrap transition-colors"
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
                  className="rounded-lg border border-[#25252B] bg-[#0F0F12] p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] text-[#38BDF8]">
                        {a.exam_code} ·{" "}
                        {new Date(a.created_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </div>
                      <div className="text-xs font-semibold text-[#F2F2F5] truncate mt-0.5">
                        {a.title}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-medium ${
                        a.status === "IN_PROGRESS"
                          ? "border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B]"
                          : cleared
                            ? "border-[#10B981]/40 bg-[#10B981]/10 text-[#10B981]"
                            : "border-[#F43F5E]/40 bg-[#F43F5E]/10 text-[#FDA4AF]"
                      }`}
                    >
                      {a.status === "IN_PROGRESS"
                        ? "IN PROGRESS"
                        : cleared
                          ? "ABOVE CUTOFF"
                          : "BELOW CUTOFF"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-[#8C8C96]">
                    <span>
                      Score{" "}
                      <strong className="text-[#F2F2F5]">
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
                        className="rounded-md border border-[#F59E0B]/40 px-2.5 py-1 text-[11px] font-medium text-[#F59E0B] hover:bg-[#F59E0B]/10 transition-colors"
                      >
                        Resume CBT
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate(`/analytics/${a.id}`)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#35353E] bg-[#17171B] px-2.5 py-1 text-[11px] font-medium text-[#F2F2F5] hover:border-[#F2F2F5]/60 transition-colors"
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

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Clock,
  Layers,
  Loader2,
  Play,
  ShieldCheck,
} from "lucide-react";
import { useGovPrep } from "../context/GovPrepContext";
import { computeAttemptAnalytics } from "../lib/api";
import { CornerBracketFrame } from "../components/CornerBracketFrame";
import { AnalyticsView } from "./AnalyticsView";
import { ProgressHeatmapView } from "./ProgressHeatmapView";
import type { ExamCode } from "../types";

type MocksTab = "LAUNCHER" | "ANALYTICS" | "HEATMAP";

const EXAM_CARDS: Array<{
  code: ExamCode;
  title: string;
  tag: string;
  accent: string;
  duration: string;
  structure: string;
  features: string;
}> = [
  {
    code: "SBI_PO_PRE",
    title: "SBI PO Prelims",
    tag: "BANKING · PRELIMS",
    accent: "text-[#38BDF8]",
    duration: "60 MIN · 3 SECTIONS",
    structure: "English · Quant · Reasoning",
    features: "Strict auto-locking sectional timers & authentic light TCS iON palette.",
  },
  {
    code: "SBI_PO_MAINS",
    title: "SBI PO Mains + Calc + Descriptive",
    tag: "BANKING · MAINS",
    accent: "text-[#38BDF8]",
    duration: "180 MIN + 30M ESSAY",
    structure: "DI · Reasoning · GA · English · Essay/Letter",
    features: "Includes floating SBI memory calculator (M+, M-, MR, MC, √x, %) & AI essay rubric.",
  },
  {
    code: "SSC_CGL_T1",
    title: "SSC CGL Tier-1",
    tag: "CENTRAL · SPEED CBT",
    accent: "text-[#10B981]",
    duration: "60 MIN · 200 MARKS",
    structure: "Quant · Reasoning · English · GA",
    features: "Rapid-fire speed discipline with millisecond dwell-time & Pass 1 / Pass 2 logs.",
  },
  {
    code: "SSC_CGL_T2",
    title: "SSC CGL Tier-2 + Computer + DEST",
    tag: "CENTRAL · MERIT CBT",
    accent: "text-[#F59E0B]",
    duration: "120 MIN + 15M DEST",
    structure: "Maths · Reasoning · English · GA · Computer · Typing",
    features: "Full Dual-Pass validator checking Computer module cutoff + DEST error %.",
  },
];

export function MocksHubView({
  initialTab = "LAUNCHER",
  initialAttemptId,
}: {
  initialTab?: MocksTab;
  initialAttemptId?: string;
}) {
  const { attempts, launchAdaptiveMock, launchingMock, navigate } = useGovPrep();
  const [tab, setTab] = useState<MocksTab>(initialTab);
  const [selectedAttemptId, setSelectedAttemptId] = useState<string>(
    () => initialAttemptId ?? attempts[0]?.id ?? "",
  );

  useEffect(() => {
    if (initialAttemptId) {
      setSelectedAttemptId(initialAttemptId);
      setTab("ANALYTICS");
    }
  }, [initialAttemptId]);

  const activeAttemptId = selectedAttemptId || attempts[0]?.id || "";

  return (
    <div className="h-full flex flex-col gap-4 min-h-0">
      {/* Clean 3-Pill Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="inline-flex items-center gap-1 rounded-full border border-[#25252B] bg-[#111114] p-1">
          {(
            [
              { id: "LAUNCHER", label: "CBT Arena Launcher", icon: Layers },
              { id: "ANALYTICS", label: "Post-Mock Analytics", icon: BarChart3 },
              { id: "HEATMAP", label: "Weak-Topic Heatmap", icon: Activity },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active ? "text-[#0A0A0C]" : "text-[#8C8C96] hover:text-[#F2F2F5]"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="mocksModePill"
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

        <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-[#8C8C96] uppercase">
          <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
          Authentic Light TCS iON Engine · Dark Toggle Inside
        </span>
      </div>

      {/* PILL 1: CBT ARENA LAUNCHER */}
      {tab === "LAUNCHER" && (
        <div className="flex-1 min-h-0 flex flex-col gap-5 overflow-y-auto lg:overflow-hidden thin-scroll">
          {/* 4 Crisp Corner-Bracket Exam Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 shrink-0 pt-1">
            {EXAM_CARDS.map((card) => {
              const isBusy = launchingMock === card.code;
              return (
                <CornerBracketFrame
                  key={card.code}
                  onClick={() => void launchAdaptiveMock(card.code)}
                  innerClassName="p-5 flex flex-col justify-between gap-4 min-h-[168px]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className={`font-mono text-[10px] tracking-[0.12em] font-semibold ${card.accent}`}>
                        {card.tag}
                      </div>
                      <h2 className="mt-1.5 font-display text-lg font-bold text-[#F2F2F5]">
                        {card.title}
                      </h2>
                    </div>
                    <span className="inline-flex items-center gap-1 border border-[#35353E] bg-[#1D1D22] px-2.5 py-1 font-mono text-[10px] text-[#F2F2F5] shrink-0">
                      {isBusy ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Play className="h-3 w-3" />
                      )}
                      Launch
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-[#8C8C96]">
                    {card.features}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#25252B] pt-3 font-mono text-[10.5px] text-[#CACAD2]">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3 w-3 text-[#8C8C96]" />
                      {card.duration}
                    </span>
                    <span className="text-[#8C8C96] truncate">{card.structure}</span>
                  </div>
                </CornerBracketFrame>
              );
            })}
          </div>

          {/* Quiet Recent Attempts Strip */}
          <section className="flex-1 min-h-0 flex flex-col overflow-hidden border-t border-[#25252B] pt-4">
            <div className="flex items-center justify-between mb-2.5 shrink-0">
              <span className="font-mono text-[10.5px] tracking-[0.12em] text-[#8C8C96] uppercase">
                Recent Archived Attempts ({attempts.length})
              </span>
              <button
                type="button"
                onClick={() => setTab("ANALYTICS")}
                className="font-mono text-[11px] text-[#F2F2F5] hover:underline"
              >
                Open Analytics →
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto thin-scroll grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 content-start">
              {attempts.map((a) => {
                const stats = computeAttemptAnalytics(a);
                const cleared = stats.projected_score >= stats.cutoff_score;
                return (
                  <div
                    key={a.id}
                    className="border border-[#25252B] bg-[#111114] p-3.5 flex flex-col justify-between gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono text-[10px] text-[#8C8C96]">
                          {a.exam_code}
                        </div>
                        <div className="text-xs font-semibold text-[#F2F2F5] truncate">
                          {a.title}
                        </div>
                      </div>
                      <span
                        className={`font-mono text-[10px] font-semibold shrink-0 ${
                          a.status === "IN_PROGRESS"
                            ? "text-[#F59E0B]"
                            : cleared
                              ? "text-[#10B981]"
                              : "text-[#F43F5E]"
                        }`}
                      >
                        {a.status === "IN_PROGRESS"
                          ? "ACTIVE"
                          : cleared
                            ? "CLEARED"
                            : "BELOW"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-[#8C8C96]">
                      <span>
                        <strong className="text-[#F2F2F5]">
                          {stats.projected_score}
                        </strong>
                        /{stats.max_score} · Acc {stats.accuracy_pct}%
                      </span>
                      <div className="flex items-center gap-2">
                        {a.status === "IN_PROGRESS" && (
                          <button
                            type="button"
                            onClick={() => navigate(`/mock/${a.id}`)}
                            className="text-[#F59E0B] hover:underline"
                          >
                            Resume
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAttemptId(a.id);
                            setTab("ANALYTICS");
                          }}
                          className="inline-flex items-center gap-0.5 text-[#F2F2F5] hover:underline"
                        >
                          Report <ArrowUpRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* PILL 2: POST-MOCK ANALYTICS */}
      {tab === "ANALYTICS" && (
        <div className="flex-1 min-h-0 flex flex-col gap-2.5">
          {attempts.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto shrink-0 pb-0.5">
              {attempts.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSelectedAttemptId(a.id)}
                  className={`border px-3 py-1 font-mono text-[10.5px] whitespace-nowrap transition-colors ${
                    activeAttemptId === a.id
                      ? "border-[#F2F2F5] bg-[#1D1D22] text-[#F2F2F5]"
                      : "border-[#25252B] bg-[#111114] text-[#8C8C96] hover:text-[#F2F2F5]"
                  }`}
                >
                  {a.title}
                </button>
              ))}
            </div>
          )}
          <div className="flex-1 min-h-0">
            <AnalyticsView attemptId={activeAttemptId} />
          </div>
        </div>
      )}

      {/* PILL 3: WEAK-TOPIC HEATMAP */}
      {tab === "HEATMAP" && (
        <div className="flex-1 min-h-0">
          <ProgressHeatmapView />
        </div>
      )}
    </div>
  );
}

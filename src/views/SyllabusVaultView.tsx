import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Search,
  Sparkles,
  Wrench,
} from "lucide-react";
import { useGovPrep } from "../context/GovPrepContext";
import { autoUpdateTopic, generateTopicLesson } from "../lib/api";
import { MarkdownMath } from "../components/MarkdownMath";
import type { ExamTrack } from "../types";

const TRACK_META: Record<
  ExamTrack,
  { label: string; dot: string; badge: string }
> = {
  COMMON: {
    label: "COMMON",
    dot: "bg-[#9B8CFF]",
    badge: "text-[#9B8CFF] border-[#9B8CFF]/35 bg-[#9B8CFF]/12",
  },
  SBI_PO: {
    label: "SBI_PO",
    dot: "bg-[#48C8FF]",
    badge: "text-[#48C8FF] border-[#48C8FF]/35 bg-[#48C8FF]/12",
  },
  SSC_CGL: {
    label: "SSC_CGL",
    dot: "bg-[#B9F36A]",
    badge: "text-[#B9F36A] border-[#B9F36A]/35 bg-[#B9F36A]/12",
  },
};

export function SyllabusVaultView() {
  const {
    topics,
    selectedTopicId,
    setSelectedTopicId,
    updateTopic,
    prependQuestions,
    addXp,
    showToast,
    navigate,
  } = useGovPrep();

  const [search, setSearch] = useState("");
  const [trackFilter, setTrackFilter] = useState<"ALL" | ExamTrack>("ALL");
  const [synthesizing, setSynthesizing] = useState(false);
  const [patching, setPatching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [patchedBanner, setPatchedBanner] = useState<string | null>(null);

  const filteredTopics = useMemo(() => {
    const q = search.trim().toLowerCase();
    return topics.filter((t) => {
      if (trackFilter !== "ALL" && t.track !== trackFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.subtopics.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [topics, search, trackFilter]);

  const groupedSubjects = useMemo(() => {
    const map = new Map<string, typeof filteredTopics>();
    filteredTopics.forEach((t) => {
      const list = map.get(t.subject) ?? [];
      list.push(t);
      map.set(t.subject, list);
    });
    return Array.from(map.entries());
  }, [filteredTopics]);

  const activeTopic = useMemo(
    () => topics.find((t) => t.id === selectedTopicId) ?? topics[0],
    [topics, selectedTopicId],
  );

  async function handleSynthesizeLesson() {
    if (!activeTopic || synthesizing) return;
    setSynthesizing(true);
    setErrorMsg(null);
    try {
      const res = await generateTopicLesson(activeTopic.id, {
        title: activeTopic.title,
        subject: activeTopic.subject,
        track: activeTopic.track,
      });
      updateTopic(activeTopic.id, {
        lesson_markdown: res.lesson_markdown,
        ai_vaulted: true,
      });
      addXp(35);
      showToast(`AI Vault lesson synthesized for ${activeTopic.title}`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to synthesize lesson.",
      );
    } finally {
      setSynthesizing(false);
    }
  }

  async function handleAutoPatch() {
    if (!activeTopic || patching) return;
    setPatching(true);
    setErrorMsg(null);
    setPatchedBanner(null);
    try {
      const res = await autoUpdateTopic(activeTopic.id);
      updateTopic(activeTopic.id, {
        mastery_pct: res.mastery_pct,
        accuracy_pct: res.accuracy_pct,
        diagnosis: res.diagnosis,
        due_reviews: Math.max(0, activeTopic.due_reviews - 2),
      });
      if (res.drills.length > 0) {
        prependQuestions(res.drills);
      }
      addXp(45);
      setPatchedBanner(res.message);
      showToast(res.message);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to auto-patch topic.",
      );
    } finally {
      setPatching(false);
    }
  }

  return (
    <div className="h-full grid grid-cols-1 lg:grid-cols-12 gap-3.5 min-h-0">
      {/* LEFT (5 COLS): Searchable Connected Constellation Tree */}
      <section className="lg:col-span-5 min-h-[340px] lg:min-h-0 aurora-panel rounded-2xl flex flex-col overflow-hidden">
        <div className="p-3.5 border-b border-white/[0.07] shrink-0 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display text-sm font-semibold text-[#F5F6FF]">
                Syllabus Constellation
              </h1>
              <p className="text-[11px] text-[#929BB5]">
                Color-coded by Common Core, SBI PO & SSC CGL
              </p>
            </div>
            <span className="font-mono text-[10.5px] text-[#9B8CFF] tabular-nums">
              {topics.filter((t) => t.ai_vaulted).length}/{topics.length} Vaulted
            </span>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#929BB5]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chapters, formulas, APPSC or RBI topics..."
              className="w-full rounded-lg border border-white/[0.09] bg-[#0A0F22] pl-8 pr-3 py-1.5 text-xs text-[#F5F6FF] placeholder-[#929BB5] focus:border-[#9B8CFF] focus:outline-none"
            />
          </div>

          {/* Track Filter Buttons */}
          <div className="flex items-center gap-1 rounded-lg bg-[#0A0F22] p-1 border border-white/[0.06]">
            {(["ALL", "COMMON", "SBI_PO", "SSC_CGL"] as const).map((tr) => (
              <button
                key={tr}
                type="button"
                onClick={() => setTrackFilter(tr)}
                className={`flex-1 rounded-md py-1 font-mono text-[10.5px] font-medium transition-colors whitespace-nowrap ${
                  trackFilter === tr
                    ? "bg-[#1A2242] text-[#F5F6FF] shadow-xs"
                    : "text-[#929BB5] hover:text-[#F5F6FF]"
                }`}
              >
                {tr === "ALL" ? "All Tracks" : tr.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>

        {/* Connected Subject-Branch Tree (Internal Scroll) */}
        <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-3.5 space-y-4">
          {groupedSubjects.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#929BB5]">
              No syllabus chapters match your filter.
            </div>
          ) : (
            groupedSubjects.map(([subject, list]) => (
              <div key={subject}>
                <div className="mb-2 flex items-center justify-between text-[11px] font-display font-semibold text-[#C8D0E8]">
                  <span>{subject}</span>
                  <span className="font-mono text-[10px] text-[#929BB5]">
                    {list.length} nodes
                  </span>
                </div>

                {/* Vertical Constellation Spine */}
                <div className="relative ml-2 border-l border-white/[0.12] pl-4 space-y-2">
                  {list.map((node) => {
                    const isSelected = activeTopic?.id === node.id;
                    const meta = TRACK_META[node.track];
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => {
                          setSelectedTopicId(node.id);
                          setErrorMsg(null);
                          setPatchedBanner(null);
                        }}
                        className={`relative w-full rounded-xl border p-2.5 text-left transition-all ${
                          isSelected
                            ? "border-[#9B8CFF]/50 bg-[#182042]"
                            : "border-white/[0.06] bg-[#0C1126]/70 hover:border-white/[0.15] hover:bg-[#121936]"
                        }`}
                      >
                        {/* Constellation Node Dot on Vertical Spine */}
                        <span
                          className={`absolute -left-[21px] top-4 h-2.5 w-2.5 rounded-full ring-4 ring-[#10152A] ${meta.dot}`}
                        />

                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-medium text-[#F5F6FF] leading-snug">
                            {node.title}
                          </span>
                          <span
                            className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9.5px] ${meta.badge}`}
                          >
                            {meta.label}
                          </span>
                        </div>

                        <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[#929BB5] tabular-nums">
                          <span>
                            Mastery{" "}
                            <strong className="text-[#F5F6FF]">
                              {node.mastery_pct}%
                            </strong>{" "}
                            · Acc {node.accuracy_pct}%
                          </span>
                          <span
                            className={
                              node.ai_vaulted
                                ? "inline-flex items-center gap-1 text-[#B9F36A]"
                                : "text-[#929BB5]"
                            }
                          >
                            {node.ai_vaulted ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" /> Vaulted
                              </>
                            ) : (
                              "Draft"
                            )}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* RIGHT (7 COLS): Live KaTeX & Markdown Lesson Reader */}
      <section className="lg:col-span-7 min-h-[420px] lg:min-h-0 aurora-panel rounded-2xl flex flex-col overflow-hidden">
        {activeTopic && (
          <>
            {/* Lesson Header */}
            <div className="p-4 border-b border-white/[0.07] shrink-0 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-mono text-[10.5px] text-[#929BB5]">
                    <span>{activeTopic.subject}</span>
                    <span>·</span>
                    <span className="text-[#48C8FF]">{activeTopic.track}</span>
                    <span>·</span>
                    <span className="tabular-nums">
                      Target {activeTopic.target_solve_sec}s / Q
                    </span>
                  </div>
                  <h2 className="mt-1 font-display text-lg font-bold text-[#F5F6FF]">
                    {activeTopic.title}
                  </h2>
                </div>

                {/* 1-Click AI Synthesis & Auto-Patch Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={synthesizing}
                    onClick={() => void handleSynthesizeLesson()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#9B8CFF] px-3 py-1.5 text-xs font-semibold text-[#080B18] transition-all hover:brightness-110 disabled:opacity-60 whitespace-nowrap"
                  >
                    {synthesizing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    Synthesize AI Lesson
                  </button>
                  <button
                    type="button"
                    disabled={patching}
                    onClick={() => void handleAutoPatch()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#B9F36A]/40 bg-[#B9F36A]/12 px-3 py-1.5 text-xs font-semibold text-[#B9F36A] transition-colors hover:bg-[#B9F36A]/20 disabled:opacity-60 whitespace-nowrap"
                  >
                    {patching ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Wrench className="h-3.5 w-3.5" />
                    )}
                    Auto-Patch + 10 Drills
                  </button>
                </div>
              </div>

              {/* Subtopics Strip & Telemetry */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#C6CFE8]">
                  {activeTopic.subtopics.map((sub, i) => (
                    <span key={sub} className="inline-flex items-center gap-1.5">
                      <span>{sub}</span>
                      {i < activeTopic.subtopics.length - 1 && (
                        <span className="text-white/20">·</span>
                      )}
                    </span>
                  ))}
                </div>
                <div className="font-mono text-[11px] text-[#929BB5] tabular-nums">
                  Mastery{" "}
                  <strong className="text-[#F5F6FF]">{activeTopic.mastery_pct}%</strong>{" "}
                  / Accuracy{" "}
                  <strong className="text-[#48C8FF]">{activeTopic.accuracy_pct}%</strong>
                </div>
              </div>

              {errorMsg && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {errorMsg}
                </div>
              )}
              {patchedBanner && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[#B9F36A]/35 bg-[#B9F36A]/10 px-3 py-2 text-xs text-[#B9F36A]">
                  <span>{patchedBanner}</span>
                  <button
                    type="button"
                    onClick={() => navigate("/practice")}
                    className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 whitespace-nowrap"
                  >
                    Practice Now <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>

            {/* Scrollable KaTeX + Markdown Body */}
            <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-5">
              <MarkdownMath content={activeTopic.lesson_markdown} />
            </div>
          </>
        )}
      </section>
    </div>
  );
}

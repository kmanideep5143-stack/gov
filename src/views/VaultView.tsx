import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { useGovPrep } from "../context/GovPrepContext";
import { autoUpdateTopic, generateTopicLesson } from "../lib/api";
import { GlassFolder, type FolderPalette } from "../components/GlassFolder";
import { MarkdownMath } from "../components/MarkdownMath";

interface FolderDef {
  id: string;
  label: string;
  matchSubject: string;
  subtitle: string;
  badge: string;
  palette: FolderPalette;
}

const VAULT_FOLDERS: FolderDef[] = [
  {
    id: "quant",
    label: "Quant",
    matchSubject: "Quantitative Aptitude",
    subtitle: "Arithmetic, Algebra, Geometry & Speed Maths",
    badge: "COMMON · SSC",
    palette: "dusk",
  },
  {
    id: "reasoning",
    label: "Reasoning",
    matchSubject: "Reasoning Ability",
    subtitle: "Puzzles, Seating, Syllogism & Inequalities",
    badge: "SBI · COMMON",
    palette: "graphite",
  },
  {
    id: "english",
    label: "English",
    matchSubject: "English Language",
    subtitle: "Editorial RC, Para-Jumbles & Grammar Precision",
    badge: "COMMON CORE",
    palette: "slate",
  },
  {
    id: "di",
    label: "Data Interpretation",
    matchSubject: "Data Interpretation",
    subtitle: "Missing Tables, Pie, Radar & Caselet Sets",
    badge: "SBI PO CORE",
    palette: "glacier",
  },
  {
    id: "banking",
    label: "Banking & GA",
    matchSubject: "Banking & GA",
    subtitle: "RBI MPC, Basel III, PSL & Capital Markets",
    badge: "SBI · RBI · SEBI",
    palette: "moss",
  },
  {
    id: "appsc",
    label: "APPSC & Computer",
    matchSubject: "APPSC & Computer",
    subtitle: "AP Reorganization, Polity & Tier-2 Computer",
    badge: "AP · SSC T2",
    palette: "ember",
  },
];

export function VaultView() {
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

  const [openFolderId, setOpenFolderId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [synthesizing, setSynthesizing] = useState(false);
  const [patching, setPatching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [patchedBanner, setPatchedBanner] = useState<string | null>(null);

  const activeTopic = useMemo(
    () => topics.find((t) => t.id === selectedTopicId) ?? topics[0],
    [topics, selectedTopicId],
  );

  function openChapterDrawer(topicId: string) {
    setSelectedTopicId(topicId);
    setErrorMsg(null);
    setPatchedBanner(null);
    setDrawerOpen(true);
  }

  async function handleSynthesize() {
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
      showToast(`Synthesized AI lesson for ${activeTopic.title}`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to synthesize AI lesson.",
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

  const vaultedTotal = topics.filter((t) => t.ai_vaulted).length;

  return (
    <div className="h-full flex flex-col justify-between gap-4 min-h-0 overflow-y-auto lg:overflow-hidden thin-scroll">
      {/* Minimal Desk Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 pt-2 shrink-0">
        <div>
          <div className="font-mono text-[10.5px] tracking-[0.14em] text-[#8C8C96] uppercase">
            Syllabus & AI Vault · Dotted Drafting Desk
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#F2F2F5]">
            Select a subject folder to fan out notes.
          </h1>
        </div>
        <div className="font-mono text-xs text-[#8C8C96] tabular-nums">
          <span className="text-[#10B981] font-semibold">{vaultedTotal}</span> /{" "}
          {topics.length} chapters vaulted
        </div>
      </div>

      {/* 3D Frosted GlassFolder Grid (3 x 2 spacious architectural layout) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10 items-center content-center py-6 px-1">
        {VAULT_FOLDERS.map((folder) => {
          const folderTopics = topics.filter(
            (t) => t.subject === folder.matchSubject,
          );
          const avgMastery = folderTopics.length
            ? Math.round(
                folderTopics.reduce((s, t) => s + t.mastery_pct, 0) /
                  folderTopics.length,
              )
            : 0;

          return (
            <GlassFolder
              key={folder.id}
              title={folder.label}
              subtitle={`${avgMastery}% avg mastery · ${folder.subtitle}`}
              badgeText={folder.badge}
              palette={folder.palette}
              isOpen={openFolderId === folder.id}
              onToggle={() =>
                setOpenFolderId((prev) => (prev === folder.id ? null : folder.id))
              }
              items={folderTopics.map((t) => ({
                id: t.id,
                title: t.title,
                meta: `${t.mastery_pct}%`,
                statusColor:
                  t.diagnosis === "CRITICAL_WEAK"
                    ? "text-[#F43F5E]"
                    : t.diagnosis === "OPTIMAL"
                      ? "text-[#10B981]"
                      : "text-[#F59E0B]",
                onClick: () => openChapterDrawer(t.id),
              }))}
            />
          );
        })}
      </div>

      {/* Subtle Footer Hint */}
      <div className="shrink-0 flex items-center justify-between font-mono text-[10.5px] text-[#8C8C96] border-t border-[#25252B] pt-3">
        <span>Hover tilts folder · Click hinges open · Select any sheet to read KaTeX notes</span>
        <span>{openFolderId ? "Click folder again to close" : "6 Active Tracks"}</span>
      </div>

      {/* Slide-Over KaTeX + Markdown Lesson Drawer */}
      <AnimatePresence>
        {drawerOpen && activeTopic && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
          >
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="h-full w-full max-w-2xl border-l border-[#35353E] bg-[#111114] flex flex-col shadow-2xl"
            >
              {/* Drawer Header */}
              <div className="shrink-0 border-b border-[#25252B] p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-[#8C8C96]">
                      <span>{activeTopic.subject}</span>
                      <span>·</span>
                      <span className="text-[#38BDF8]">{activeTopic.track}</span>
                      <span>·</span>
                      <span className="tabular-nums">
                        {activeTopic.mastery_pct}% mastery
                      </span>
                      {activeTopic.ai_vaulted && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 text-[#10B981]">
                            <CheckCircle2 className="h-3 w-3" /> Vaulted
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-1 font-display text-xl font-bold text-[#F2F2F5]">
                      {activeTopic.title}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className="border border-[#25252B] p-1.5 text-[#8C8C96] hover:border-[#F2F2F5] hover:text-[#F2F2F5]"
                    aria-label="Close lesson drawer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* 1-Click Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={synthesizing}
                    onClick={() => void handleSynthesize()}
                    className="inline-flex items-center gap-1.5 bg-[#F2F2F5] px-3.5 py-2 text-xs font-semibold text-[#0A0A0C] hover:opacity-90 disabled:opacity-50"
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
                    className="inline-flex items-center gap-1.5 border border-[#35353E] bg-[#17171B] px-3.5 py-2 text-xs font-medium text-[#10B981] hover:border-[#10B981]/60 disabled:opacity-50"
                  >
                    {patching ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Wrench className="h-3.5 w-3.5" />
                    )}
                    Auto-Patch + 10 Drills
                  </button>
                </div>

                {errorMsg && (
                  <div className="border border-[#F43F5E]/40 bg-[#F43F5E]/10 px-3 py-2 text-xs text-[#F43F5E]">
                    {errorMsg}
                  </div>
                )}
                {patchedBanner && (
                  <div className="flex items-center justify-between gap-2 border border-[#10B981]/40 bg-[#10B981]/10 px-3 py-2 text-xs text-[#10B981]">
                    <span>{patchedBanner}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        navigate("/train");
                      }}
                      className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 whitespace-nowrap"
                    >
                      Open Train <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>

              {/* Scrollable KaTeX + Markdown Lesson Reader */}
              <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-6">
                <MarkdownMath content={activeTopic.lesson_markdown} />
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

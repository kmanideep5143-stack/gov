import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Briefcase,
  Command,
  FileStack,
  FolderOpen,
  Home,
  Search,
  Target,
  Users,
} from "lucide-react";
import { useGovPrep } from "../context/GovPrepContext";
import { WaterlineNavbar, type WaterlineTab } from "./WaterlineNavbar";
import type { ExamCode } from "../types";

const TOP_TABS: WaterlineTab[] = [
  { path: "/", label: "Home", icon: Home },
  { path: "/vault", label: "Vault", icon: FolderOpen },
  { path: "/train", label: "Train", icon: Target },
  { path: "/mocks", label: "Mocks", icon: FileStack },
  { path: "/phase3", label: "Phase-III", icon: Users },
  { path: "/jobs", label: "Jobs", icon: Briefcase },
];

const QUICK_MOCKS: Array<{ code: ExamCode; label: string; meta: string }> = [
  { code: "SBI_PO_PRE", label: "SBI PO Prelims", meta: "60m · 3 Sections · Light iON" },
  { code: "SBI_PO_MAINS", label: "SBI PO Mains", meta: "Calc + Descriptive Essay" },
  { code: "SSC_CGL_T1", label: "SSC CGL Tier-1", meta: "60m · Speed CBT" },
  { code: "SSC_CGL_T2", label: "SSC CGL Tier-2", meta: "Computer + 15m DEST" },
];

function resolveActiveTab(route: string): string {
  if (route === "/vault" || route === "/syllabus") return "/vault";
  if (route.startsWith("/train") || route === "/warmup" || route.startsWith("/practice")) {
    return "/train";
  }
  if (route.startsWith("/mocks") || route === "/progress" || route.startsWith("/analytics/")) {
    return "/mocks";
  }
  if (route === "/phase3") return "/phase3";
  if (route === "/jobs") return "/jobs";
  return "/";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    route,
    navigate,
    topics,
    paletteOpen,
    setPaletteOpen,
    setSelectedTopicId,
    launchAdaptiveMock,
    toast,
  } = useGovPrep();

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const activeTabPath = resolveActiveTab(route);
  const isVaultDesk = activeTabPath === "/vault";

  const paletteActions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list: Array<{
      id: string;
      group: string;
      title: string;
      subtitle: string;
      run: () => void;
    }> = [
      ...TOP_TABS.map((t) => ({
        id: `nav-${t.path}`,
        group: "Navigate",
        title: t.label,
        subtitle: t.path,
        run: () => navigate(t.path),
      })),
      ...QUICK_MOCKS.map((m) => ({
        id: `mock-${m.code}`,
        group: "Launch CBT Mock",
        title: m.label,
        subtitle: m.meta,
        run: () => {
          void launchAdaptiveMock(m.code);
        },
      })),
      ...topics.map((topic) => ({
        id: `topic-${topic.id}`,
        group: "Vault Chapter",
        title: topic.title,
        subtitle: `${topic.subject} · ${topic.mastery_pct}% mastery`,
        run: () => {
          setSelectedTopicId(topic.id);
          navigate("/vault");
        },
      })),
    ];

    if (!q) return list.slice(0, 12);
    return list
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q),
      )
      .slice(0, 12);
  }, [query, topics, navigate, launchAdaptiveMock, setSelectedTopicId]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, paletteOpen]);

  useEffect(() => {
    if (!paletteOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPaletteOpen(false);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          paletteActions.length ? (prev + 1) % paletteActions.length : 0,
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          paletteActions.length
            ? (prev - 1 + paletteActions.length) % paletteActions.length
            : 0,
        );
      } else if (e.key === "Enter" && paletteActions[selectedIndex]) {
        e.preventDefault();
        paletteActions[selectedIndex].run();
        setPaletteOpen(false);
        setQuery("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [paletteOpen, paletteActions, selectedIndex, setPaletteOpen]);

  return (
    <div
      className={`min-h-screen lg:h-screen lg:overflow-hidden flex flex-col text-[#F2F2F5] transition-colors duration-300 ${
        isVaultDesk ? "drafting-dot-desk" : "obsidian-hatch"
      }`}
    >
      {/* Minimal Floating Top Header: Wordmark | WebGL Waterline Navbar | ⌘K Pill */}
      <header className="h-[68px] shrink-0 flex items-center justify-between gap-4 px-5 lg:px-8 relative z-30">
        {/* Left: Minimal Wordmark */}
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus:outline-none group"
        >
          <span className="font-display text-sm font-bold tracking-[0.06em] text-[#F2F2F5]">
            GOVPREP
          </span>
          <span className="hidden xl:inline font-mono text-[10px] tracking-[0.14em] text-[#8C8C96]">
            EXAM INTELLIGENCE
          </span>
        </button>

        {/* Center: Floating WebGL Liquid Water Navbar (6 Single-Purpose Tabs) */}
        <div className="flex justify-center min-w-0">
          <WaterlineNavbar
            tabs={TOP_TABS}
            activePath={activeTabPath}
            onSelect={(path) => navigate(path)}
          />
        </div>

        {/* Right: Quiet ⌘K Command Palette Pill */}
        <div className="flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-[#25252B] bg-[#111114]/80 px-3 py-1.5 text-xs text-[#8C8C96] backdrop-blur-md transition-colors hover:border-[#35353E] hover:text-[#F2F2F5] whitespace-nowrap shrink-0"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Index</span>
            <kbd className="inline-flex items-center gap-0.5 rounded-full bg-[#1D1D22] border border-[#25252B] px-1.5 py-0.5 font-mono text-[10px] text-[#CACAD2]">
              <Command className="h-2.5 w-2.5" />K
            </kbd>
          </button>
        </div>
      </header>

      {/* Spacious Focused Workspace (Zero Outer Page Scroll on Desktop) */}
      <main className="flex-1 min-h-0 px-5 lg:px-8 pb-5 lg:pb-6 lg:overflow-hidden flex flex-col">
        <div className="mx-auto w-full max-w-[1380px] flex-1 min-h-0 flex flex-col">
          {children}
        </div>
      </main>

      {/* Minimal Monochrome Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-5 right-5 z-50 border border-[#35353E] bg-[#17171B]/95 px-4 py-2.5 text-xs font-medium text-[#F2F2F5] shadow-2xl backdrop-blur-md"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global ⌘K Command Palette */}
      <AnimatePresence>
        {paletteOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 pt-[13vh] px-4 backdrop-blur-sm"
            onClick={() => setPaletteOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -6 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl overflow-hidden border border-[#35353E] bg-[#111114] shadow-2xl"
            >
              <div className="flex items-center gap-3 border-b border-[#25252B] px-4 py-3">
                <Search className="h-4 w-4 text-[#8C8C96]" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Jump to tab, launch SBI/SSC mock, or open a Vault chapter..."
                  className="w-full bg-transparent text-sm text-[#F2F2F5] placeholder-[#8C8C96] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setPaletteOpen(false)}
                  className="border border-[#25252B] px-1.5 py-0.5 font-mono text-[10px] text-[#8C8C96] hover:text-[#F2F2F5]"
                >
                  ESC
                </button>
              </div>
              <div className="max-h-[340px] overflow-y-auto thin-scroll p-2">
                {paletteActions.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#8C8C96]">
                    No matching modules or chapters.
                  </div>
                ) : (
                  paletteActions.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => {
                        item.run();
                        setPaletteOpen(false);
                        setQuery("");
                      }}
                      className={`flex w-full items-center justify-between px-3 py-2.5 text-left transition-colors ${
                        idx === selectedIndex
                          ? "bg-[#1D1D22] text-[#F2F2F5]"
                          : "text-[#CACAD2] hover:bg-[#17171B]"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium truncate">
                          {item.title}
                        </div>
                        <div className="font-mono text-[10.5px] text-[#8C8C96] truncate">
                          {item.subtitle}
                        </div>
                      </div>
                      <span className="ml-3 shrink-0 font-mono text-[10px] text-[#8C8C96] uppercase">
                        {item.group}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

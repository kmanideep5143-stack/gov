import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  BookOpen,
  Briefcase,
  Command,
  Crosshair,
  Flame,
  GraduationCap,
  LayoutDashboard,
  Loader2,
  Menu,
  Play,
  Search,
  Timer,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useGovPrep } from "../context/GovPrepContext";
import type { ExamCode } from "../types";

const NAV_ITEMS = [
  { path: "/", label: "Command Center", icon: LayoutDashboard },
  { path: "/syllabus", label: "Knowledge Map", icon: BookOpen },
  { path: "/warmup", label: "Warmup Arcade", icon: Zap },
  { path: "/practice", label: "Speed Arena", icon: Timer },
  { path: "/practice/triage", label: "Skip-in-15s Triage", icon: Crosshair },
  { path: "/progress", label: "Intelligence Heatmap", icon: Activity },
  { path: "/phase3", label: "Phase-III Boardroom", icon: Users },
  { path: "/jobs", label: "Govt Job Radar", icon: Briefcase },
];

const CBT_DOCK: Array<{
  code: ExamCode;
  label: string;
  meta: string;
  accent: string;
}> = [
  { code: "SBI_PO_PRE", label: "SBI PO Pre", meta: "60m · 3 Sec", accent: "text-[#48C8FF]" },
  { code: "SBI_PO_MAINS", label: "SBI PO Mains", meta: "CBT + Essay", accent: "text-[#9B8CFF]" },
  { code: "SSC_CGL_T1", label: "SSC CGL T1", meta: "60m · Speed", accent: "text-[#B9F36A]" },
  { code: "SSC_CGL_T2", label: "SSC CGL T2", meta: "CBT + DEST", accent: "text-[#FBBF24]" },
];

function getBreadcrumb(route: string): string {
  if (route === "/") return "Command Center";
  if (route === "/syllabus") return "Knowledge Map & AI Vault";
  if (route === "/warmup") return "15-Min Warmup Arcade";
  if (route === "/practice") return "Speed Arena";
  if (route === "/practice/triage") return "Skip-in-15s Triage";
  if (route === "/progress") return "Intelligence Heatmap";
  if (route === "/phase3") return "SBI PO Phase-III Boardroom";
  if (route === "/jobs") return "Govt Job Radar · AP + Central";
  if (route.startsWith("/analytics/")) return "Post-Mock Analytics";
  return "Exam Intelligence";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    route,
    navigate,
    streak,
    xp,
    topics,
    paletteOpen,
    setPaletteOpen,
    setSelectedTopicId,
    launchAdaptiveMock,
    launchingMock,
    toast,
  } = useGovPrep();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const paletteActions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list: Array<{
      id: string;
      group: string;
      title: string;
      subtitle: string;
      run: () => void;
    }> = [
      ...NAV_ITEMS.map((item) => ({
        id: `nav-${item.path}`,
        group: "Navigate",
        title: item.label,
        subtitle: item.path,
        run: () => navigate(item.path),
      })),
      ...CBT_DOCK.map((dock) => ({
        id: `mock-${dock.code}`,
        group: "Launch Adaptive CBT Mock",
        title: `Start ${dock.label}`,
        subtitle: `${dock.code} · ${dock.meta}`,
        run: () => {
          void launchAdaptiveMock(dock.code);
        },
      })),
      ...topics.map((t) => ({
        id: `topic-${t.id}`,
        group: "Syllabus & AI Vault",
        title: t.title,
        subtitle: `${t.subject} · ${t.track} · ${t.mastery_pct}% mastery`,
        run: () => {
          setSelectedTopicId(t.id);
          navigate("/syllabus");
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

  const SidebarBody = (
    <div className="flex h-full flex-col justify-between bg-[#0B1022]/95 border-r border-white/[0.07] px-3 py-3.5">
      <div className="flex flex-col gap-4 min-h-0">
        {/* Brand Wordmark */}
        <div className="flex items-center justify-between px-2">
          <button
            type="button"
            onClick={() => {
              navigate("/");
              setMobileMenuOpen(false);
            }}
            className="flex items-center gap-2.5 text-left group focus:outline-none"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#9B8CFF] via-[#6D6BFF] to-[#48C8FF] text-[#080B18] shadow-md shadow-[#9B8CFF]/20">
              <GraduationCap className="h-4.5 w-4.5 stroke-[2.2]" />
            </div>
            <div className="leading-tight">
              <div className="font-display text-sm font-bold tracking-tight text-[#F5F6FF] whitespace-nowrap">
                GOVPREP
              </div>
              <div className="font-mono text-[10px] tracking-wider text-[#929BB5] whitespace-nowrap">
                EXAM INTELLIGENCE
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden rounded-md p-1.5 text-[#929BB5] hover:bg-white/5 hover:text-[#F5F6FF]"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex flex-col gap-0.5 overflow-y-auto thin-scroll pr-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.path === "/"
                ? route === "/"
                : item.path === "/practice"
                  ? route === "/practice"
                  : route.startsWith(item.path) ||
                    (item.path === "/progress" && route.startsWith("/analytics/"));

            return (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  navigate(item.path);
                  setMobileMenuOpen(false);
                }}
                className={`relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "text-[#F5F6FF]"
                    : "text-[#929BB5] hover:bg-white/[0.04] hover:text-[#F5F6FF]"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="activeNavIndicator"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#9B8CFF]/18 via-[#9B8CFF]/10 to-transparent border border-[#9B8CFF]/25"
                  />
                )}
                <Icon
                  className={`relative z-10 h-3.5 w-3.5 shrink-0 ${
                    active ? "text-[#9B8CFF]" : "text-[#929BB5]"
                  }`}
                />
                <span className="relative z-10 truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Adaptive CBT Launch Dock */}
      <div className="pt-3 border-t border-white/[0.07] shrink-0">
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="font-mono text-[10px] font-medium text-[#929BB5] tracking-wider">
            ADAPTIVE CBT DOCK
          </span>
          <span className="font-mono text-[10px] text-[#48C8FF]">TCS iON</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {CBT_DOCK.map((dock) => {
            const isBusy = launchingMock === dock.code;
            return (
              <button
                key={dock.code}
                type="button"
                disabled={launchingMock !== null}
                onClick={() => {
                  setMobileMenuOpen(false);
                  void launchAdaptiveMock(dock.code);
                }}
                className="group flex flex-col items-start rounded-lg border border-white/[0.07] bg-[#131932]/80 px-2 py-1.5 text-left transition-all hover:border-[#9B8CFF]/40 hover:bg-[#192142] disabled:opacity-60"
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className={`font-display text-[11px] font-semibold ${dock.accent} whitespace-nowrap`}>
                    {dock.label}
                  </span>
                  {isBusy ? (
                    <Loader2 className="h-3 w-3 animate-spin text-[#9B8CFF]" />
                  ) : (
                    <Play className="h-2.5 w-2.5 text-[#929BB5] opacity-70 group-hover:text-[#F5F6FF] group-hover:opacity-100" />
                  )}
                </div>
                <span className="font-mono text-[9.5px] text-[#929BB5] whitespace-nowrap">
                  {dock.meta}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="aurora-canvas min-h-screen lg:h-screen lg:overflow-hidden flex flex-col lg:flex-row text-[#F5F6FF]">
      {/* Fixed Desktop Sidebar (240px) */}
      <aside className="hidden lg:block w-[240px] h-screen shrink-0">
        {SidebarBody}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex lg:hidden bg-black/65 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.div
              initial={{ x: -250 }}
              animate={{ x: 0 }}
              exit={{ x: -250 }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              className="w-[250px] h-full"
              onClick={(e) => e.stopPropagation()}
            >
              {SidebarBody}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex flex-1 flex-col min-w-0 lg:h-screen lg:overflow-hidden">
        {/* Compact 48px Top Breadcrumb Header */}
        <header className="h-12 shrink-0 flex items-center justify-between gap-4 border-b border-white/[0.07] bg-[#0B1022]/80 px-4 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-md p-1.5 text-[#929BB5] hover:bg-white/5 hover:text-[#F5F6FF]"
              aria-label="Open navigation"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <div className="flex items-center gap-2 text-xs min-w-0">
              <button
                type="button"
                onClick={() => navigate("/")}
                className="font-mono text-[#929BB5] hover:text-[#F5F6FF] whitespace-nowrap shrink-0"
              >
                GOVPREP
              </button>
              <span className="text-white/20">/</span>
              <span className="font-display font-semibold text-[#F5F6FF] truncate">
                {getBreadcrumb(route)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {/* Compact inline streak/XP metadata (unboxed clean typography) */}
            <div className="hidden sm:flex items-center gap-2.5 text-xs font-mono tabular-nums text-[#929BB5]">
              <span className="inline-flex items-center gap-1 text-[#B9F36A]">
                <Flame className="h-3.5 w-3.5" />
                {streak}d streak
              </span>
              <span className="text-white/20">·</span>
              <span className="text-[#F5F6FF]">{xp.toLocaleString()} XP</span>
              <span className="text-white/20">·</span>
              <span className="text-[#FBBF24]">AP · Jun ’27</span>
            </div>

            {/* Cmd+K Command Palette Button */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-white/[0.09] bg-[#141A33] px-2.5 py-1.5 text-xs text-[#929BB5] transition-colors hover:border-[#9B8CFF]/40 hover:text-[#F5F6FF] whitespace-nowrap shrink-0"
            >
              <Search className="h-3.5 w-3.5 text-[#9B8CFF]" />
              <span className="hidden md:inline">Quick Jump</span>
              <kbd className="inline-flex items-center gap-0.5 rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#F5F6FF]">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>
          </div>
        </header>

        {/* Zero-Scroll Workspace Container on Desktop */}
        <main className="flex-1 min-h-0 p-3 lg:p-3.5 lg:overflow-hidden">
          {children}
        </main>
      </div>

      {/* Global Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-4 right-4 z-50 rounded-xl border border-[#9B8CFF]/35 bg-[#121833]/95 px-4 py-2.5 text-xs font-medium text-[#F5F6FF] shadow-xl backdrop-blur-md"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Cmd+K Command Palette */}
      <AnimatePresence>
        {paletteOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 pt-[12vh] px-4 backdrop-blur-xs"
            onClick={() => setPaletteOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -8 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/[0.12] bg-[#10162E] shadow-2xl"
            >
              <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3">
                <Search className="h-4 w-4 text-[#9B8CFF]" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Jump to view, launch SBI PO / SSC CGL CBT mock, or open a syllabus chapter..."
                  className="w-full bg-transparent text-sm text-[#F5F6FF] placeholder-[#929BB5] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setPaletteOpen(false)}
                  className="rounded-md px-1.5 py-0.5 font-mono text-[10px] text-[#929BB5] hover:bg-white/10"
                >
                  ESC
                </button>
              </div>
              <div className="max-h-[340px] overflow-y-auto thin-scroll p-2">
                {paletteActions.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#929BB5]">
                    No matching modules, mocks, or chapters found.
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
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors ${
                        idx === selectedIndex
                          ? "bg-[#9B8CFF]/18 text-[#F5F6FF]"
                          : "text-[#C6CFE8] hover:bg-white/[0.04]"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium truncate">
                          {item.title}
                        </div>
                        <div className="font-mono text-[10.5px] text-[#929BB5] truncate">
                          {item.subtitle}
                        </div>
                      </div>
                      <span className="ml-3 shrink-0 font-mono text-[10px] text-[#9B8CFF]">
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

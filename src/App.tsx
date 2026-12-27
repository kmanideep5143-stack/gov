import React from "react";
import { MotionConfig } from "framer-motion";
import { GovPrepProvider, useGovPrep } from "./context/GovPrepContext";
import { AppShell } from "./components/AppShell";
import { CommandCenterView } from "./views/CommandCenterView";
import { SyllabusVaultView } from "./views/SyllabusVaultView";
import { WarmupArcadeView } from "./views/WarmupArcadeView";
import { SpeedArenaView } from "./views/SpeedArenaView";
import { TriageView } from "./views/TriageView";
import { CBTMockArenaView } from "./views/CBTMockArenaView";
import { ProgressHeatmapView } from "./views/ProgressHeatmapView";
import { AnalyticsView } from "./views/AnalyticsView";
import { Phase3BoardroomView } from "./views/Phase3BoardroomView";
import { JobRadarView } from "./views/JobRadarView";

function AppRouter() {
  const { route } = useGovPrep();

  // Locked full-viewport authentic TCS iON CBT Exam Arena
  if (route.startsWith("/mock/")) {
    const attemptId = decodeURIComponent(route.replace("/mock/", ""));
    return <CBTMockArenaView attemptId={attemptId} />;
  }

  let view: React.ReactNode = <CommandCenterView />;
  if (route === "/syllabus") {
    view = <SyllabusVaultView />;
  } else if (route === "/warmup") {
    view = <WarmupArcadeView />;
  } else if (route === "/practice") {
    view = <SpeedArenaView />;
  } else if (route === "/practice/triage") {
    view = <TriageView />;
  } else if (route === "/progress") {
    view = <ProgressHeatmapView />;
  } else if (route.startsWith("/analytics/")) {
    const attemptId = decodeURIComponent(route.replace("/analytics/", ""));
    view = <AnalyticsView attemptId={attemptId} />;
  } else if (route === "/phase3") {
    view = <Phase3BoardroomView />;
  } else if (route === "/jobs") {
    view = <JobRadarView />;
  }

  return <AppShell>{view}</AppShell>;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <GovPrepProvider>
        <AppRouter />
      </GovPrepProvider>
    </MotionConfig>
  );
}

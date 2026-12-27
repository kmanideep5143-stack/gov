import React from "react";
import { MotionConfig } from "framer-motion";
import { GovPrepProvider, useGovPrep } from "./context/GovPrepContext";
import { AppShell } from "./components/AppShell";
import { HomeView } from "./views/HomeView";
import { VaultView } from "./views/VaultView";
import { TrainView } from "./views/TrainView";
import { MocksHubView } from "./views/MocksHubView";
import { CBTMockArenaView } from "./views/CBTMockArenaView";
import { Phase3BoardroomView } from "./views/Phase3BoardroomView";
import { JobRadarView } from "./views/JobRadarView";

function AppRouter() {
  const { route } = useGovPrep();

  // Locked full-viewport authentic TCS iON CBT Exam Arena
  if (route.startsWith("/mock/")) {
    const attemptId = decodeURIComponent(route.replace("/mock/", ""));
    return <CBTMockArenaView attemptId={attemptId} />;
  }

  let view: React.ReactNode = <HomeView />;
  if (route === "/vault" || route === "/syllabus") {
    view = <VaultView />;
  } else if (route === "/train" || route === "/warmup") {
    view = <TrainView initialMode="WARMUP" />;
  } else if (route === "/practice") {
    view = <TrainView initialMode="SPEED" />;
  } else if (route === "/practice/triage") {
    view = <TrainView initialMode="TRIAGE" />;
  } else if (route === "/mocks") {
    view = <MocksHubView initialTab="LAUNCHER" />;
  } else if (route === "/progress") {
    view = <MocksHubView initialTab="HEATMAP" />;
  } else if (route.startsWith("/analytics/")) {
    const attemptId = decodeURIComponent(route.replace("/analytics/", ""));
    view = <MocksHubView initialTab="ANALYTICS" initialAttemptId={attemptId} />;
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

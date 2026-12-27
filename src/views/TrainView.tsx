import React, { useState } from "react";
import { motion } from "framer-motion";
import { Crosshair, Timer, Zap } from "lucide-react";
import { WarmupArcadeView } from "./WarmupArcadeView";
import { SpeedArenaView } from "./SpeedArenaView";
import { TriageView } from "./TriageView";

type TrainMode = "WARMUP" | "SPEED" | "TRIAGE";

export function TrainView({ initialMode = "WARMUP" }: { initialMode?: TrainMode }) {
  const [mode, setMode] = useState<TrainMode>(initialMode);

  return (
    <div className="h-full flex flex-col gap-3.5 min-h-0">
      {/* Clean 3-Pill Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="inline-flex items-center gap-1 rounded-full border border-[#25252B] bg-[#111114] p-1">
          {(
            [
              { id: "WARMUP", label: "Warmup Arcade", icon: Zap },
              { id: "SPEED", label: "Speed Arena", icon: Timer },
              { id: "TRIAGE", label: "Skip-in-15s Triage", icon: Crosshair },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active ? "text-[#0A0A0C]" : "text-[#8C8C96] hover:text-[#F2F2F5]"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="trainModePill"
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

        <span className="font-mono text-[10.5px] tracking-[0.1em] text-[#8C8C96] uppercase">
          Focused Reflex & Accuracy Studio
        </span>
      </div>

      {/* Focused Active Workspace */}
      <div className="flex-1 min-h-0">
        {mode === "WARMUP" && <WarmupArcadeView />}
        {mode === "SPEED" && <SpeedArenaView />}
        {mode === "TRIAGE" && <TriageView />}
      </div>
    </div>
  );
}

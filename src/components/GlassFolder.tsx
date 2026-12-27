import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

export type FolderPalette = "ember" | "dusk" | "glacier" | "slate" | "moss" | "graphite";

export interface FolderSheetItem {
  id: string;
  title: string;
  meta: string;
  statusColor?: string;
  onClick: () => void;
}

interface GlassFolderProps {
  title: string;
  subtitle: string;
  badgeText: string;
  palette: FolderPalette;
  items: FolderSheetItem[];
  isOpen: boolean;
  onToggle: () => void;
  compact?: boolean;
}

const PALETTES: Record<
  FolderPalette,
  { c1: [number, number, number]; c2: [number, number, number]; c3: [number, number, number]; labelAccent: string }
> = {
  ember: {
    c1: [24, 18, 16],
    c2: [148, 86, 28],
    c3: [245, 158, 11],
    labelAccent: "text-[#F59E0B]",
  },
  dusk: {
    c1: [16, 17, 24],
    c2: [52, 58, 82],
    c3: [152, 162, 198],
    labelAccent: "text-[#CACAD2]",
  },
  glacier: {
    c1: [13, 19, 26],
    c2: [30, 82, 114],
    c3: [56, 189, 248],
    labelAccent: "text-[#38BDF8]",
  },
  slate: {
    c1: [15, 15, 19],
    c2: [58, 58, 68],
    c3: [176, 176, 190],
    labelAccent: "text-[#F2F2F5]",
  },
  moss: {
    c1: [14, 21, 18],
    c2: [24, 96, 70],
    c3: [16, 185, 129],
    labelAccent: "text-[#10B981]",
  },
  graphite: {
    c1: [16, 16, 20],
    c2: [48, 44, 58],
    c3: [142, 134, 168],
    labelAccent: "text-[#CACAD2]",
  },
};

function drawFbmMarble(
  canvas: HTMLCanvasElement,
  palette: FolderPalette,
  seed: number,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const img = ctx.createImageData(w, h);
  const p = PALETTES[palette];

  const hash = (x: number, y: number) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + seed * 37.3) * 43758.5453;
    return s - Math.floor(s);
  };
  const noise = (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy);
    const b = hash(ix + 1, iy);
    const c = hash(ix, iy + 1);
    const d = hash(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  const fbm = (x: number, y: number) => {
    let v = 0;
    let a = 0.52;
    let f = 1;
    for (let i = 0; i < 4; i++) {
      v += a * noise(x * f, y * f);
      f *= 2.02;
      a *= 0.48;
    }
    return v;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const ny = y / h;
      const warp = fbm(nx * 2.6, ny * 2.6);
      const streak = Math.sin((nx * 3.1 + ny * 1.4 + warp * 2.2) * Math.PI) * 0.5 + 0.5;
      const mixA = Math.min(1, Math.max(0, warp * 1.15));
      const mixB = Math.pow(streak, 2.4) * 0.55;

      const r = p.c1[0] + (p.c2[0] - p.c1[0]) * mixA + (p.c3[0] - p.c2[0]) * mixB;
      const g = p.c1[1] + (p.c2[1] - p.c1[1]) * mixA + (p.c3[1] - p.c2[1]) * mixB;
      const b = p.c1[2] + (p.c2[2] - p.c1[2]) * mixA + (p.c3[2] - p.c2[2]) * mixB;

      const idx = (y * w + x) * 4;
      img.data[idx] = r;
      img.data[idx + 1] = g;
      img.data[idx + 2] = b;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * 3-Layer tactile frosted GlassFolder card:
 * 1) Procedural FBM marble/streak back panel
 * 2) Stacked paper file sheets that lift on hover & fan out interactively on open
 * 3) Bottom-hinged frosted glass front cover that tilts in 3D on cursor hover
 */
export function GlassFolder({
  title,
  subtitle,
  badgeText,
  palette,
  items,
  isOpen,
  onToggle,
  compact = false,
}: GlassFolderProps) {
  const artRef = useRef<HTMLCanvasElement>(null);
  const [hovered, setHovered] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  useEffect(() => {
    if (!artRef.current) return;
    let seed = 0;
    for (let i = 0; i < title.length; i++) seed += title.charCodeAt(i);
    drawFbmMarble(artRef.current, palette, seed);
  }, [palette, title]);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 8, ry: px * 10 });
  };

  const heightCls = compact ? "h-[138px]" : "h-[178px]";
  const theme = PALETTES[palette];

  return (
    <div
      className="perspective-folder relative select-none"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => {
        setHovered(false);
        setTilt({ rx: 0, ry: 0 });
      }}
      onPointerMove={handleMove}
    >
      <motion.div
        animate={{
          rotateX: isOpen ? 0 : tilt.rx,
          rotateY: isOpen ? 0 : tilt.ry,
          y: hovered && !isOpen ? -3 : 0,
        }}
        transition={{ type: "spring", stiffness: 280, damping: 24 }}
        className={`relative w-full ${heightCls} preserve-3d`}
      >
        {/* Top Folder Tab */}
        <div
          className="absolute -top-2.5 left-0 h-4 w-[40%] rounded-t-md border-t border-x border-[#35353E] bg-[#18181D]"
          aria-hidden="true"
        />

        {/* Layer 1: Procedural FBM Marble Back Panel */}
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          className="relative h-full w-full overflow-hidden rounded-xl border border-[#35353E] text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-[#F2F2F5]/60"
        >
          <canvas
            ref={artRef}
            width={160}
            height={110}
            className="h-full w-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C]/85 via-[#0A0A0C]/25 to-transparent" />
        </button>

        {/* Layer 2: Stacked Paper File Sheets (lift on hover / fan out on click) */}
        <div className="pointer-events-none absolute inset-x-3 top-2 bottom-4 z-10">
          {items.slice(0, 3).map((item, idx) => {
            const liftY = isOpen
              ? -24 - idx * 32
              : hovered
                ? -10 - idx * 5
                : idx * 3;
            const rot = isOpen
              ? (idx - 1) * 2.5
              : hovered
                ? (idx - 1) * 1.4
                : 0;
            return (
              <div
                key={item.id}
                onClick={(e) => {
                  if (!isOpen) return;
                  e.stopPropagation();
                  item.onClick();
                }}
                style={{
                  transform: `translateY(${liftY}px) rotate(${rot}deg)`,
                  zIndex: isOpen ? 30 - idx : 10 - idx,
                  transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className={`absolute inset-x-0 top-0 rounded-lg border px-2.5 py-2 shadow-lg ${
                  isOpen
                    ? "pointer-events-auto cursor-pointer border-[#35353E] bg-[#191920] hover:border-[#F2F2F5]/60 hover:bg-[#22222A]"
                    : "border-white/15 bg-[#E7E7EC]/90 text-[#0A0A0C]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`truncate text-[11px] font-semibold ${
                      isOpen ? "text-[#F2F2F5]" : "text-[#0A0A0C]"
                    }`}
                  >
                    {item.title}
                  </span>
                  <span
                    className={`shrink-0 font-mono text-[9.5px] ${
                      isOpen ? item.statusColor ?? "text-[#8C8C96]" : "text-[#4B4B56]"
                    }`}
                  >
                    {item.meta}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Layer 3: Bottom-Hinged Frosted Glass Front Panel */}
        <button
          type="button"
          onClick={onToggle}
          style={{
            transformOrigin: "bottom center",
            transform: isOpen
              ? "rotateX(-34deg)"
              : hovered
                ? "rotateX(-14deg)"
                : "rotateX(0deg)",
            transition: "transform 300ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className="absolute inset-x-0 bottom-0 z-20 flex h-[74%] flex-col justify-between rounded-xl border border-white/[0.14] bg-[#131317]/78 p-3.5 text-left backdrop-blur-xl shadow-[0_-4px_20px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] focus:outline-none"
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`font-mono text-[10px] font-semibold tracking-wider uppercase ${theme.labelAccent}`}>
              {badgeText}
            </span>
            <span className="font-mono text-[10px] text-[#8C8C96]">
              {isOpen ? "OPEN" : `${items.length} FILES`}
            </span>
          </div>

          <div>
            <h3 className="font-display text-sm sm:text-[15px] font-bold tracking-tight text-[#F2F2F5] truncate">
              {title}
            </h3>
            <p className="mt-0.5 text-[11px] text-[#8C8C96] truncate">
              {subtitle}
            </p>
          </div>
        </button>
      </motion.div>
    </div>
  );
}

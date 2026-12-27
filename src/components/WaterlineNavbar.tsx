import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

export interface WaterlineTab {
  path: string;
  label: string;
  icon: LucideIcon;
}

interface WaterlineNavbarProps {
  tabs: WaterlineTab[];
  activePath: string;
  onSelect: (path: string) => void;
}

interface SplashDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
}

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Clear deep-water metaball shader with premultiplied alpha output
const FRAG_SRC = `
precision mediump float;
varying vec2 v_uv;
uniform vec2 u_res;
uniform float u_time;
uniform vec4 u_dropA;   // active pill: x, y, halfW, halfH in px
uniform vec4 u_dropB;   // trailing droplet x, y, r, active
uniform vec4 u_dropC;   // micro droplet x, y, r, active
uniform vec4 u_hover;   // x, y, radius, presence (0..1)
uniform vec3 u_ripple1; // x, y, progress (0..1)
uniform vec3 u_ripple2; // x, y, progress (0..1)

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

void main() {
  vec2 px = vec2(v_uv.x * u_res.x, (1.0 - v_uv.y) * u_res.y);

  // Subtle ambient water caustic shimmer inside the trough
  float wave1 = sin(px.x * 0.055 + u_time * 1.9 + sin(px.y * 0.14 - u_time * 1.2));
  float wave2 = sin(px.x * 0.09 - u_time * 1.35 + px.y * 0.09);
  float caustic = smoothstep(0.35, 1.0, (wave1 + wave2) * 0.5) * 0.11;

  // Base ambient water surface tint (subtle, transparent)
  vec3 waterBase = mix(vec3(0.03, 0.24, 0.38), vec3(0.14, 0.68, 0.94), caustic * 2.6 + (1.0 - px.y / max(1.0, u_res.y)) * 0.25);
  float outAlpha = 0.06 + caustic * 0.45;
  vec3 outCol = waterBase * outAlpha;

  // Organic rippling active water droplet + metaball trailing drops + hover lens
  float wobble = sin(px.x * 0.09 + u_time * 3.4) * 0.7;
  float dMain = sdRoundBox(px - u_dropA.xy + vec2(0.0, wobble * 0.3), u_dropA.zw, min(u_dropA.z, u_dropA.w));
  float field = dMain;

  if (u_dropB.w > 0.01) {
    float dB = length(px - u_dropB.xy) - u_dropB.z;
    field = smin(field, dB, 14.0);
  }
  if (u_dropC.w > 0.01) {
    float dC = length(px - u_dropC.xy) - u_dropC.z;
    field = smin(field, dC, 10.0);
  }
  if (u_hover.w > 0.01) {
    float dH = length(px - u_hover.xy) - u_hover.z * u_hover.w;
    field = smin(field, dH, 16.0);
  }

  float bodyAlpha = smoothstep(1.2, -1.2, field);
  float meniscus = smoothstep(3.0, 0.0, abs(field)) * bodyAlpha;
  float topSheen = smoothstep(u_res.y * 0.72, u_res.y * 0.06, px.y);

  // Translucent aqua water capsule with crisp cyan meniscus & white specular glint
  vec3 dropColor = mix(vec3(0.06, 0.46, 0.72), vec3(0.28, 0.80, 0.98), topSheen);
  float dropA = bodyAlpha * 0.36;
  outCol = dropColor * dropA + outCol * (1.0 - dropA);
  outAlpha = dropA + outAlpha * (1.0 - dropA);

  vec3 rimColor = mix(vec3(0.35, 0.85, 1.0), vec3(0.92, 0.98, 1.0), topSheen * 0.8);
  float rimA = meniscus * 0.58;
  outCol = rimColor * rimA + outCol * (1.0 - rimA);
  outAlpha = rimA + outAlpha * (1.0 - rimA);

  // Cursor lens bright specular highlight
  if (u_hover.w > 0.01) {
    float hd = length(px - u_hover.xy);
    float lensGlow = smoothstep(56.0, 0.0, hd) * 0.24 * u_hover.w;
    vec3 lensCol = vec3(0.45, 0.88, 1.0);
    outCol += lensCol * lensGlow;
    outAlpha = min(0.92, outAlpha + lensGlow * 0.75);
  }

  // Dual expanding concentric water splash ripples on click
  if (u_ripple1.z > 0.0 && u_ripple1.z < 1.0) {
    float rd1 = abs(length(px - u_ripple1.xy) - u_ripple1.z * 115.0);
    float ring1 = smoothstep(4.2, 0.0, rd1) * (1.0 - u_ripple1.z) * 0.65;
    outCol += vec3(0.62, 0.93, 1.0) * ring1;
    outAlpha = min(0.95, outAlpha + ring1 * 0.85);
  }
  if (u_ripple2.z > 0.0 && u_ripple2.z < 1.0) {
    float rd2 = abs(length(px - u_ripple2.xy) - u_ripple2.z * 78.0);
    float ring2 = smoothstep(3.0, 0.0, rd2) * (1.0 - u_ripple2.z) * 0.5;
    outCol += vec3(0.85, 0.98, 1.0) * ring2;
    outAlpha = min(0.95, outAlpha + ring2 * 0.7);
  }

  // CRITICAL: WebGL default canvas expects premultiplied alpha (rgb already multiplied by alpha)
  outAlpha = clamp(outAlpha, 0.0, 0.92);
  gl_FragColor = vec4(min(outCol, vec3(outAlpha)), outAlpha);
}
`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function WaterlineNavbar({
  tabs,
  activePath,
  onSelect,
}: WaterlineNavbarProps) {
  const navRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const splashCanvasRef = useRef<HTMLCanvasElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const activePathRef = useRef(activePath);
  const [webglReady, setWebglReady] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [fallbackRect, setFallbackRect] = useState({ left: 0, width: 80 });

  useEffect(() => {
    activePathRef.current = activePath;
  }, [activePath]);

  // Splash droplet particles rendered on an unclipped overlay canvas so droplets fly outside the bar
  const splashesRef = useRef<SplashDrop[]>([]);

  const physRef = useRef({
    x: 44,
    vx: 0,
    w: 76,
    targetX: 44,
    targetW: 76,
    y: 22,
    h: 32,
    bX: 44,
    bVx: 0,
    bActive: 0,
    cX: 44,
    cVx: 0,
    cActive: 0,
    hoverX: -100,
    hoverY: -100,
    smoothHoverX: -100,
    smoothHoverY: -100,
    hoverPresence: 0,
    hoverTarget: 0,
    ripple1X: -100,
    ripple1Y: -100,
    ripple1T: 1,
    ripple2X: -100,
    ripple2Y: -100,
    ripple2T: 1,
  });

  const syncTarget = (triggerSplit = false) => {
    const navEl = navRef.current;
    const btnEl = btnRefs.current[activePath];
    if (!navEl || !btnEl) return;
    const nRect = navEl.getBoundingClientRect();
    const bRect = btnEl.getBoundingClientRect();
    const centerX = bRect.left - nRect.left + bRect.width / 2;
    const dist = Math.abs(centerX - physRef.current.targetX);

    if (triggerSplit && dist > 30) {
      physRef.current.bX = physRef.current.x;
      physRef.current.bActive = 1;
      physRef.current.cX = physRef.current.x;
      physRef.current.cActive = dist > 95 ? 1 : 0;
    }

    physRef.current.targetX = centerX;
    physRef.current.targetW = bRect.width;
    physRef.current.y = nRect.height / 2;
    physRef.current.h = bRect.height;

    setFallbackRect({
      left: bRect.left - nRect.left,
      width: bRect.width,
    });
  };

  useLayoutEffect(() => {
    syncTarget(true);
  }, [activePath, isHovered]);

  useEffect(() => {
    const onResize = () => syncTarget(false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [activePath]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const splashCanvas = splashCanvasRef.current;
    const nav = navRef.current;
    if (!canvas || !nav) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
    });
    if (!gl) {
      setWebglReady(false);
      return;
    }
    const vs = compile(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      setWebglReady(false);
      return;
    }
    const prog = gl.createProgram();
    if (!prog) {
      setWebglReady(false);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setWebglReady(false);
      return;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const aPos = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "u_res");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const uDropA = gl.getUniformLocation(prog, "u_dropA");
    const uDropB = gl.getUniformLocation(prog, "u_dropB");
    const uDropC = gl.getUniformLocation(prog, "u_dropC");
    const uHover = gl.getUniformLocation(prog, "u_hover");
    const uRipple1 = gl.getUniformLocation(prog, "u_ripple1");
    const uRipple2 = gl.getUniformLocation(prog, "u_ripple2");

    const splashCtx = splashCanvas?.getContext("2d") ?? null;
    const padX = 48;
    const padY = 48;

    let rafId = 0;
    const t0 = performance.now();

    const step = (now: number) => {
      const rect = nav.getBoundingClientRect();
      const lw = Math.max(1, nav.offsetWidth);
      const lh = Math.max(1, nav.offsetHeight);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = Math.max(1, Math.round(lw * dpr));
      const ch = Math.max(1, Math.round(lh * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      const p = physRef.current;
      // Continuously keep target geometry synced with active tab during hover expand animation
      const activeBtn = btnRefs.current[activePathRef.current];
      if (activeBtn) {
        const bRect = activeBtn.getBoundingClientRect();
        const scaleX = rect.width > 0 ? nav.offsetWidth / rect.width : 1;
        const scaleY = rect.height > 0 ? nav.offsetHeight / rect.height : 1;
        p.targetX = (bRect.left - rect.left + bRect.width / 2) * scaleX;
        p.targetW = bRect.width * scaleX;
        p.y = (bRect.top - rect.top + bRect.height / 2) * scaleY;
        p.h = bRect.height * scaleY;
      }

      // Snappy liquid spring toward active tab
      p.vx = (p.vx + (p.targetX - p.x) * 0.2) * 0.72;
      p.x += p.vx;
      p.w += (p.targetW - p.w) * 0.22;

      const stretch = Math.min(24, Math.abs(p.vx) * 1.2);

      // Trailing droplets
      p.bVx = (p.bVx + (p.x - p.bX) * 0.11) * 0.75;
      p.bX += p.bVx;
      p.bActive = Math.max(0, p.bActive - 0.025);

      p.cVx = (p.cVx + (p.bX - p.cX) * 0.085) * 0.78;
      p.cX += p.cVx;
      p.cActive = Math.max(0, p.cActive - 0.022);

      // Responsive hover droplet following cursor
      p.hoverPresence += (p.hoverTarget - p.hoverPresence) * 0.16;
      if (p.hoverTarget > 0) {
        if (p.smoothHoverX < -50) {
          p.smoothHoverX = p.hoverX;
          p.smoothHoverY = p.hoverY;
        } else {
          p.smoothHoverX += (p.hoverX - p.smoothHoverX) * 0.34;
          p.smoothHoverY += (p.hoverY - p.smoothHoverY) * 0.34;
        }
      }

      if (p.ripple1T < 1) p.ripple1T = Math.min(1, p.ripple1T + 0.032);
      if (p.ripple2T < 1) p.ripple2T = Math.min(1, p.ripple2T + 0.024);

      gl.viewport(0, 0, cw, ch);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.uniform2f(uRes, lw, lh);
      gl.uniform1f(uTime, (now - t0) / 1000);
      gl.uniform4f(
        uDropA,
        p.x,
        p.y,
        p.w * 0.5 + stretch * 0.45 + p.hoverPresence * 2.5,
        p.h * 0.5 - stretch * 0.05 + p.hoverPresence * 1.5,
      );
      gl.uniform4f(uDropB, p.bX, p.y, 12.0 * p.bActive, p.bActive);
      gl.uniform4f(uDropC, p.cX, p.y, 8.0 * p.cActive, p.cActive);
      gl.uniform4f(uHover, p.smoothHoverX, p.smoothHoverY, 17.0, p.hoverPresence);
      gl.uniform3f(uRipple1, p.ripple1X, p.ripple1Y, p.ripple1T);
      gl.uniform3f(uRipple2, p.ripple2X, p.ripple2Y, p.ripple2T);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // Update & draw flying water splash droplets on unclipped overlay canvas
      if (splashCanvas && splashCtx) {
        const sw = Math.max(1, Math.round((lw + padX * 2) * dpr));
        const sh = Math.max(1, Math.round((lh + padY * 2) * dpr));
        if (splashCanvas.width !== sw || splashCanvas.height !== sh) {
          splashCanvas.width = sw;
          splashCanvas.height = sh;
        }
        splashCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        splashCtx.clearRect(0, 0, lw + padX * 2, lh + padY * 2);

        const drops = splashesRef.current;
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.life += 1;
          if (d.life >= d.maxLife) {
            drops.splice(i, 1);
            continue;
          }
          d.x += d.vx;
          d.y += d.vy;
          d.vy += 0.24; // gravity
          d.vx *= 0.965;
          const alpha = 1 - d.life / d.maxLife;
          const radius = d.r * (0.45 + 0.55 * alpha);

          const gx = d.x + padX;
          const gy = d.y + padY;

          splashCtx.beginPath();
          splashCtx.arc(gx, gy, radius, 0, Math.PI * 2);
          splashCtx.fillStyle = `rgba(125, 211, 252, ${alpha * 0.92})`;
          splashCtx.fill();

          // Tiny glossy specular highlight on each flying droplet
          splashCtx.beginPath();
          splashCtx.arc(gx - radius * 0.28, gy - radius * 0.28, radius * 0.36, 0, Math.PI * 2);
          splashCtx.fillStyle = `rgba(240, 249, 255, ${alpha * 0.95})`;
          splashCtx.fill();
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const nav = navRef.current;
    if (!nav) return;
    const r = nav.getBoundingClientRect();
    const scaleX = r.width > 0 ? nav.offsetWidth / r.width : 1;
    const scaleY = r.height > 0 ? nav.offsetHeight / r.height : 1;
    physRef.current.hoverX = (e.clientX - r.left) * scaleX;
    physRef.current.hoverY = (e.clientY - r.top) * scaleY;
    physRef.current.hoverTarget = 1;
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsHovered(true);
    handlePointerMove(e);
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    physRef.current.hoverTarget = 0;
  };

  const triggerSplash = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nav = navRef.current;
    if (!nav) return;
    const r = nav.getBoundingClientRect();
    const scaleX = r.width > 0 ? nav.offsetWidth / r.width : 1;
    const scaleY = r.height > 0 ? nav.offsetHeight / r.height : 1;
    const cx = (e.clientX - r.left) * scaleX;
    const cy = (e.clientY - r.top) * scaleY;

    // Dual expanding WebGL ripple rings
    physRef.current.ripple1X = cx;
    physRef.current.ripple1Y = cy;
    physRef.current.ripple1T = 0.01;
    physRef.current.ripple2X = cx;
    physRef.current.ripple2Y = cy;
    physRef.current.ripple2T = -0.18;

    // Burst 11 flying water splash droplets upward & outward
    for (let i = 0; i < 11; i++) {
      const spread = (i / 10 - 0.5) * 2.2 + (Math.random() - 0.5) * 0.35;
      const speed = 2.4 + Math.random() * 3.1;
      splashesRef.current.push({
        x: cx + (Math.random() - 0.5) * 10,
        y: cy + (Math.random() - 0.5) * 6,
        vx: Math.sin(spread) * speed * 1.15,
        vy: -Math.abs(Math.cos(spread)) * speed - 0.9 - Math.random() * 1.4,
        r: 2.0 + Math.random() * 2.6,
        life: 0,
        maxLife: 24 + Math.floor(Math.random() * 16),
      });
    }
  };

  return (
    <div className="relative inline-flex items-center overflow-visible">
      {/* Unclipped flying water splash droplets overlay */}
      <canvas
        ref={splashCanvasRef}
        style={{
          left: -48,
          top: -48,
          width: "calc(100% + 96px)",
          height: "calc(100% + 96px)",
        }}
        className="pointer-events-none absolute z-30"
        aria-hidden="true"
      />

      <motion.div
        ref={navRef}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        animate={{
          scale: isHovered ? 1.055 : 1,
          paddingLeft: isHovered ? 8 : 4,
          paddingRight: isHovered ? 8 : 4,
          paddingTop: isHovered ? 6 : 4,
          paddingBottom: isHovered ? 6 : 4,
        }}
        transition={{ type: "spring", stiffness: 360, damping: 24 }}
        className={`relative inline-flex items-center rounded-full border backdrop-blur-xl overflow-hidden transition-[border-color,box-shadow] duration-300 ${
          isHovered
            ? "border-[#38BDF8]/55 bg-[#071824]/82 shadow-[0_14px_40px_-10px_rgba(14,165,233,0.42),inset_0_1px_0_rgba(186,230,253,0.3)]"
            : "border-[#38BDF8]/25 bg-[#07131C]/78 shadow-[0_12px_34px_-14px_rgba(2,132,199,0.28),inset_0_1px_0_rgba(186,230,253,0.16)]"
        }`}
      >
        {/* WebGL Liquid Water Canvas */}
        {webglReady ? (
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          />
        ) : (
          <motion.div
            animate={{ x: fallbackRect.left, width: fallbackRect.width }}
            transition={{ type: "spring", stiffness: 380, damping: 26 }}
            className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-[#38BDF8]/25 border border-[#7DD3FC]/45"
          />
        )}

        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activePath === tab.path;
          return (
            <button
              key={tab.path}
              ref={(el) => {
                btnRefs.current[tab.path] = el;
              }}
              type="button"
              onClick={(e) => {
                triggerSplash(e);
                onSelect(tab.path);
              }}
              className={`relative z-10 inline-flex items-center gap-1.5 rounded-full px-3 sm:px-3.5 py-1.5 text-xs font-medium transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? "text-[#F0F9FF] drop-shadow-[0_1px_4px_rgba(2,132,199,0.45)]"
                  : "text-[#8FAEC2] hover:text-[#E0F2FE]"
              }`}
            >
              <motion.span
                animate={
                  active
                    ? { scale: 1.1, y: -0.5 }
                    : isHovered
                      ? { scale: 1.03, y: 0 }
                      : { scale: 1, y: 0 }
                }
                transition={{ type: "spring", stiffness: 420, damping: 22 }}
                className="inline-flex"
              >
                <Icon
                  className={`h-3.5 w-3.5 transition-colors ${
                    active ? "text-[#E0F2FE]" : "text-[#7DA4BD]"
                  }`}
                />
              </motion.span>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </motion.div>
    </div>
  );
}

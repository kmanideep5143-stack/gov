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

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Metaball liquid water drop + splitting physics droplets + pointer hover/click ripples
const FRAG_SRC = `
precision mediump float;
varying vec2 v_uv;
uniform vec2 u_res;
uniform float u_time;
uniform vec4 u_dropA; // x, y, halfW, halfH in px
uniform vec4 u_dropB; // trailing droplet x, y, r, active
uniform vec4 u_dropC; // micro droplet x, y, r, active
uniform vec3 u_ripple; // x, y, progress (0..1)
uniform vec2 u_hover; // x, y in px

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

  // Subtle organic liquid wobble
  float wobble = sin(px.x * 0.08 + u_time * 3.1) * 0.45;
  float dMain = sdRoundBox(px - u_dropA.xy + vec2(0.0, wobble * 0.25), u_dropA.zw, min(u_dropA.z, u_dropA.w));

  float field = dMain;
  if (u_dropB.w > 0.01) {
    float dB = length(px - u_dropB.xy) - u_dropB.z;
    field = smin(field, dB, 14.0);
  }
  if (u_dropC.w > 0.01) {
    float dC = length(px - u_dropC.xy) - u_dropC.z;
    field = smin(field, dC, 10.0);
  }

  // Smooth meniscus alpha
  float bodyAlpha = smoothstep(1.2, -1.2, field);
  float meniscus = smoothstep(3.5, 0.0, abs(field)) * bodyAlpha;

  // Translucent smoked obsidian liquid pill with specular top edge
  float topSheen = smoothstep(u_res.y * 0.85, u_res.y * 0.1, px.y);
  vec3 liquidCol = mix(vec3(0.86, 0.88, 0.94), vec3(1.0, 1.0, 1.0), topSheen * 0.55);

  float outAlpha = bodyAlpha * 0.13 + meniscus * 0.24;

  // Hover sheen inside navbar
  if (u_hover.x > 0.0) {
    float hd = length(px - u_hover);
    float hoverGlow = smoothstep(78.0, 0.0, hd) * 0.065;
    outAlpha += hoverGlow;
  }

  // Expanding ripple ring on click
  if (u_ripple.z > 0.0 && u_ripple.z < 1.0) {
    float rd = abs(length(px - u_ripple.xy) - u_ripple.z * 96.0);
    float ring = smoothstep(4.0, 0.0, rd) * (1.0 - u_ripple.z) * 0.32;
    outAlpha += ring;
    liquidCol = mix(liquidCol, vec3(0.22, 0.74, 0.97), ring * 0.7);
  }

  gl_FragColor = vec4(liquidCol, clamp(outAlpha, 0.0, 0.45));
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
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [webglReady, setWebglReady] = useState(true);
  const [fallbackRect, setFallbackRect] = useState({ left: 0, width: 80 });

  // Physics state stored in refs for zero React re-render overhead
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
    rippleX: -100,
    rippleY: -100,
    rippleT: 1,
    hoverX: -100,
    hoverY: -100,
  });

  const syncTarget = (triggerSplit = false) => {
    const navEl = navRef.current;
    const btnEl = btnRefs.current[activePath];
    if (!navEl || !btnEl) return;
    const nRect = navEl.getBoundingClientRect();
    const bRect = btnEl.getBoundingClientRect();
    const centerX = bRect.left - nRect.left + bRect.width / 2;
    const dist = Math.abs(centerX - physRef.current.targetX);

    if (triggerSplit && dist > 35) {
      physRef.current.bX = physRef.current.x;
      physRef.current.bActive = 1;
      physRef.current.cX = physRef.current.x;
      physRef.current.cActive = dist > 110 ? 1 : 0;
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
  }, [activePath]);

  useEffect(() => {
    const onResize = () => syncTarget(false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [activePath]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const nav = navRef.current;
    if (!canvas || !nav) return;

    const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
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
    const uRipple = gl.getUniformLocation(prog, "u_ripple");
    const uHover = gl.getUniformLocation(prog, "u_hover");

    let rafId = 0;
    const t0 = performance.now();

    const step = (now: number) => {
      const rect = nav.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = Math.max(1, Math.round(rect.width * dpr));
      const ch = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      const p = physRef.current;
      // Spring main liquid drop
      const k = 0.16;
      const damp = 0.72;
      p.vx = (p.vx + (p.targetX - p.x) * k) * damp;
      p.x += p.vx;
      p.w += (p.targetW - p.w) * 0.18;

      // Velocity-driven stretch across tabs
      const stretch = Math.min(22, Math.abs(p.vx) * 1.15);

      // Trailing physics droplets B & C
      p.bVx = (p.bVx + (p.x - p.bX) * 0.095) * 0.76;
      p.bX += p.bVx;
      p.bActive = Math.max(0, p.bActive - 0.025);

      p.cVx = (p.cVx + (p.bX - p.cX) * 0.075) * 0.78;
      p.cX += p.cVx;
      p.cActive = Math.max(0, p.cActive - 0.02);

      if (p.rippleT < 1) {
        p.rippleT = Math.min(1, p.rippleT + 0.028);
      }

      gl.viewport(0, 0, cw, ch);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.uniform2f(uRes, rect.width, rect.height);
      gl.uniform1f(uTime, (now - t0) / 1000);
      gl.uniform4f(uDropA, p.x, p.y, p.w * 0.5 + stretch * 0.5, p.h * 0.5 - stretch * 0.06);
      gl.uniform4f(uDropB, p.bX, p.y, 11.5 * p.bActive, p.bActive);
      gl.uniform4f(uDropC, p.cX, p.y, 7.5 * p.cActive, p.cActive);
      gl.uniform3f(uRipple, p.rippleX, p.rippleY, p.rippleT);
      gl.uniform2f(uHover, p.hoverX, p.hoverY);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = navRef.current?.getBoundingClientRect();
    if (!r) return;
    physRef.current.hoverX = e.clientX - r.left;
    physRef.current.hoverY = e.clientY - r.top;
  };

  const handlePointerLeave = () => {
    physRef.current.hoverX = -100;
    physRef.current.hoverY = -100;
  };

  const triggerRipple = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = navRef.current?.getBoundingClientRect();
    if (!r) return;
    physRef.current.rippleX = e.clientX - r.left;
    physRef.current.rippleY = e.clientY - r.top;
    physRef.current.rippleT = 0.01;
  };

  return (
    <div
      ref={navRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative inline-flex items-center rounded-full border border-[#25252B] bg-[#111114]/75 p-1 backdrop-blur-md shadow-[0_12px_36px_-14px_rgba(0,0,0,0.85)] overflow-hidden"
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
          transition={{ type: "spring", stiffness: 360, damping: 28 }}
          className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-white/[0.12] border border-white/[0.15]"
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
              triggerRipple(e);
              onSelect(tab.path);
            }}
            className={`relative z-10 inline-flex items-center gap-1.5 rounded-full px-3 sm:px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              active
                ? "text-[#F2F2F5]"
                : "text-[#8C8C96] hover:text-[#CACAD2]"
            }`}
          >
            <motion.span
              animate={active ? { scale: 1.08, y: -0.5 } : { scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 24 }}
              className="inline-flex"
            >
              <Icon
                className={`h-3.5 w-3.5 transition-colors ${
                  active ? "text-[#F2F2F5]" : "text-[#8C8C96]"
                }`}
              />
            </motion.span>
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

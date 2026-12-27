import React, { useEffect, useRef, useState } from "react";

export type OrbMood = "neutral" | "running" | "completed" | "alert";

interface LiveOrbProps {
  mood?: OrbMood;
  size?: number;
  label?: string;
  className?: string;
}

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Adaptive mood FBM spherical shader with Fresnel glass rim and glossy pearl highlight
const FRAG_SRC = `
precision mediump float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_mouse;
uniform vec3 u_colorA;
uniform vec3 u_colorB;
uniform float u_energy;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.05;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 p = v_uv * 2.0 - 1.0;
  float r2 = dot(p, p);
  if (r2 > 1.0) {
    float edgeGlow = smoothstep(1.38, 0.96, r2) * 0.14;
    vec3 glowCol = mix(u_colorA, u_colorB, 0.5);
    gl_FragColor = vec4(glowCol * edgeGlow, edgeGlow);
    return;
  }

  float z = sqrt(max(0.0, 1.0 - r2));
  vec3 normal = normalize(vec3(p, z));

  // Subtle flowing FBM ink wash across sphere surface
  float speed = 0.35 + u_energy * 0.75;
  vec2 flow = p * 2.1 + vec2(u_time * speed * 0.45, -u_time * speed * 0.3) + u_mouse * 0.35;
  float n1 = fbm(flow);
  float n2 = fbm(flow * 1.45 - vec2(u_time * 0.25, n1 * 1.2));

  vec3 obsidian = vec3(0.06, 0.065, 0.085);
  vec3 base = mix(obsidian, u_colorA, smoothstep(0.28, 0.82, n1) * (0.48 + u_energy * 0.32));
  base = mix(base, u_colorB, smoothstep(0.45, 0.88, n2) * (0.42 + u_energy * 0.25));

  // Crisp studio lighting + Fresnel rim
  vec3 lightDir = normalize(vec3(-0.35 + u_mouse.x * 0.4, 0.55 - u_mouse.y * 0.4, 0.85));
  float diff = max(dot(normal, lightDir), 0.0);
  float fresnel = pow(1.0 - z, 2.8);
  vec3 rimColor = mix(vec3(0.95, 0.95, 0.98), u_colorB, 0.45);

  vec3 specDir = normalize(lightDir + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(normal, specDir), 0.0), 42.0) * 0.55;

  vec3 col = base * (0.52 + 0.55 * diff) + rimColor * fresnel * (0.68 + u_energy * 0.28) + vec3(1.0) * spec;
  float alpha = smoothstep(1.0, 0.96, r2);
  gl_FragColor = vec4(col * alpha, alpha);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string) {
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

const MOOD_COLORS: Record<
  OrbMood,
  { a: [number, number, number]; b: [number, number, number]; energy: number; rim: string; ringCss: string }
> = {
  neutral: {
    a: [0.22, 0.74, 0.97], // Sky
    b: [0.78, 0.84, 0.94], // Pearl Silver
    energy: 0.22,
    rim: "rgba(56, 189, 248, 0.22)",
    ringCss: "border-[#38BDF8]/30",
  },
  running: {
    a: [0.08, 0.58, 0.95], // Electric Sky
    b: [0.22, 0.88, 0.84], // Cyan Surge
    energy: 0.95,
    rim: "rgba(56, 189, 248, 0.48)",
    ringCss: "border-[#38BDF8]/60",
  },
  completed: {
    a: [0.06, 0.73, 0.51], // Emerald
    b: [0.45, 0.95, 0.75], // Soft Mint
    energy: 0.55,
    rim: "rgba(16, 185, 129, 0.36)",
    ringCss: "border-[#10B981]/50",
  },
  alert: {
    a: [0.96, 0.62, 0.04], // Amber
    b: [0.98, 0.78, 0.38], // Warm Gold
    energy: 0.62,
    rim: "rgba(245, 158, 11, 0.36)",
    ringCss: "border-[#F59E0B]/50",
  },
};

export type OrbExpression = "happy" | "calm" | "sad";

const IDLE_CALM_MS = 15_000; // 15 seconds idle -> normal (neutral)
const IDLE_SAD_MS = 60_000;  // 1 minute idle -> sad

export function LiveOrb({
  mood = "neutral",
  size = 180,
  label,
  className = "",
}: LiveOrbProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const faceGroupRef = useRef<SVGGElement>(null);
  const orbParallaxRef = useRef<HTMLDivElement>(null);
  const [webglOk, setWebglOk] = useState(true);
  const [blinking, setBlinking] = useState(false);
  const [expression, setExpression] = useState<OrbExpression>("calm");

  const targetMouseRef = useRef({ x: 0, y: 0 });
  const smoothMouseRef = useRef({ x: 0, y: 0 });
  const moodRef = useRef<OrbMood>(mood);
  const exprRef = useRef<OrbExpression>("calm");
  const calmTimerRef = useRef<number>(0);
  const sadTimerRef = useRef<number>(0);

  useEffect(() => {
    exprRef.current = expression;
  }, [expression]);

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  // Natural blinking cycle
  useEffect(() => {
    let active = true;
    let timer = 0;
    const schedule = () => {
      const delay = 2800 + Math.random() * 2600;
      timer = window.setTimeout(() => {
        if (!active) return;
        setBlinking(true);
        window.setTimeout(() => {
          if (!active) return;
          setBlinking(false);
          schedule();
        }, 145);
      }, delay);
    };
    schedule();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  // Fast cursor tracking + smile on move, normal after 15s, sad after 1 min
  useEffect(() => {
    const scheduleIdle = () => {
      window.clearTimeout(calmTimerRef.current);
      window.clearTimeout(sadTimerRef.current);
      calmTimerRef.current = window.setTimeout(() => {
        setExpression("calm");
      }, IDLE_CALM_MS);
      sadTimerRef.current = window.setTimeout(() => {
        setExpression("sad");
        targetMouseRef.current = { x: 0, y: 0.3 };
      }, IDLE_SAD_MS);
    };

    scheduleIdle();

    const onMove = (e: PointerEvent) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      // Shorter radius makes the orb look immediately right toward your cursor
      const dx = (e.clientX - cx) / 160;
      const dy = (e.clientY - cy) / 160;
      const mag = Math.hypot(dx, dy);
      const clamped = mag > 1 ? { x: dx / mag, y: dy / mag } : { x: dx, y: dy };
      targetMouseRef.current = clamped;
      if (exprRef.current !== "happy") {
        setExpression("happy");
      }
      scheduleIdle();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.clearTimeout(calmTimerRef.current);
      window.clearTimeout(sadTimerRef.current);
    };
  }, []);

  // WebGL shader loop with graceful SVG/CSS fallback
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
    if (!gl) {
      setWebglOk(false);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      setWebglOk(false);
      return;
    }

    const prog = gl.createProgram();
    if (!prog) {
      setWebglOk(false);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setWebglOk(false);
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

    const uTime = gl.getUniformLocation(prog, "u_time");
    const uMouse = gl.getUniformLocation(prog, "u_mouse");
    const uColorA = gl.getUniformLocation(prog, "u_colorA");
    const uColorB = gl.getUniformLocation(prog, "u_colorB");
    const uEnergy = gl.getUniformLocation(prog, "u_energy");

    const currA = [...MOOD_COLORS[moodRef.current].a];
    const currB = [...MOOD_COLORS[moodRef.current].b];
    let currEnergy = MOOD_COLORS[moodRef.current].energy;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const t = prefersReduced ? 0.5 : (now - start) / 1000;
      const isIdleSad = moodRef.current === "neutral" && exprRef.current === "sad";
      const target = MOOD_COLORS[moodRef.current];
      const goalA = isIdleSad ? [0.32, 0.42, 0.62] : target.a;
      const goalB = isIdleSad ? [0.56, 0.62, 0.74] : target.b;
      const goalEnergy = isIdleSad ? 0.12 : target.energy;
      for (let i = 0; i < 3; i++) {
        currA[i] += (goalA[i] - currA[i]) * 0.04;
        currB[i] += (goalB[i] - currB[i]) * 0.04;
      }
      currEnergy += (goalEnergy - currEnergy) * 0.04;

      // Snappy cursor lock so the orb and face keep pace with fast pointer moves
      const followRate = isIdleSad ? 0.06 : 0.42;
      smoothMouseRef.current.x +=
        (targetMouseRef.current.x - smoothMouseRef.current.x) * followRate;
      smoothMouseRef.current.y +=
        (targetMouseRef.current.y - smoothMouseRef.current.y) * followRate;

      // Drive SVG face group & subtle orb tilt directly at 60fps (no React re-render lag)
      if (faceGroupRef.current) {
        const fx = smoothMouseRef.current.x * 16;
        const fy = smoothMouseRef.current.y * 13;
        faceGroupRef.current.style.transform = `translate(${fx.toFixed(2)}px, ${fy.toFixed(2)}px)`;
      }
      if (orbParallaxRef.current) {
        const ox = smoothMouseRef.current.x * 6;
        const oy = smoothMouseRef.current.y * 5;
        orbParallaxRef.current.style.transform = `translate(${ox.toFixed(2)}px, ${oy.toFixed(2)}px)`;
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.uniform1f(uTime, t);
      gl.uniform2f(uMouse, smoothMouseRef.current.x, -smoothMouseRef.current.y);
      gl.uniform3f(uColorA, currA[0], currA[1], currA[2]);
      gl.uniform3f(uColorB, currB[0], currB[1], currB[2]);
      gl.uniform1f(uEnergy, currEnergy);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const eyeScaleY = blinking ? 0.12 : 1;
  const moodTheme = MOOD_COLORS[mood];
  const dpr = Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);

  // Derive cohesive brow + mouth face state from live mood & cursor activity
  const effectiveFace: "completed" | "alert" | "happy" | "calm" | "sad" =
    mood === "completed"
      ? "completed"
      : mood === "alert"
        ? "alert"
        : mood === "running"
          ? "calm"
          : expression;

  const browPaths: Record<typeof effectiveFace, { left: string; right: string }> = {
    completed: { left: "M34 40 Q44 31 54 40", right: "M66 40 Q76 31 86 40" },
    happy: { left: "M34 41 Q44 33 54 40", right: "M66 40 Q76 33 86 41" },
    calm: { left: "M35 42 Q44 42 53 42", right: "M67 42 Q76 42 85 42" },
    sad: { left: "M34 46 Q44 43 54 36", right: "M66 36 Q76 43 86 46" },
    alert: { left: "M34 39 Q44 42 53 45", right: "M67 45 Q76 42 86 39" },
  };

  const mouthPaths: Record<typeof effectiveFace, string> = {
    completed: "M44 74 Q60 91 76 74",
    happy: "M46 75 Q60 88 74 75",
    calm: "M49 78 Q60 78 71 78",
    sad: "M46 84 Q60 72 74 84",
    alert: "M49 79 Q60 79 71 79",
  };

  const brow = browPaths[effectiveFace];
  const mouth = mouthPaths[effectiveFace];
  const isSadFace = effectiveFace === "sad";
  const isHappyFace = effectiveFace === "happy" || effectiveFace === "completed";

  return (
    <div
      ref={containerRef}
      className={`relative inline-flex flex-col items-center justify-center select-none ${className}`}
    >
      <div
        ref={orbParallaxRef}
        className="relative flex items-center justify-center rounded-full will-change-transform"
        style={{
          width: size,
          height: size,
          boxShadow: `0 0 ${Math.round(size * 0.34)}px ${isSadFace ? "rgba(100, 116, 139, 0.24)" : moodTheme.rim}`,
          transition: "box-shadow 600ms ease",
        }}
      >
        {/* Outer architectural reticle ring */}
        <div
          className={`pointer-events-none absolute -inset-2 rounded-full border border-dashed transition-colors duration-500 ${
            isSadFace ? "border-[#686873]/45" : moodTheme.ringCss
          }`}
        />

        {webglOk ? (
          <canvas
            ref={canvasRef}
            width={Math.round(size * dpr)}
            height={Math.round(size * dpr)}
            style={{ width: size, height: size }}
            className="block rounded-full"
          />
        ) : (
          <div
            className="h-full w-full rounded-full border border-[#35353E]"
            style={{
              background:
                mood === "completed"
                  ? "radial-gradient(circle at 35% 30%, #6EE7B7, #059669 48%, #0A0A0C 85%)"
                  : mood === "alert"
                    ? "radial-gradient(circle at 35% 30%, #FCD34D, #D97706 48%, #0A0A0C 85%)"
                    : isSadFace
                      ? "radial-gradient(circle at 35% 30%, #94A3B8, #334155 48%, #0A0A0C 85%)"
                      : "radial-gradient(circle at 35% 30%, #BAE6FD, #0284C7 48%, #0A0A0C 85%)",
            }}
          />
        )}

        {/* 60fps Direct-Ref Cursor-Tracking Eyebrows, Eyes & Smile/Calm/Sad Mouth */}
        <svg
          viewBox="0 0 120 120"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <g ref={faceGroupRef} className="will-change-transform">
            {/* Expressive Eyebrows */}
            <path
              d={brow.left}
              fill="none"
              stroke="#F2F2F5"
              strokeWidth="4.2"
              strokeLinecap="round"
              style={{ transition: "d 320ms cubic-bezier(0.22, 1, 0.36, 1)" }}
            />
            <path
              d={brow.right}
              fill="none"
              stroke="#F2F2F5"
              strokeWidth="4.2"
              strokeLinecap="round"
              style={{ transition: "d 320ms cubic-bezier(0.22, 1, 0.36, 1)" }}
            />

            {/* Eyes */}
            {mood === "completed" ? (
              <>
                <path
                  d="M36 60 Q44 48 52 60"
                  fill="none"
                  stroke="#F2F2F5"
                  strokeWidth="5.2"
                  strokeLinecap="round"
                />
                <path
                  d="M68 60 Q76 48 84 60"
                  fill="none"
                  stroke="#F2F2F5"
                  strokeWidth="5.2"
                  strokeLinecap="round"
                />
              </>
            ) : mood === "alert" ? (
              <>
                <rect x="35" y="55" width="18" height="5.5" rx="2.75" fill="#F2F2F5" />
                <rect x="67" y="55" width="18" height="5.5" rx="2.75" fill="#F2F2F5" />
              </>
            ) : (
              <>
                <g
                  style={{
                    transformOrigin: "44px 57px",
                    transform: `scaleY(${eyeScaleY * (isSadFace ? 0.78 : isHappyFace ? 0.94 : 1)})`,
                    transition: "transform 160ms ease-out",
                  }}
                >
                  <rect
                    x="38"
                    y={mood === "running" ? 50 : 48}
                    width="12"
                    height={mood === "running" ? 15 : 19}
                    rx="6"
                    fill="#F2F2F5"
                  />
                </g>
                <g
                  style={{
                    transformOrigin: "76px 57px",
                    transform: `scaleY(${eyeScaleY * (isSadFace ? 0.78 : isHappyFace ? 0.94 : 1)})`,
                    transition: "transform 160ms ease-out",
                  }}
                >
                  <rect
                    x="70"
                    y={mood === "running" ? 50 : 48}
                    width="12"
                    height={mood === "running" ? 15 : 19}
                    rx="6"
                    fill="#F2F2F5"
                  />
                </g>
              </>
            )}

            {/* Subtle Blush Cheeks when Happy */}
            <circle
              cx="31"
              cy="69"
              r="4.2"
              fill="#F2F2F5"
              style={{
                opacity: isHappyFace ? 0.22 : 0,
                transition: "opacity 280ms ease",
              }}
            />
            <circle
              cx="89"
              cy="69"
              r="4.2"
              fill="#F2F2F5"
              style={{
                opacity: isHappyFace ? 0.22 : 0,
                transition: "opacity 280ms ease",
              }}
            />

            {/* Animated Smile / Calm / Sad Mouth */}
            <path
              d={mouth}
              fill="none"
              stroke="#F2F2F5"
              strokeWidth="4.4"
              strokeLinecap="round"
              style={{ transition: "d 320ms cubic-bezier(0.22, 1, 0.36, 1)" }}
            />
          </g>
        </svg>
      </div>

      {label && (
        <span className="mt-3 font-mono text-[10px] tracking-[0.14em] text-[#8C8C96] uppercase">
          {label}
        </span>
      )}
    </div>
  );
}

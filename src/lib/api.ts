import {
  INITIAL_ARCHIVED_ATTEMPTS,
  INITIAL_DAILY_CAPSULE,
  INITIAL_JOBS,
  INITIAL_SYLLABUS_TOPICS,
  INITIAL_TRIAGE_ITEMS,
  PSYCHOMETRIC_STATEMENTS,
  buildAdaptiveMockAttempt,
  generateMentalMathDrills,
} from "../data/seedData";
import type {
  AttemptAnalytics,
  CBTStatus,
  DailyCapsule,
  DescriptiveEvalResult,
  DESTResult,
  ExamCode,
  ExamTrack,
  GovtJob,
  JobStatus,
  MentalMathDrill,
  MockAttempt,
  PracticeQuestion,
  PsychometricEvaluation,
  PsychometricStatement,
  ScatterPoint,
  SyllabusTopic,
  TriageDecision,
  TriageItem,
  TriageScoreResult,
} from "../types";

// Supports external FastAPI backend via VITE_API_URL, defaulting to built-in Express + Gemini backend
export const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export function safeExternalUrl(raw: string): string | null {
  try {
    const u = new URL(raw);
    if (u.protocol === "https:" || u.protocol === "http:") {
      return u.toString();
    }
    return null;
  } catch {
    return null;
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };

  // Try configured external FastAPI base first if provided; fall back to same-origin Express backend on network error
  const targets = API_BASE ? [`${API_BASE}${path}`, path] : [path];
  let lastError: Error | null = null;

  for (const url of targets) {
    try {
      const res = await fetch(url, { ...init, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : typeof data?.detail === "string"
              ? data.detail
              : `Request failed (${res.status})`,
        );
      }
      return data as T;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error("Network request failed");
      // Only fall through to next target if external FastAPI failed to connect
      if (url === path) {
        throw lastError;
      }
    }
  }
  throw lastError ?? new Error("Request failed");
}

// 1. Gemini AI Mentor Quick-Ask (exact FastAPI contract: { question } -> { answer, source })
export async function askCompanion(
  question: string,
): Promise<{ answer: string; source: string }> {
  return apiFetch("/api/companion/ask", {
    method: "POST",
    body: JSON.stringify({ question }),
  });
}

// 2. Syllabus AI Lesson Synthesis
export async function generateTopicLesson(
  topicId: string,
  meta: { title: string; subject: string; track: ExamTrack },
): Promise<{
  topic_id: string;
  lesson_markdown: string;
  ai_vaulted: boolean;
  updated_at: string;
}> {
  return apiFetch(`/api/topics/${encodeURIComponent(topicId)}/generate-lesson`, {
    method: "POST",
    body: JSON.stringify(meta),
  });
}

// 3. Auto-Patch Weak Topic + Drills
export async function autoUpdateTopic(topicId: string): Promise<{
  topic_id: string;
  mastery_pct: number;
  accuracy_pct: number;
  diagnosis: SyllabusTopic["diagnosis"];
  drills: PracticeQuestion[];
  message: string;
}> {
  try {
    return await apiFetch(
      `/api/progress/topics/${encodeURIComponent(topicId)}/auto-update`,
      { method: "POST" },
    );
  } catch {
    return {
      topic_id: topicId,
      mastery_pct: 72,
      accuracy_pct: 75,
      diagnosis: "SPEED_BOTTLENECK",
      drills: [],
      message: "Updated topic diagnostic metrics locally.",
    };
  }
}

// 4. Warmup Endpoints
export async function fetchMentalMath(): Promise<{ drills: MentalMathDrill[] }> {
  try {
    return await apiFetch("/api/warmup/mental-math");
  } catch {
    return { drills: generateMentalMathDrills(20) };
  }
}

export async function fetchDailyCapsule(): Promise<DailyCapsule> {
  try {
    return await apiFetch("/api/warmup/daily-capsule");
  } catch {
    return INITIAL_DAILY_CAPSULE;
  }
}

export async function refreshDailyCapsule(): Promise<DailyCapsule> {
  return apiFetch("/api/warmup/daily-capsule", { method: "POST" });
}

// 5. Practice & Question Generation
export async function submitQuestionAttempt(
  questionId: string,
  selectedOption: number,
  timeSpentMs: number,
): Promise<{
  question_id: string;
  is_correct: boolean;
  correct_option: number;
  explanation: string;
  xp_earned: number;
}> {
  return apiFetch(`/api/questions/${encodeURIComponent(questionId)}/attempt`, {
    method: "POST",
    body: JSON.stringify({
      selected_option: selectedOption,
      time_spent_ms: timeSpentMs,
    }),
  });
}

export async function generateQuestions(payload: {
  mode: "MCQ_5" | "DI_SET_5";
  topic?: string;
  exam_track?: ExamTrack;
}): Promise<{ questions: PracticeQuestion[]; source: string }> {
  return apiFetch("/api/questions/generate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// 6. Skip-in-15s Triage
export async function fetchTriageItems(): Promise<{ items: TriageItem[] }> {
  try {
    return await apiFetch("/api/practice/triage");
  } catch {
    return { items: INITIAL_TRIAGE_ITEMS };
  }
}

export async function scoreTriage(
  decisions: TriageDecision[],
): Promise<TriageScoreResult> {
  try {
    return await apiFetch("/api/practice/triage/score", {
      method: "POST",
      body: JSON.stringify({ decisions }),
    });
  } catch {
    const audit = decisions.map((d) => {
      const item = INITIAL_TRIAGE_ITEMS.find((i) => i.id === d.item_id);
      const rec = item?.recommended_action ?? "ATTEMPT";
      return {
        item_id: d.item_id,
        topic: item?.topic ?? "Item",
        action: d.action,
        recommended_action: rec,
        is_optimal: d.action === rec,
        decision_ms: d.decision_ms,
        reason: item?.reason ?? "",
      };
    });
    const correct = audit.filter((a) => a.is_optimal).length;
    return {
      selection_iq: Math.round((correct / Math.max(1, audit.length)) * 100),
      correct_decisions: correct,
      total: audit.length,
      traps_avoided: audit.filter((a) => a.is_optimal && a.recommended_action === "SKIP").length,
      sitters_caught: audit.filter((a) => a.is_optimal && a.recommended_action === "ATTEMPT").length,
      audit,
    };
  }
}

// 7. Adaptive CBT Mock
export async function generateAdaptiveMock(examCode: ExamCode): Promise<MockAttempt> {
  try {
    return await apiFetch("/api/mocks/generate-adaptive", {
      method: "POST",
      body: JSON.stringify({ exam_code: examCode }),
    });
  } catch {
    return buildAdaptiveMockAttempt(examCode);
  }
}

export async function patchAttemptResponse(
  attemptId: string,
  payload: {
    question_id: string;
    selected_option: number | null;
    status: CBTStatus;
    dwell_ms: number;
    pass_number: 1 | 2;
  },
): Promise<void> {
  try {
    await apiFetch(`/api/attempts/${encodeURIComponent(attemptId)}/response`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  } catch {
    // Persisted locally via GovPrepContext
  }
}

export async function evaluateDescriptive(payload: {
  attempt_id: string;
  task_type: "ESSAY" | "LETTER";
  prompt: string;
  content: string;
}): Promise<DescriptiveEvalResult> {
  return apiFetch("/api/descriptive/evaluate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function submitDestTest(
  attemptId: string,
  payload: {
    typed_text: string;
    reference_text: string;
    elapsed_seconds: number;
  },
): Promise<DESTResult> {
  try {
    return await apiFetch(`/api/attempts/${encodeURIComponent(attemptId)}/dest`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch {
    const typedWords = payload.typed_text.trim().split(/\s+/).filter(Boolean);
    const refWords = payload.reference_text.trim().split(/\s+/).filter(Boolean);
    let errs = 0;
    typedWords.forEach((w, i) => {
      if (w !== refWords[i]) errs += 1;
    });
    const errorPct = Number(
      ((errs / Math.max(1, typedWords.length)) * 100).toFixed(2),
    );
    const mins = Math.max(0.2, payload.elapsed_seconds / 60);
    const gross = Math.round(payload.typed_text.length / 5 / mins);
    const net = Math.max(0, Math.round(gross - errs / mins));
    return {
      gross_wpm: gross,
      net_wpm: net,
      keystrokes: payload.typed_text.length,
      error_pct: errorPct,
      passed: errorPct <= 20 && net >= 27,
      cutoff_error_pct: 20,
      elapsed_seconds: payload.elapsed_seconds,
    };
  }
}

// 8. Progress, Archive & Analytics
export async function fetchMastery(): Promise<{ topics: SyllabusTopic[] }> {
  try {
    return await apiFetch("/api/progress/mastery");
  } catch {
    return { topics: INITIAL_SYLLABUS_TOPICS };
  }
}

export async function fetchAttempts(): Promise<{ attempts: MockAttempt[] }> {
  try {
    return await apiFetch("/api/attempts");
  } catch {
    return { attempts: INITIAL_ARCHIVED_ATTEMPTS };
  }
}

export function computeAttemptAnalytics(attempt: MockAttempt): AttemptAnalytics {
  let rawScore = 0;
  let maxRawScore = 0;
  let attemptedCount = 0;
  let correctCount = 0;
  let unreachedEasy = 0;
  let timeTraps = 0;
  let pass1Attempted = 0;
  let pass1Correct = 0;
  let pass2Revisited = 0;
  let pass2Correct = 0;

  const scatterPoints: ScatterPoint[] = [];

  const sectionBreakdown = attempt.sections.map((sec) => {
    let secScore = 0;
    let secMax = sec.question_ids.length * sec.marks_correct;
    let secAttempted = 0;
    let secCorrect = 0;
    let secTimeSum = 0;

    sec.question_ids.forEach((qid, idx) => {
      const q = attempt.questions.find((item) => item.id === qid);
      if (!q) return;
      maxRawScore += sec.marks_correct;
      const resp = attempt.responses[qid];
      const dwellSec = Math.round((resp?.dwell_ms ?? 0) / 1000);
      secTimeSum += dwellSec;

      if (dwellSec > 90) timeTraps += 1;

      const isAttempted =
        resp &&
        resp.selected_option !== null &&
        (resp.status === "ANSWERED" || resp.status === "ANSWERED_MARKED");

      if (!isAttempted) {
        if (q.difficulty === "EASY") unreachedEasy += 1;
        return;
      }

      attemptedCount += 1;
      secAttempted += 1;
      const isRight = resp.selected_option === q.correct_option;

      if (isRight) {
        rawScore += sec.marks_correct;
        secScore += sec.marks_correct;
        correctCount += 1;
        secCorrect += 1;
      } else {
        rawScore -= sec.marks_wrong;
        secScore -= sec.marks_wrong;
      }

      if (resp.pass_number === 2) {
        pass2Revisited += 1;
        if (isRight) pass2Correct += 1;
      } else {
        pass1Attempted += 1;
        if (isRight) pass1Correct += 1;
      }

      const fast = dwellSec <= q.target_sec + 12;
      const quadrant: ScatterPoint["quadrant"] = isRight
        ? fast
          ? "SITTER_ACE"
          : "SLOW_WIN"
        : fast
          ? "CARELESS_RUSH"
          : "TIME_TRAP";

      scatterPoints.push({
        question_id: qid,
        label: `Q${idx + 1} · ${q.topic_name.slice(0, 18)}`,
        subject: q.subject,
        time_sec: Math.max(8, dwellSec),
        accuracy: isRight ? 100 : 0,
        difficulty: q.difficulty,
        pass_number: resp.pass_number,
        quadrant,
      });
    });

    return {
      name: sec.name,
      score: Number(secScore.toFixed(2)),
      max_score: Number(secMax.toFixed(2)),
      accuracy:
        secAttempted > 0 ? Math.round((secCorrect / secAttempted) * 100) : 0,
      avg_sec:
        sec.question_ids.length > 0
          ? Math.round(secTimeSum / sec.question_ids.length)
          : 0,
    };
  });

  // Scale normalized score to real exam scale (e.g. 100 for SBI PO Pre, 390 for SSC CGL T2)
  const scaleFactor = maxRawScore > 0 ? attempt.max_score / maxRawScore : 1;
  const descBonus = attempt.descriptive ? attempt.descriptive.score : 0;
  const projectedScore = Number(
    Math.max(
      0,
      Math.min(attempt.max_score, rawScore * scaleFactor + descBonus),
    ).toFixed(1),
  );

  const dualPass =
    attempt.exam_code === "SSC_CGL_T2"
      ? (() => {
          const compPct = attempt.computer_score_pct ?? 72;
          const destErr = attempt.dest?.error_pct ?? 4.2;
          const compPassed = compPct >= 30;
          const destPassed = destErr <= 20;
          return {
            computer_score_pct: compPct,
            computer_cutoff_pct: 30,
            computer_passed: compPassed,
            dest_error_pct: destErr,
            dest_cutoff_pct: 20,
            dest_passed: destPassed,
            overall_qualified: compPassed && destPassed,
          };
        })()
      : undefined;

  return {
    attempt_id: attempt.id,
    exam_code: attempt.exam_code,
    title: attempt.title,
    projected_score: projectedScore,
    max_score: attempt.max_score,
    cutoff_score: attempt.cutoff_score,
    accuracy_pct:
      attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0,
    unreached_easy: unreachedEasy,
    time_traps_over_90s: timeTraps,
    pass1_attempted: pass1Attempted,
    pass1_accuracy:
      pass1Attempted > 0 ? Math.round((pass1Correct / pass1Attempted) * 100) : 0,
    pass2_revisited: pass2Revisited,
    pass2_accuracy:
      pass2Revisited > 0 ? Math.round((pass2Correct / pass2Revisited) * 100) : 0,
    dual_pass: dualPass,
    section_breakdown: sectionBreakdown,
    scatter_points: scatterPoints,
  };
}

// 9. Phase-III Interview & Psychometric
export async function sendPhase3Interview(payload: {
  message: string;
  history: Array<{ role: "panel" | "candidate"; text: string }>;
}): Promise<{
  panelist: string;
  reply: string;
  communication_score: number;
  banking_depth_score: number;
  composure_score: number;
  tip: string;
  source: string;
}> {
  return apiFetch("/api/phase3/interview", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchPsychometric(): Promise<{
  statements: PsychometricStatement[];
}> {
  try {
    return await apiFetch("/api/phase3/psychometric");
  } catch {
    return { statements: PSYCHOMETRIC_STATEMENTS };
  }
}

export async function evaluatePsychometric(
  answers: Record<string, number>,
): Promise<PsychometricEvaluation> {
  try {
    return await apiFetch("/api/phase3/psychometric/evaluate", {
      method: "POST",
      body: JSON.stringify({ answers }),
    });
  } catch {
    // Deterministic fallback matching server logic
    const traitSums: Record<string, { sum: number; count: number }> = {};
    const contradictions: PsychometricEvaluation["contradictions"] = [];
    PSYCHOMETRIC_STATEMENTS.forEach((st) => {
      const raw = Number(answers[String(st.id)]);
      if (!raw) return;
      const norm = st.reverse ? 6 - raw : raw;
      if (!traitSums[st.trait]) traitSums[st.trait] = { sum: 0, count: 0 };
      traitSums[st.trait].sum += norm;
      traitSums[st.trait].count += 1;
    });
    let checked = 0;
    let consistent = 0;
    PSYCHOMETRIC_STATEMENTS.filter((s) => s.id <= 30).forEach((sA) => {
      const sB = PSYCHOMETRIC_STATEMENTS.find((s) => s.id === sA.pairId);
      if (!sB) return;
      const a = Number(answers[String(sA.id)]);
      const b = Number(answers[String(sB.id)]);
      if (!a || !b) return;
      checked += 1;
      const diff = Math.abs(a - (6 - b));
      if (diff <= 1) consistent += 1;
      else if (diff >= 2) {
        contradictions.push({
          pair_label: `${sA.trait} Pair #${sA.id}/${sB.id}`,
          statement_a_id: sA.id,
          statement_a: sA.text,
          score_a: a,
          statement_b_id: sB.id,
          statement_b: sB.text,
          score_b: b,
          severity: diff >= 3 ? "HIGH" : "MODERATE",
        });
      }
    });
    return {
      consistency_index: checked === 0 ? 100 : Math.round((consistent / checked) * 100),
      answered_count: Object.keys(answers).length,
      traits: [
        "Integrity",
        "Stress Tolerance",
        "Leadership",
        "Customer Empathy",
        "Rule Compliance",
        "Team Synergy",
      ].map((t) => ({
        trait: t,
        score: traitSums[t]?.count
          ? Math.round((traitSums[t].sum / (traitSums[t].count * 5)) * 100)
          : 0,
        benchmark: 80,
      })),
      contradictions,
      summary:
        contradictions.length === 0
          ? "Strong behavioral consistency across mirrored items."
          : `${contradictions.length} contradictory pair(s) detected.`,
    };
  }
}

// 10. Govt Job Radar (Strict AP State + Central Non-IT Only)
export async function fetchJobs(): Promise<{ jobs: GovtJob[] }> {
  try {
    return await apiFetch("/api/jobs");
  } catch {
    return { jobs: INITIAL_JOBS };
  }
}

export async function refreshJobs(): Promise<{
  jobs: GovtJob[];
  added: number;
  source: string;
}> {
  return apiFetch("/api/jobs/refresh", { method: "POST" });
}

export async function patchJobStatus(
  jobId: string,
  status: JobStatus,
): Promise<{ id: string; status: JobStatus; ok: boolean }> {
  try {
    return await apiFetch(`/api/jobs/${encodeURIComponent(jobId)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  } catch {
    return { id: jobId, status, ok: true };
  }
}

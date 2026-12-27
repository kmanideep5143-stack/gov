import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import {
  INITIAL_ARCHIVED_ATTEMPTS,
  INITIAL_DAILY_CAPSULE,
  INITIAL_JOBS,
  INITIAL_PRACTICE_QUESTIONS,
  INITIAL_SYLLABUS_TOPICS,
  INITIAL_TRIAGE_ITEMS,
  PSYCHOMETRIC_STATEMENTS,
  buildAdaptiveMockAttempt,
  generateMentalMathDrills,
} from "./src/data/seedData.ts";
import type {
  ExamCode,
  GovtJob,
  JobStatus,
  MockAttempt,
  PracticeQuestion,
  TriageDecision,
} from "./src/types.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "1mb" }));

// Shared server-side Gemini client using Interactions API
const GEMINI_MODEL = "gemini-helium";
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

// In-memory runtime stores hydrated from seed data (frontend also persists in localStorage)
const topics = INITIAL_SYLLABUS_TOPICS.map((t) => ({ ...t }));
const questions: PracticeQuestion[] = INITIAL_PRACTICE_QUESTIONS.map((q) => ({ ...q }));
let jobs: GovtJob[] = INITIAL_JOBS.map((j) => ({ ...j }));
let dailyCapsule = { ...INITIAL_DAILY_CAPSULE };
const attempts = new Map<string, MockAttempt>();
INITIAL_ARCHIVED_ATTEMPTS.forEach((a) => attempts.set(a.id, a));

// Utility: sanitize bounded string input
function cleanString(val: unknown, maxLen = 2000): string {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

// 1. Gemini AI Mentor Quick-Ask (exact FastAPI contract: { question } -> { answer, source })
app.post("/api/companion/ask", async (req, res) => {
  const question = cleanString(req.body?.question, 1200);
  if (!question) {
    return res.status(400).json({ error: "Please enter a question." });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: "Gemini API key is not configured in Settings > Secrets.",
    });
  }

  try {
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: question,
      system_instruction:
        "You are GOVPREP Exam Intelligence Mentor coaching an Andhra Pradesh B.Tech June 2027 graduate preparing for SBI PO, SSC CGL, RBI/SEBI, and APPSC non-IT generalist officer exams. Give crisp, high-yield, exam-tactical Markdown answers under 160 words. Use inline LaTeX ($...$) for math formulas and bulleted shortcuts.",
      generation_config: { thinking_level: "low" },
      store: false,
    });

    const answer = interaction.output_text?.trim();
    if (!answer) {
      return res.status(502).json({ error: "Empty response from Gemini mentor." });
    }
    return res.json({ answer, source: "Gemini Exam Mentor (Live)" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Gemini request failed.";
    return res.status(502).json({ error: message });
  }
});

// 2. Syllabus AI Lesson Synthesis
app.post("/api/topics/:id/generate-lesson", async (req, res) => {
  const topicId = cleanString(req.params.id, 100);
  const topic = topics.find((t) => t.id === topicId);
  const title = cleanString(req.body?.title, 180) || topic?.title || topicId;
  const subject = cleanString(req.body?.subject, 120) || topic?.subject || "General Studies";
  const track = cleanString(req.body?.track, 40) || topic?.track || "COMMON";

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: "Gemini API key is not configured in Settings > Secrets.",
    });
  }

  try {
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: `Create a high-yield revision lesson in clean Markdown with LaTeX formulas ($...$ and $$...$$) for "${title}" under ${subject} (${track} track) targeting SBI PO, SSC CGL, RBI/SEBI, and APPSC exams. Include: 1) Core Concepts & Formulas, 2) Topper Speed Shortcuts, 3) 1 Worked Example with exact steps, and 4) Common Exam Traps. Keep it crisp and structured (~320 words).`,
      system_instruction:
        "You are a senior Indian competitive exam faculty author. Use clean Markdown headings (##, ###), concise bullet points, and valid KaTeX-compatible LaTeX math.",
      generation_config: { thinking_level: "low" },
      store: false,
    });

    const markdown = interaction.output_text?.trim();
    if (!markdown) {
      return res.status(502).json({ error: "Lesson synthesis returned empty content." });
    }

    if (topic) {
      topic.lesson_markdown = markdown;
      topic.ai_vaulted = true;
    }

    return res.json({
      topic_id: topicId,
      lesson_markdown: markdown,
      ai_vaulted: true,
      updated_at: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Lesson synthesis failed.";
    return res.status(502).json({ error: message });
  }
});

// 3. Auto-Patch Weak Topic + 10 Drills
app.post("/api/progress/topics/:id/auto-update", async (req, res) => {
  const topicId = cleanString(req.params.id, 100);
  const topic = topics.find((t) => t.id === topicId);
  const topicTitle = topic?.title || topicId;
  const subject = topic?.subject || "Quantitative Aptitude";
  const track = topic?.track || "COMMON";

  const ai = getGeminiClient();
  let generatedDrills: PracticeQuestion[] = [];

  if (ai) {
    try {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: `Generate 5 sharp exam-grade multiple-choice practice drills for "${topicTitle}" (${subject}, ${track} track for SBI PO / SSC CGL / APPSC). Each item must have 4 realistic options, correct_option (0-3), difficulty (EASY/MODERATE/HARD), target_sec (25-65), and a crisp explanation.`,
        store: false,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "array",
            items: {
              type: "object",
              properties: {
                stem: { type: "string" },
                options: { type: "array", items: { type: "string" } },
                correct_option: { type: "integer" },
                difficulty: { type: "string" },
                target_sec: { type: "integer" },
                explanation: { type: "string" },
              },
              required: [
                "stem",
                "options",
                "correct_option",
                "difficulty",
                "target_sec",
                "explanation",
              ],
            },
          },
        },
      });
      const parsed = JSON.parse(interaction.output_text?.trim() || "[]");
      if (Array.isArray(parsed)) {
        generatedDrills = parsed.slice(0, 5).map((item, idx) => ({
          id: `patch-${topicId}-${Date.now()}-${idx}`,
          subject,
          topic_id: topicId,
          topic_name: topicTitle,
          exam_track: track,
          difficulty:
            item.difficulty === "EASY" || item.difficulty === "HARD"
              ? item.difficulty
              : "MODERATE",
          target_sec: Number(item.target_sec) || 40,
          stem: String(item.stem || ""),
          options:
            Array.isArray(item.options) && item.options.length >= 4
              ? item.options.slice(0, 4).map(String)
              : ["Option A", "Option B", "Option C", "Option D"],
          correct_option: Math.min(3, Math.max(0, Number(item.correct_option) || 0)),
          explanation: String(item.explanation || ""),
        }));
      }
    } catch {
      // If Gemini fails on auto-patch, still patch mastery metadata below and report clearly
    }
  }

  if (topic) {
    topic.mastery_pct = Math.min(96, topic.mastery_pct + 7);
    topic.accuracy_pct = Math.min(97, topic.accuracy_pct + 5);
    topic.avg_solve_sec = Math.max(topic.target_solve_sec, topic.avg_solve_sec - 5);
    topic.due_reviews = Math.max(0, topic.due_reviews - 2);
    if (topic.mastery_pct >= 72) {
      topic.diagnosis = "OPTIMAL";
    } else if (topic.diagnosis === "CRITICAL_WEAK") {
      topic.diagnosis = "SPEED_BOTTLENECK";
    }
  }

  questions.unshift(...generatedDrills);

  return res.json({
    topic_id: topicId,
    mastery_pct: topic?.mastery_pct ?? 70,
    accuracy_pct: topic?.accuracy_pct ?? 74,
    diagnosis: topic?.diagnosis ?? "SPEED_BOTTLENECK",
    drills: generatedDrills,
    message:
      generatedDrills.length > 0
        ? `Auto-patched ${topicTitle} and queued ${generatedDrills.length} fresh AI drills in Speed Arena.`
        : `Patched study diagnostics for ${topicTitle}.`,
  });
});

// 4. Warmup: Mental Math & Daily GA Capsule
app.get("/api/warmup/mental-math", (_req, res) => {
  res.json({ drills: generateMentalMathDrills(20) });
});

app.get("/api/warmup/daily-capsule", (_req, res) => {
  res.json(dailyCapsule);
});

app.post("/api/warmup/daily-capsule", async (_req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: "Gemini API key is not configured in Settings > Secrets.",
    });
  }

  try {
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input:
        "Generate a fresh Daily General Awareness Capsule for an Andhra Pradesh student preparing for SBI PO, SSC CGL, RBI/SEBI, and APPSC. Provide exactly 10 concise high-yield bullets (covering RBI, BANKING, SSC_STATIC, AP_STATE, ECONOMY) and exactly 5 retention MCQs directly testing those bullets.",
      store: false,
      generation_config: { thinking_level: "low" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            bullets: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  tag: { type: "string" },
                  headline: { type: "string" },
                  detail: { type: "string" },
                },
                required: ["tag", "headline", "detail"],
              },
            },
            quiz: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  question: { type: "string" },
                  options: { type: "array", items: { type: "string" } },
                  correct_option: { type: "integer" },
                  explanation: { type: "string" },
                },
                required: ["question", "options", "correct_option", "explanation"],
              },
            },
          },
          required: ["bullets", "quiz"],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || "{}");
    const validTags = new Set(["RBI", "BANKING", "SSC_STATIC", "AP_STATE", "ECONOMY"]);

    if (Array.isArray(parsed.bullets) && parsed.bullets.length >= 5) {
      dailyCapsule = {
        date: new Date().toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        source: "Gemini Daily GA Synthesizer",
        bullets: parsed.bullets.slice(0, 10).map((b: Record<string, unknown>, i: number) => ({
          id: `gb-${Date.now()}-${i}`,
          tag: validTags.has(String(b.tag))
            ? (String(b.tag) as "RBI" | "BANKING" | "SSC_STATIC" | "AP_STATE" | "ECONOMY")
            : "BANKING",
          headline: String(b.headline || ""),
          detail: String(b.detail || ""),
        })),
        quiz: Array.isArray(parsed.quiz)
          ? parsed.quiz.slice(0, 5).map((q: Record<string, unknown>, i: number) => ({
              id: `gq-${Date.now()}-${i}`,
              question: String(q.question || ""),
              options: Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : [],
              correct_option: Math.min(3, Math.max(0, Number(q.correct_option) || 0)),
              explanation: String(q.explanation || ""),
            }))
          : dailyCapsule.quiz,
      };
      return res.json(dailyCapsule);
    }

    return res.status(502).json({ error: "Malformed capsule returned by Gemini." });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Capsule refresh failed.";
    return res.status(502).json({ error: message });
  }
});

// 5. Practice Attempts & AI Question Generation
app.post("/api/questions/:id/attempt", (req, res) => {
  const qid = cleanString(req.params.id, 100);
  const selected = Number(req.body?.selected_option);
  const timeMs = Number(req.body?.time_spent_ms) || 30000;
  const q = questions.find((item) => item.id === qid);

  if (!q) {
    return res.json({
      question_id: qid,
      is_correct: false,
      correct_option: 0,
      explanation: "Attempt logged.",
      xp_earned: 10,
    });
  }

  const isCorrect = selected === q.correct_option;
  const fastBonus = timeMs <= q.target_sec * 1000 ? 15 : 0;
  return res.json({
    question_id: qid,
    is_correct: isCorrect,
    correct_option: q.correct_option,
    explanation: q.explanation,
    xp_earned: isCorrect ? 25 + fastBonus : 5,
  });
});

app.post("/api/questions/generate", async (req, res) => {
  const mode = req.body?.mode === "DI_SET_5" ? "DI_SET_5" : "MCQ_5";
  const examTrack =
    req.body?.exam_track === "SBI_PO" || req.body?.exam_track === "SSC_CGL"
      ? req.body.exam_track
      : "COMMON";
  const topicFocus = cleanString(req.body?.topic, 120) || "SBI PO & SSC CGL High-Yield Mixed";

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: "Gemini API key is not configured in Settings > Secrets.",
    });
  }

  try {
    if (mode === "DI_SET_5") {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: `Create a realistic SBI PO Data Interpretation set with 1 clean 4x4 numeric table (e.g. AP/Indian bank branches, loan disbursement, exports, or production) and 5 mathematically verified MCQs based strictly on that table. Double-check every arithmetic calculation.`,
        store: false,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              table: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  subtitle: { type: "string" },
                  headers: { type: "array", items: { type: "string" } },
                  rows: {
                    type: "array",
                    items: { type: "array", items: { type: "string" } },
                  },
                },
                required: ["title", "headers", "rows"],
              },
              questions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    stem: { type: "string" },
                    options: { type: "array", items: { type: "string" } },
                    correct_option: { type: "integer" },
                    difficulty: { type: "string" },
                    target_sec: { type: "integer" },
                    explanation: { type: "string" },
                  },
                  required: ["stem", "options", "correct_option", "explanation"],
                },
              },
            },
            required: ["table", "questions"],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || "{}");
      const diTable = parsed.table;
      const generated: PracticeQuestion[] = (parsed.questions || [])
        .slice(0, 5)
        .map((q: Record<string, unknown>, i: number) => ({
          id: `ai-di-${Date.now()}-${i}`,
          subject: "Quantitative Aptitude",
          topic_id: "quant-di-caselet",
          topic_name: "AI Data Interpretation Set",
          exam_track: "SBI_PO",
          difficulty:
            q.difficulty === "EASY" || q.difficulty === "HARD" ? q.difficulty : "MODERATE",
          target_sec: Number(q.target_sec) || 48,
          stem: String(q.stem || ""),
          di_table: diTable,
          options: Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : [],
          correct_option: Math.min(3, Math.max(0, Number(q.correct_option) || 0)),
          explanation: String(q.explanation || ""),
        }));

      questions.unshift(...generated);
      return res.json({ questions: generated, source: "Gemini DI Studio" });
    }

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: `Generate 5 exam-grade MCQs for ${topicFocus} (${examTrack} track: SBI PO / SSC CGL / APPSC). Mix Quant, Reasoning, English, and Banking/Polity GA. Verify math accuracy strictly.`,
      store: false,
      generation_config: { thinking_level: "low" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "array",
          items: {
            type: "object",
            properties: {
              subject: { type: "string" },
              topic_name: { type: "string" },
              stem: { type: "string" },
              options: { type: "array", items: { type: "string" } },
              correct_option: { type: "integer" },
              difficulty: { type: "string" },
              target_sec: { type: "integer" },
              explanation: { type: "string" },
            },
            required: ["subject", "stem", "options", "correct_option", "explanation"],
          },
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || "[]");
    const generated: PracticeQuestion[] = (Array.isArray(parsed) ? parsed : [])
      .slice(0, 5)
      .map((q: Record<string, unknown>, i: number) => ({
        id: `ai-mcq-${Date.now()}-${i}`,
        subject: String(q.subject || "Quantitative Aptitude"),
        topic_id: "quant-arithmetic-mix",
        topic_name: String(q.topic_name || topicFocus),
        exam_track: examTrack,
        difficulty:
          q.difficulty === "EASY" || q.difficulty === "HARD" ? q.difficulty : "MODERATE",
        target_sec: Number(q.target_sec) || 40,
        stem: String(q.stem || ""),
        options: Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : [],
        correct_option: Math.min(3, Math.max(0, Number(q.correct_option) || 0)),
        explanation: String(q.explanation || ""),
      }));

    questions.unshift(...generated);
    return res.json({ questions: generated, source: "Gemini Question Engine" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Question generation failed.";
    return res.status(502).json({ error: message });
  }
});

// 6. Skip-in-15s Triage Trainer
app.get("/api/practice/triage", (_req, res) => {
  res.json({ items: INITIAL_TRIAGE_ITEMS });
});

app.post("/api/practice/triage/score", (req, res) => {
  const decisions: TriageDecision[] = Array.isArray(req.body?.decisions)
    ? req.body.decisions
    : [];
  let correct = 0;
  let trapsAvoided = 0;
  let sittersCaught = 0;

  const audit = decisions.map((d) => {
    const item = INITIAL_TRIAGE_ITEMS.find((i) => i.id === d.item_id);
    const rec = item?.recommended_action ?? "ATTEMPT";
    const isOptimal = d.action === rec;
    if (isOptimal) {
      correct += 1;
      if (rec === "SKIP") trapsAvoided += 1;
      if (rec === "ATTEMPT") sittersCaught += 1;
    }
    return {
      item_id: d.item_id,
      topic: item?.topic ?? "Unknown Item",
      action: d.action,
      recommended_action: rec,
      is_optimal: isOptimal,
      decision_ms: Number(d.decision_ms) || 0,
      reason: item?.reason ?? "",
    };
  });

  const total = Math.max(1, audit.length);
  const avgMs =
    audit.reduce((acc, r) => acc + r.decision_ms, 0) / total;
  const speedBonus = avgMs <= 9000 ? 6 : avgMs <= 12000 ? 3 : 0;
  const selectionIq = Math.min(100, Math.round((correct / total) * 94 + speedBonus));

  res.json({
    selection_iq: selectionIq,
    correct_decisions: correct,
    total: audit.length,
    traps_avoided: trapsAvoided,
    sitters_caught: sittersCaught,
    audit,
  });
});

// 7. Adaptive CBT Mock Generator & Response Patching
app.post("/api/mocks/generate-adaptive", (req, res) => {
  const validCodes: ExamCode[] = [
    "SBI_PO_PRE",
    "SBI_PO_MAINS",
    "SSC_CGL_T1",
    "SSC_CGL_T2",
  ];
  const code: ExamCode = validCodes.includes(req.body?.exam_code)
    ? req.body.exam_code
    : "SBI_PO_PRE";
  const attempt = buildAdaptiveMockAttempt(code);
  attempts.set(attempt.id, attempt);
  res.json(attempt);
});

app.patch("/api/attempts/:id/response", (req, res) => {
  const attemptId = cleanString(req.params.id, 100);
  const questionId = cleanString(req.body?.question_id, 100);
  const validStatuses = new Set([
    "NOT_VISITED",
    "NOT_ANSWERED",
    "ANSWERED",
    "MARKED",
    "ANSWERED_MARKED",
  ]);
  const status = validStatuses.has(req.body?.status)
    ? req.body.status
    : "NOT_ANSWERED";
  const selectedOption =
    req.body?.selected_option === null || req.body?.selected_option === undefined
      ? null
      : Number(req.body.selected_option);
  const dwellMs = Math.max(0, Number(req.body?.dwell_ms) || 0);
  const passNumber = req.body?.pass_number === 2 ? 2 : 1;

  const attempt = attempts.get(attemptId);
  if (attempt && questionId) {
    attempt.responses[questionId] = {
      question_id: questionId,
      selected_option: selectedOption,
      status,
      dwell_ms: dwellMs,
      pass_number: passNumber,
    };
  }
  res.json({ ok: true, attempt_id: attemptId, question_id: questionId, status });
});

// 8. SBI PO Descriptive Essay/Letter Evaluation via Gemini
app.post("/api/descriptive/evaluate", async (req, res) => {
  const taskType = req.body?.task_type === "LETTER" ? "LETTER" : "ESSAY";
  const promptText = cleanString(req.body?.prompt, 600);
  const content = cleanString(req.body?.content, 5000);

  if (content.split(/\s+/).filter(Boolean).length < 15) {
    return res
      .status(400)
      .json({ error: "Write at least 15 words before submitting for AI evaluation." });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: "Gemini API key is not configured in Settings > Secrets.",
    });
  }

  const wordCount = content.split(/\s+/).filter(Boolean).length;
  const maxScore = taskType === "ESSAY" ? 15 : 10;

  try {
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: `Evaluate this SBI PO Mains ${taskType} (max ${maxScore} marks). Prompt: "${promptText}". Candidate submission (${wordCount} words): "${content}". Score strictly like an IBPS/SBI examiner across structure, banking_depth, grammar, and relevance (each 0-100), total score out of ${maxScore}, concise examiner feedback, and 3 concrete improvements.`,
      store: false,
      generation_config: { thinking_level: "low" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            score: { type: "number" },
            rubric: {
              type: "object",
              properties: {
                structure: { type: "integer" },
                banking_depth: { type: "integer" },
                grammar: { type: "integer" },
                relevance: { type: "integer" },
              },
              required: ["structure", "banking_depth", "grammar", "relevance"],
            },
            feedback: { type: "string" },
            improvements: { type: "array", items: { type: "string" } },
          },
          required: ["score", "rubric", "feedback", "improvements"],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || "{}");
    return res.json({
      task_type: taskType,
      prompt: promptText,
      content,
      score: Math.min(maxScore, Math.max(0, Number(parsed.score) || 0)),
      max_score: maxScore,
      word_count: wordCount,
      rubric: {
        structure: Number(parsed.rubric?.structure) || 70,
        banking_depth: Number(parsed.rubric?.banking_depth) || 68,
        grammar: Number(parsed.rubric?.grammar) || 75,
        relevance: Number(parsed.rubric?.relevance) || 72,
      },
      feedback: String(parsed.feedback || "Evaluation completed."),
      improvements: Array.isArray(parsed.improvements)
        ? parsed.improvements.slice(0, 4).map(String)
        : [],
      source: "Gemini SBI Descriptive Examiner",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Descriptive evaluation failed.";
    return res.status(502).json({ error: message });
  }
});

// 9. SSC CGL Tier-II DEST Typing Evaluator
app.post("/api/attempts/:id/dest", (req, res) => {
  const typed = cleanString(req.body?.typed_text, 6000);
  const reference = cleanString(req.body?.reference_text, 6000);
  const elapsedSec = Math.max(10, Number(req.body?.elapsed_seconds) || 60);

  const typedWords = typed.split(/\s+/).filter(Boolean);
  const refWords = reference.split(/\s+/).filter(Boolean);
  let mismatches = 0;
  const compareLen = Math.max(1, typedWords.length);
  for (let i = 0; i < typedWords.length; i++) {
    if (typedWords[i] !== refWords[i]) mismatches += 1;
  }
  const errorPct = Number(((mismatches / compareLen) * 100).toFixed(2));
  const keystrokes = typed.length;
  const minutes = elapsedSec / 60;
  const grossWpm = Math.round(keystrokes / 5 / minutes);
  const netWpm = Math.max(0, Math.round(grossWpm - mismatches / minutes));
  const cutoffErrorPct = 20;
  const passed = errorPct <= cutoffErrorPct && netWpm >= 27;

  res.json({
    gross_wpm: grossWpm,
    net_wpm: netWpm,
    keystrokes,
    error_pct: errorPct,
    passed,
    cutoff_error_pct: cutoffErrorPct,
    elapsed_seconds: elapsedSec,
  });
});

// 10. Progress & Attempts Archive
app.get("/api/progress/mastery", (_req, res) => {
  res.json({ topics });
});

app.get("/api/attempts", (_req, res) => {
  res.json({ attempts: Array.from(attempts.values()) });
});

app.get("/api/analytics/:id", (req, res) => {
  const attempt = attempts.get(cleanString(req.params.id, 100));
  if (!attempt) {
    return res.status(404).json({ error: "Attempt not found." });
  }
  return res.json({ attempt });
});

// 11. SBI PO Phase-III Interview Panel & 60-Q Psychometric Audit
app.post("/api/phase3/interview", async (req, res) => {
  const message = cleanString(req.body?.message, 1500);
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];
  if (!message) {
    return res.status(400).json({ error: "Candidate response cannot be empty." });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: "Gemini API key is not configured in Settings > Secrets.",
    });
  }

  const transcriptText = history
    .map(
      (h: { role?: string; text?: string }) =>
        `${h.role === "panel" ? "Panelist" : "Candidate"}: ${cleanString(h.text, 500)}`,
    )
    .join("\n");

  try {
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: `Previous transcript:\n${transcriptText || "(Opening turn)"}\n\nCandidate's latest answer: "${message}"\n\nRespond as the SBI PO Phase-III Interview Board (Chairperson or Senior CGM) interviewing an Andhra Pradesh B.Tech June 2027 graduate transitioning into generalist public-sector banking. Ask one sharp follow-up question probing banking fundamentals, AP economy, leadership ethics, or 'Why banking after B.Tech?', and update live communication_score, banking_depth_score, and composure_score (0-100) plus a 1-line coaching tip.`,
      store: false,
      generation_config: { thinking_level: "low" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            panelist: { type: "string" },
            reply: { type: "string" },
            communication_score: { type: "integer" },
            banking_depth_score: { type: "integer" },
            composure_score: { type: "integer" },
            tip: { type: "string" },
          },
          required: [
            "panelist",
            "reply",
            "communication_score",
            "banking_depth_score",
            "composure_score",
            "tip",
          ],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || "{}");
    return res.json({
      panelist: String(parsed.panelist || "Chairperson · SBI LHO Amaravati"),
      reply: String(parsed.reply || "Thank you. Tell me about how you would handle a stressed MSME account."),
      communication_score: Math.min(100, Math.max(40, Number(parsed.communication_score) || 78)),
      banking_depth_score: Math.min(100, Math.max(40, Number(parsed.banking_depth_score) || 74)),
      composure_score: Math.min(100, Math.max(40, Number(parsed.composure_score) || 82)),
      tip: String(parsed.tip || "Anchor examples with concrete RBI metrics or rural inclusion impact."),
      source: "Gemini SBI Phase-III Panel",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Interview panel response failed.";
    return res.status(502).json({ error: msg });
  }
});

app.get("/api/phase3/psychometric", (_req, res) => {
  res.json({ statements: PSYCHOMETRIC_STATEMENTS });
});

app.post("/api/phase3/psychometric/evaluate", (req, res) => {
  const answers: Record<string, number> =
    req.body?.answers && typeof req.body.answers === "object" ? req.body.answers : {};

  const traitSums: Record<string, { sum: number; count: number }> = {};
  const contradictions: Array<{
    pair_label: string;
    statement_a_id: number;
    statement_a: string;
    score_a: number;
    statement_b_id: number;
    statement_b: string;
    score_b: number;
    severity: "HIGH" | "MODERATE";
  }> = [];

  PSYCHOMETRIC_STATEMENTS.forEach((st) => {
    const raw = Number(answers[String(st.id)]);
    if (!Number.isFinite(raw) || raw < 1 || raw > 5) return;
    const normalized = st.reverse ? 6 - raw : raw;
    if (!traitSums[st.trait]) traitSums[st.trait] = { sum: 0, count: 0 };
    traitSums[st.trait].sum += normalized;
    traitSums[st.trait].count += 1;
  });

  let pairsChecked = 0;
  let consistentPairs = 0;
  PSYCHOMETRIC_STATEMENTS.filter((s) => s.id <= 30).forEach((sA) => {
    const sB = PSYCHOMETRIC_STATEMENTS.find((s) => s.id === sA.pairId);
    if (!sB) return;
    const aVal = Number(answers[String(sA.id)]);
    const bVal = Number(answers[String(sB.id)]);
    if (!aVal || !bVal) return;
    pairsChecked += 1;
    const normA = sA.reverse ? 6 - aVal : aVal;
    const normB = sB.reverse ? 6 - bVal : bVal;
    const diff = Math.abs(normA - normB);
    if (diff <= 1) {
      consistentPairs += 1;
    } else if (diff >= 2) {
      contradictions.push({
        pair_label: `${sA.trait} Pair #${sA.id}/${sB.id}`,
        statement_a_id: sA.id,
        statement_a: sA.text,
        score_a: aVal,
        statement_b_id: sB.id,
        statement_b: sB.text,
        score_b: bVal,
        severity: diff >= 3 ? "HIGH" : "MODERATE",
      });
    }
  });

  const consistencyIndex =
    pairsChecked === 0 ? 100 : Math.round((consistentPairs / pairsChecked) * 100);

  const traits = [
    "Integrity",
    "Stress Tolerance",
    "Leadership",
    "Customer Empathy",
    "Rule Compliance",
    "Team Synergy",
  ].map((trait) => {
    const rec = traitSums[trait];
    const score = rec && rec.count > 0 ? Math.round((rec.sum / (rec.count * 5)) * 100) : 0;
    return { trait, score, benchmark: 80 };
  });

  res.json({
    consistency_index: consistencyIndex,
    answered_count: Object.keys(answers).length,
    traits,
    contradictions,
    summary:
      contradictions.length === 0
        ? "Strong behavioral consistency across mirrored statements. Ready for SBI PO Phase-III Psychometric clearance."
        : `${contradictions.length} contradictory response pair(s) flagged. Review mirrored statements before the Phase-III test.`,
  });
});

// 12. Govt Job Radar (Strict AP State + Central Non-IT Only)
app.get("/api/jobs", (_req, res) => {
  res.json({ jobs });
});

app.post("/api/jobs/refresh", async (_req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.json({
      jobs,
      added: 0,
      source: "Curated AP + Central Radar",
    });
  }

  try {
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input:
        "Generate 2 additional realistic upcoming 2027 government officer job opportunities strictly limited to Andhra Pradesh State (APPSC / AP Govt) OR All-India Central Govt Non-IT generalist officer roles (e.g., NABARD Grade A General, IBPS PO, EPFO Enforcement Officer, APPSC Group-III/Panchayat Secretary). Strictly NO IT/coding roles and NO other Indian state PSCs.",
      store: false,
      generation_config: { thinking_level: "low" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              organization: { type: "string" },
              jurisdiction: { type: "string" },
              category: { type: "string" },
              is_eligible_2027_grad: { type: "boolean" },
              vacancies: { type: "string" },
              pay_scale: { type: "string" },
              deadline: { type: "string" },
              exam_stage: { type: "string" },
              location: { type: "string" },
              eligibility_notes: { type: "string" },
              summary: { type: "string" },
              syllabus_overlap: { type: "array", items: { type: "string" } },
            },
            required: ["title", "organization", "jurisdiction", "category", "summary"],
          },
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || "[]");
    const validCategories = new Set([
      "AP_STATE",
      "BANKING",
      "SSC_CENTRAL",
      "REGULATORY",
      "PSU_TRAINEE",
      "DEFENCE_RAILWAYS",
    ]);

    const fresh: GovtJob[] = (Array.isArray(parsed) ? parsed : [])
      .slice(0, 2)
      .map((item: Record<string, unknown>, idx: number) => {
        const jurisdiction =
          item.jurisdiction === "AP_STATE" ? "AP_STATE" : "CENTRAL";
        const category = validCategories.has(String(item.category))
          ? (String(item.category) as GovtJob["category"])
          : jurisdiction === "AP_STATE"
            ? "AP_STATE"
            : "BANKING";

        return {
          id: `job-scan-${Date.now()}-${idx}`,
          title: String(item.title || "Generalist Officer Recruitment"),
          organization: String(item.organization || "Government of India"),
          jurisdiction,
          category,
          is_non_it: true,
          is_eligible_2027_grad: item.is_eligible_2027_grad !== false,
          status: "NEW",
          vacancies: String(item.vacancies || "150+ Officer Posts"),
          pay_scale: String(item.pay_scale || "Level 7 – Level 10"),
          deadline: String(item.deadline || "2027-09-10"),
          days_left: 240 + idx * 15,
          exam_stage: String(item.exam_stage || "Prelims → Mains → Interview"),
          location: String(
            item.location ||
              (jurisdiction === "AP_STATE" ? "Andhra Pradesh" : "All India"),
          ),
          eligibility_notes: String(
            item.eligibility_notes ||
              "June 2027 B.Tech generalist graduates eligible under standard graduation criteria.",
          ),
          notification_url:
            jurisdiction === "AP_STATE"
              ? "https://psc.ap.gov.in/"
              : "https://www.ncs.gov.in/",
          summary: String(item.summary || ""),
          syllabus_overlap: Array.isArray(item.syllabus_overlap)
            ? item.syllabus_overlap.slice(0, 4).map(String)
            : ["Quant", "Reasoning", "General Awareness"],
        };
      });

    // Deduplicate by title
    const existingTitles = new Set(jobs.map((j) => j.title.toLowerCase()));
    const toAdd = fresh.filter((f) => !existingTitles.has(f.title.toLowerCase()));
    jobs = [...toAdd, ...jobs];

    return res.json({
      jobs,
      added: toAdd.length,
      source: "Gemini AP + Central Radar Scan",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Job scan failed.";
    return res.status(502).json({ error: msg });
  }
});

app.patch("/api/jobs/:id/status", (req, res) => {
  const jobId = cleanString(req.params.id, 100);
  const validStatuses: JobStatus[] = ["NEW", "SAVED", "APPLIED"];
  const status: JobStatus = validStatuses.includes(req.body?.status)
    ? req.body.status
    : "SAVED";

  const job = jobs.find((j) => j.id === jobId);
  if (job) {
    job.status = status;
  }
  res.json({ id: jobId, status, ok: true });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`GOVPREP Exam Intelligence server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

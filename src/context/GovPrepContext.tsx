import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  INITIAL_ARCHIVED_ATTEMPTS,
  INITIAL_DAILY_CAPSULE,
  INITIAL_JOBS,
  INITIAL_PRACTICE_QUESTIONS,
  INITIAL_SYLLABUS_TOPICS,
} from "../data/seedData";
import {
  generateAdaptiveMock,
  patchJobStatus,
} from "../lib/api";
import type {
  DailyCapsule,
  ExamCode,
  GovtJob,
  InterviewTurn,
  JobStatus,
  MockAttempt,
  PracticeQuestion,
  SyllabusTopic,
} from "../types";

const STORAGE_KEY = "govprep_exam_intelligence_v2";

interface PersistedState {
  streak: number;
  xp: number;
  topics: SyllabusTopic[];
  questions: PracticeQuestion[];
  dailyCapsule: DailyCapsule;
  vocabDoneIds: string[];
  attempts: MockAttempt[];
  jobs: GovtJob[];
  psychometricAnswers: Record<string, number>;
  interviewHistory: InterviewTurn[];
  interviewScores: {
    communication: number;
    bankingDepth: number;
    composure: number;
  };
}

const DEFAULT_INTERVIEW_HISTORY: InterviewTurn[] = [
  {
    id: "turn-0",
    role: "panel",
    panelist: "Chairperson · SBI LHO Amaravati",
    text: "Good morning. You are graduating with a B.Tech from Andhra Pradesh in June 2027. Why choose generalist public-sector banking as an SBI Probationary Officer over software engineering, and how do you view SBI's role in AP's rural and MSME growth?",
    timestamp: "09:00",
  },
];

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        streak: typeof parsed.streak === "number" ? parsed.streak : 14,
        xp: typeof parsed.xp === "number" ? parsed.xp : 2480,
        topics:
          Array.isArray(parsed.topics) && parsed.topics.length > 0
            ? parsed.topics
            : INITIAL_SYLLABUS_TOPICS,
        questions:
          Array.isArray(parsed.questions) && parsed.questions.length > 0
            ? parsed.questions
            : INITIAL_PRACTICE_QUESTIONS,
        dailyCapsule: parsed.dailyCapsule ?? INITIAL_DAILY_CAPSULE,
        vocabDoneIds: Array.isArray(parsed.vocabDoneIds)
          ? parsed.vocabDoneIds
          : ["v1", "v2"],
        attempts:
          Array.isArray(parsed.attempts) && parsed.attempts.length > 0
            ? parsed.attempts
            : INITIAL_ARCHIVED_ATTEMPTS,
        jobs:
          Array.isArray(parsed.jobs) && parsed.jobs.length > 0
            ? parsed.jobs
            : INITIAL_JOBS,
        psychometricAnswers:
          parsed.psychometricAnswers && typeof parsed.psychometricAnswers === "object"
            ? parsed.psychometricAnswers
            : {
                "1": 5,
                "2": 5,
                "6": 4,
                "11": 4,
                "16": 5,
                "21": 5,
                "26": 4,
                "31": 1,
                "32": 1,
              },
        interviewHistory:
          Array.isArray(parsed.interviewHistory) && parsed.interviewHistory.length > 0
            ? parsed.interviewHistory
            : DEFAULT_INTERVIEW_HISTORY,
        interviewScores: parsed.interviewScores ?? {
          communication: 81,
          bankingDepth: 74,
          composure: 84,
        },
      };
    }
  } catch {
    // Fallback cleanly to defaults
  }

  return {
    streak: 14,
    xp: 2480,
    topics: INITIAL_SYLLABUS_TOPICS,
    questions: INITIAL_PRACTICE_QUESTIONS,
    dailyCapsule: INITIAL_DAILY_CAPSULE,
    vocabDoneIds: ["v1", "v2"],
    attempts: INITIAL_ARCHIVED_ATTEMPTS,
    jobs: INITIAL_JOBS,
    psychometricAnswers: {
      "1": 5,
      "2": 5,
      "6": 4,
      "11": 4,
      "16": 5,
      "21": 5,
      "26": 4,
      "31": 1,
      "32": 1,
    },
    interviewHistory: DEFAULT_INTERVIEW_HISTORY,
    interviewScores: {
      communication: 81,
      bankingDepth: 74,
      composure: 84,
    },
  };
}

interface GovPrepContextValue extends PersistedState {
  route: string;
  navigate: (to: string) => void;
  paletteOpen: boolean;
  setPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;
  selectedTopicId: string;
  setSelectedTopicId: (id: string) => void;
  launchingMock: ExamCode | null;
  toast: string | null;
  showToast: (msg: string) => void;
  addXp: (amount: number) => void;
  bumpStreak: () => void;
  updateTopic: (topicId: string, patch: Partial<SyllabusTopic>) => void;
  prependQuestions: (items: PracticeQuestion[]) => void;
  setDailyCapsule: (capsule: DailyCapsule) => void;
  toggleVocabDone: (id: string) => void;
  launchAdaptiveMock: (examCode: ExamCode) => Promise<void>;
  upsertAttempt: (attempt: MockAttempt) => void;
  setJobsList: (jobs: GovtJob[]) => void;
  updateJobStatus: (jobId: string, status: JobStatus) => Promise<void>;
  setPsychometricAnswer: (id: number, value: number) => void;
  resetPsychometric: () => void;
  appendInterviewTurns: (
    turns: InterviewTurn[],
    scores?: { communication: number; bankingDepth: number; composure: number },
  ) => void;
  resetInterview: () => void;
}

const GovPrepContext = createContext<GovPrepContextValue | null>(null);

export function GovPrepProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [route, setRoute] = useState<string>(() => window.location.pathname || "/");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    () => state.topics[0]?.id ?? "quant-di-caselet",
  );
  const [launchingMock, setLaunchingMock] = useState<ExamCode | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname || "/");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const navigate = useCallback((to: string) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, "", to);
    }
    setRoute(to);
  }, []);

  const addXp = useCallback((amount: number) => {
    setState((prev) => ({ ...prev, xp: prev.xp + amount }));
  }, []);

  const bumpStreak = useCallback(() => {
    setState((prev) => ({ ...prev, streak: prev.streak + 1 }));
  }, []);

  const updateTopic = useCallback(
    (topicId: string, patch: Partial<SyllabusTopic>) => {
      setState((prev) => ({
        ...prev,
        topics: prev.topics.map((t) =>
          t.id === topicId ? { ...t, ...patch } : t,
        ),
      }));
    },
    [],
  );

  const prependQuestions = useCallback((items: PracticeQuestion[]) => {
    if (items.length === 0) return;
    setState((prev) => ({
      ...prev,
      questions: [...items, ...prev.questions],
    }));
  }, []);

  const setDailyCapsule = useCallback((dailyCapsule: DailyCapsule) => {
    setState((prev) => ({ ...prev, dailyCapsule }));
  }, []);

  const toggleVocabDone = useCallback((id: string) => {
    setState((prev) => {
      const exists = prev.vocabDoneIds.includes(id);
      return {
        ...prev,
        vocabDoneIds: exists
          ? prev.vocabDoneIds.filter((x) => x !== id)
          : [...prev.vocabDoneIds, id],
        xp: exists ? prev.xp : prev.xp + 20,
      };
    });
  }, []);

  const upsertAttempt = useCallback((attempt: MockAttempt) => {
    setState((prev) => {
      const idx = prev.attempts.findIndex((a) => a.id === attempt.id);
      if (idx === -1) {
        return { ...prev, attempts: [attempt, ...prev.attempts] };
      }
      const next = [...prev.attempts];
      next[idx] = attempt;
      return { ...prev, attempts: next };
    });
  }, []);

  const launchAdaptiveMock = useCallback(
    async (examCode: ExamCode) => {
      setLaunchingMock(examCode);
      try {
        const attempt = await generateAdaptiveMock(examCode);
        upsertAttempt(attempt);
        navigate(`/mock/${attempt.id}`);
      } finally {
        setLaunchingMock(null);
      }
    },
    [navigate, upsertAttempt],
  );

  const setJobsList = useCallback((jobs: GovtJob[]) => {
    setState((prev) => ({ ...prev, jobs }));
  }, []);

  const updateJobStatus = useCallback(
    async (jobId: string, status: JobStatus) => {
      setState((prev) => ({
        ...prev,
        jobs: prev.jobs.map((j) => (j.id === jobId ? { ...j, status } : j)),
      }));
      await patchJobStatus(jobId, status);
      showToast(
        status === "APPLIED"
          ? "Marked opportunity as Applied"
          : status === "SAVED"
            ? "Saved to your AP + Central watchlist"
            : "Reset opportunity status",
      );
    },
    [showToast],
  );

  const setPsychometricAnswer = useCallback((id: number, value: number) => {
    setState((prev) => ({
      ...prev,
      psychometricAnswers: {
        ...prev.psychometricAnswers,
        [String(id)]: value,
      },
    }));
  }, []);

  const resetPsychometric = useCallback(() => {
    setState((prev) => ({ ...prev, psychometricAnswers: {} }));
  }, []);

  const appendInterviewTurns = useCallback(
    (
      turns: InterviewTurn[],
      scores?: { communication: number; bankingDepth: number; composure: number },
    ) => {
      setState((prev) => ({
        ...prev,
        interviewHistory: [...prev.interviewHistory, ...turns],
        interviewScores: scores ?? prev.interviewScores,
      }));
    },
    [],
  );

  const resetInterview = useCallback(() => {
    setState((prev) => ({
      ...prev,
      interviewHistory: DEFAULT_INTERVIEW_HISTORY,
      interviewScores: { communication: 81, bankingDepth: 74, composure: 84 },
    }));
  }, []);

  const value = useMemo<GovPrepContextValue>(
    () => ({
      ...state,
      route,
      navigate,
      paletteOpen,
      setPaletteOpen,
      selectedTopicId,
      setSelectedTopicId,
      launchingMock,
      toast,
      showToast,
      addXp,
      bumpStreak,
      updateTopic,
      prependQuestions,
      setDailyCapsule,
      toggleVocabDone,
      launchAdaptiveMock,
      upsertAttempt,
      setJobsList,
      updateJobStatus,
      setPsychometricAnswer,
      resetPsychometric,
      appendInterviewTurns,
      resetInterview,
    }),
    [
      state,
      route,
      navigate,
      paletteOpen,
      selectedTopicId,
      launchingMock,
      toast,
      showToast,
      addXp,
      bumpStreak,
      updateTopic,
      prependQuestions,
      setDailyCapsule,
      toggleVocabDone,
      launchAdaptiveMock,
      upsertAttempt,
      setJobsList,
      updateJobStatus,
      setPsychometricAnswer,
      resetPsychometric,
      appendInterviewTurns,
      resetInterview,
    ],
  );

  return (
    <GovPrepContext.Provider value={value}>{children}</GovPrepContext.Provider>
  );
}

export function useGovPrep() {
  const ctx = useContext(GovPrepContext);
  if (!ctx) throw new Error("useGovPrep must be used inside GovPrepProvider");
  return ctx;
}

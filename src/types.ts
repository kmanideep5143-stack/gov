export type ExamTrack = "COMMON" | "SBI_PO" | "SSC_CGL";

export type DiagnosisType =
  | "CRITICAL_WEAK"
  | "SPEED_BOTTLENECK"
  | "CARELESS_TRAP"
  | "OPTIMAL";

export type ExamCode =
  | "SBI_PO_PRE"
  | "SBI_PO_MAINS"
  | "SSC_CGL_T1"
  | "SSC_CGL_T2";

// Exact FastAPI CBT response statuses
export type CBTStatus =
  | "NOT_VISITED"
  | "NOT_ANSWERED"
  | "ANSWERED"
  | "MARKED"
  | "ANSWERED_MARKED";

export type JobJurisdiction = "AP_STATE" | "CENTRAL";

export type JobCategory =
  | "AP_STATE"
  | "BANKING"
  | "SSC_CENTRAL"
  | "REGULATORY"
  | "PSU_TRAINEE"
  | "DEFENCE_RAILWAYS";

export type JobStatus = "NEW" | "SAVED" | "APPLIED";

export interface SyllabusTopic {
  id: string;
  subject: string;
  title: string;
  track: ExamTrack;
  mastery_pct: number;
  accuracy_pct: number;
  avg_solve_sec: number;
  target_solve_sec: number;
  diagnosis: DiagnosisType;
  ai_vaulted: boolean;
  subtopics: string[];
  lesson_markdown: string;
  due_reviews: number;
}

export interface DITableData {
  title: string;
  subtitle?: string;
  headers: string[];
  rows: Array<Array<string | number>>;
  chartData?: Array<{ label: string; primary: number; secondary?: number }>;
  chartPrimaryLabel?: string;
  chartSecondaryLabel?: string;
}

export interface PracticeQuestion {
  id: string;
  subject: string;
  topic_id: string;
  topic_name: string;
  exam_track: ExamTrack;
  difficulty: "EASY" | "MODERATE" | "HARD";
  target_sec: number;
  stem: string;
  passage?: string;
  di_table?: DITableData;
  options: string[];
  correct_option: number;
  explanation: string;
}

export interface MentalMathDrill {
  id: string;
  category: "SQUARES" | "CUBES" | "FRACTION_PCT" | "VEDIC_MULT";
  prompt: string;
  answer: string;
  hint: string;
  target_ms: number;
}

export interface DailyBullet {
  id: string;
  tag: "RBI" | "BANKING" | "SSC_STATIC" | "AP_STATE" | "ECONOMY";
  headline: string;
  detail: string;
}

export interface CapsuleQuizItem {
  id: string;
  question: string;
  options: string[];
  correct_option: number;
  explanation: string;
}

export interface DailyCapsule {
  date: string;
  bullets: DailyBullet[];
  quiz: CapsuleQuizItem[];
  source: string;
}

export interface VocabItem {
  id: string;
  word: string;
  partOfSpeech: string;
  meaning: string;
  examContext: string;
  synonyms: string[];
  clozeSentence: string;
  clozeOptions: string[];
  correctOption: number;
}

export interface TriageItem {
  id: string;
  subject: string;
  topic: string;
  exam_tag: string;
  preview: string;
  recommended_action: "ATTEMPT" | "SKIP";
  expected_solve_sec: number;
  reason: string;
}

export interface TriageDecision {
  item_id: string;
  action: "ATTEMPT" | "SKIP";
  decision_ms: number;
}

export interface TriageAuditRow {
  item_id: string;
  topic: string;
  action: "ATTEMPT" | "SKIP";
  recommended_action: "ATTEMPT" | "SKIP";
  is_optimal: boolean;
  decision_ms: number;
  reason: string;
}

export interface TriageScoreResult {
  selection_iq: number;
  correct_decisions: number;
  total: number;
  traps_avoided: number;
  sitters_caught: number;
  audit: TriageAuditRow[];
}

export interface MockSection {
  id: string;
  name: string;
  duration_sec: number;
  marks_correct: number;
  marks_wrong: number;
  question_ids: string[];
}

export interface CBTResponseRecord {
  question_id: string;
  selected_option: number | null;
  status: CBTStatus;
  dwell_ms: number;
  pass_number: 1 | 2;
  visited_marked_before?: boolean;
}

export interface DescriptiveEvalResult {
  task_type: "ESSAY" | "LETTER";
  prompt: string;
  content: string;
  score: number;
  max_score: number;
  word_count: number;
  rubric: {
    structure: number;
    banking_depth: number;
    grammar: number;
    relevance: number;
  };
  feedback: string;
  improvements: string[];
  source: string;
}

export interface DESTResult {
  gross_wpm: number;
  net_wpm: number;
  keystrokes: number;
  error_pct: number;
  passed: boolean;
  cutoff_error_pct: number;
  elapsed_seconds: number;
}

export interface MockAttempt {
  id: string;
  exam_code: ExamCode;
  title: string;
  created_at: string;
  submitted_at?: string;
  status: "IN_PROGRESS" | "SUBMITTED";
  cutoff_score: number;
  max_score: number;
  sections: MockSection[];
  questions: PracticeQuestion[];
  responses: Record<string, CBTResponseRecord>;
  descriptive?: DescriptiveEvalResult;
  dest?: DESTResult;
  computer_score_pct?: number;
}

export interface ScatterPoint {
  question_id: string;
  label: string;
  subject: string;
  time_sec: number;
  accuracy: 0 | 100;
  difficulty: "EASY" | "MODERATE" | "HARD";
  pass_number: 1 | 2;
  quadrant: "SITTER_ACE" | "SLOW_WIN" | "CARELESS_RUSH" | "TIME_TRAP";
}

export interface AttemptAnalytics {
  attempt_id: string;
  exam_code: ExamCode;
  title: string;
  projected_score: number;
  max_score: number;
  cutoff_score: number;
  accuracy_pct: number;
  unreached_easy: number;
  time_traps_over_90s: number;
  pass1_attempted: number;
  pass1_accuracy: number;
  pass2_revisited: number;
  pass2_accuracy: number;
  dual_pass?: {
    computer_score_pct: number;
    computer_cutoff_pct: number;
    computer_passed: boolean;
    dest_error_pct: number;
    dest_cutoff_pct: number;
    dest_passed: boolean;
    overall_qualified: boolean;
  };
  section_breakdown: Array<{
    name: string;
    score: number;
    max_score: number;
    accuracy: number;
    avg_sec: number;
  }>;
  scatter_points: ScatterPoint[];
}

export interface InterviewTurn {
  id: string;
  role: "panel" | "candidate";
  panelist?: string;
  text: string;
  timestamp: string;
  tip?: string;
}

export interface PsychometricStatement {
  id: number;
  text: string;
  trait:
    | "Integrity"
    | "Stress Tolerance"
    | "Leadership"
    | "Customer Empathy"
    | "Rule Compliance"
    | "Team Synergy";
  pairId?: number;
  reverse?: boolean;
}

export interface PsychometricEvaluation {
  consistency_index: number;
  answered_count: number;
  traits: Array<{
    trait: string;
    score: number;
    benchmark: number;
  }>;
  contradictions: Array<{
    pair_label: string;
    statement_a_id: number;
    statement_a: string;
    score_a: number;
    statement_b_id: number;
    statement_b: string;
    score_b: number;
    severity: "HIGH" | "MODERATE";
  }>;
  summary: string;
}

export interface GovtJob {
  id: string;
  title: string;
  organization: string;
  jurisdiction: JobJurisdiction;
  category: JobCategory;
  is_non_it: boolean;
  is_eligible_2027_grad: boolean;
  status: JobStatus;
  vacancies: string;
  pay_scale: string;
  deadline: string;
  days_left: number;
  exam_stage: string;
  location: string;
  eligibility_notes: string;
  notification_url: string;
  summary: string;
  syllabus_overlap: string[];
}

export type AppRoute =
  | "/"
  | "/syllabus"
  | "/warmup"
  | "/practice"
  | "/practice/triage"
  | "/progress"
  | "/phase3"
  | "/jobs"
  | `/mock/${string}`
  | `/analytics/${string}`;

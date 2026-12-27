import type {
  DailyCapsule,
  ExamCode,
  GovtJob,
  MentalMathDrill,
  MockAttempt,
  PracticeQuestion,
  PsychometricStatement,
  SyllabusTopic,
  TriageItem,
  VocabItem,
} from "../types";

export const INITIAL_SYLLABUS_TOPICS: SyllabusTopic[] = [
  {
    id: "quant-di-caselet",
    subject: "Data Interpretation",
    title: "Tabular, Missing & Caselet DI",
    track: "SBI_PO",
    mastery_pct: 58,
    accuracy_pct: 64,
    avg_solve_sec: 74,
    target_solve_sec: 48,
    diagnosis: "SPEED_BOTTLENECK",
    ai_vaulted: true,
    due_reviews: 4,
    subtopics: [
      "Missing Table DI",
      "Radar & Funnel Charts",
      "Venn Diagram Caselets",
      "Income-Expenditure Ratios",
    ],
    lesson_markdown: `## High-Yield DI Framework for SBI PO Pre & Mains

Data Interpretation accounts for **45%–55% of SBI PO Quantitative marks**. Toppers never compute exact decimals first—they lock in ratio anchors and approximation bounds.

### 1. Core Percentage-to-Fraction Anchors
Memorize reciprocal conversions to cut calculation time by 60%:

$$\\frac{1}{7} = 14.28\\%, \\quad \\frac{1}{11} = 9.09\\%, \\quad \\frac{1}{12} = 8.33\\%, \\quad \\frac{1}{15} = 6.67\\%$$

### 2. Base-Shift Formula for YoY Growth
When comparing Branch A ($V_1$) vs Branch B ($V_2$) across financial quarters:

$$\\text{Percentage Change} = \\frac{V_2 - V_1}{V_1} \\times 100, \\qquad \\text{Net Successive} = a + b + \\frac{ab}{100}$$

### 3. Topper Two-Pass DI Protocol
- **Pass 1 (15 seconds):** Scan column totals, units (in lakhs vs crores), and note footnotes.
- **Pass 2 (40s/Q):** Solve ratio & direct-difference items first; mark multi-variable weighted averages for Pass 2 revisit.`,
  },
  {
    id: "di-radar-funnel",
    subject: "Data Interpretation",
    title: "Pie, Radar & Probability DI Sets",
    track: "SBI_PO",
    mastery_pct: 51,
    accuracy_pct: 60,
    avg_solve_sec: 81,
    target_solve_sec: 55,
    diagnosis: "CRITICAL_WEAK",
    ai_vaulted: false,
    due_reviews: 3,
    subtopics: [
      "Double Pie Degree-to-% Conversion",
      "Funnel Conversion Drop-offs",
      "Time-Work Based DI",
      "Mensuration Data Graphs",
    ],
    lesson_markdown: `## Mains-Grade Pie, Funnel & Variable DI

Convert degree distributions directly using the anchor:

$$360^\\circ = 100\\% \\implies 18^\\circ = 5\\%, \\quad 3.6^\\circ = 1\\%$$

### Skip-in-15s Trigger
If a double pie chart leaves **both** totals as variables without a direct difference bridge, mark for Pass 2 revisit immediately.`,
  },
  {
    id: "quant-arithmetic-mix",
    subject: "Quantitative Aptitude",
    title: "Mixtures, Alligation & Profit-Loss",
    track: "COMMON",
    mastery_pct: 46,
    accuracy_pct: 55,
    avg_solve_sec: 68,
    target_solve_sec: 42,
    diagnosis: "CRITICAL_WEAK",
    ai_vaulted: true,
    due_reviews: 6,
    subtopics: [
      "Repeated Replacement",
      "Dishonest Dealer Markup",
      "Weighted Average Alligation",
      "Successive Discounts",
    ],
    lesson_markdown: `## Common Core Arithmetic: Repeated Replacement & Alligation

Appears in every **SBI PO**, **SSC CGL Tier-1/2**, and **APPSC Group-II** arithmetic block.

### 1. Repeated Replacement Formula
If a vessel has initial volume $V$ of pure liquid and $x$ units are replaced $n$ times:

$$\\text{Remaining Pure Quantity} = V \\left(1 - \\frac{x}{V}\\right)^n$$

### 2. Markup-Discount-Profit Identity
Directly links Cost Price ($CP$), Marked Price ($MP$), Discount ($d\\%$), and Profit ($p\\%$):

$$\\frac{MP}{CP} = \\frac{100 + p}{100 - d}$$

### 3. Exam Trap Checklist
- Always verify whether replacement volume $x$ is **constant** or changes per cycle.
- For dishonest weights, use ratio $\\frac{\\text{True Weight}}{\\text{False Weight}}$ directly as a multiplier on $SP/CP$.`,
  },
  {
    id: "quant-algebra-trig",
    subject: "Quantitative Aptitude",
    title: "Advanced Algebra, Geometry & Trig",
    track: "SSC_CGL",
    mastery_pct: 71,
    accuracy_pct: 78,
    avg_solve_sec: 49,
    target_solve_sec: 45,
    diagnosis: "OPTIMAL",
    ai_vaulted: true,
    due_reviews: 2,
    subtopics: [
      "Symmetric Identities",
      "Circle Secant-Tangent Theorems",
      "Maxima-Minima in Trig",
      "Mensuration 3D Frustum",
    ],
    lesson_markdown: `## SSC CGL Tier-II High-Speed Algebra & Geometry

Engineering grads hold a structural edge in SSC CGL Advanced Maths—convert it into sub-45s accuracy.

### 1. Reciprocal Power Ladder
Given $x + \\frac{1}{x} = k$:

$$x^2 + \\frac{1}{x^2} = k^2 - 2, \\qquad x^3 + \\frac{1}{x^3} = k^3 - 3k$$

### 2. Circle Power of a Point
For tangent $PT$ and secant $PAB$:

$$PT^2 = PA \\times PB$$

### 3. Value-Putting Discipline
When an identity holds for all $\\theta$, substitute $\\theta = 45^\\circ$ (avoiding $0/0$ denominators) to eliminate 3 options in under 15 seconds.`,
  },
  {
    id: "quant-time-speed-work",
    subject: "Quantitative Aptitude",
    title: "Time-Speed-Distance & Pipes",
    track: "COMMON",
    mastery_pct: 63,
    accuracy_pct: 61,
    avg_solve_sec: 59,
    target_solve_sec: 45,
    diagnosis: "CARELESS_TRAP",
    ai_vaulted: false,
    due_reviews: 3,
    subtopics: [
      "Boat & Stream Upstream/Downstream",
      "Circular Track Meeting Points",
      "Alternate-Day Work Efficiency",
      "Relative Speed Trains",
    ],
    lesson_markdown: `## Time, Speed, Distance & Efficiency Ratios

When distance is constant, speed and time are inversely proportional:

$$S_1 : S_2 = T_2 : T_1, \\qquad \\text{Avg Speed} = \\frac{2 S_1 S_2}{S_1 + S_2}$$

### Boat & Stream Quick Resolution
Let $u$ be boat speed in still water and $v$ be stream speed:

$$D = u + v, \\quad U = u - v \\implies u = \\frac{D + U}{2}, \\quad v = \\frac{D - U}{2}$$`,
  },
  {
    id: "reas-puzzles-seating",
    subject: "Reasoning Ability",
    title: "Floor, Box & Uncertain Seating Puzzles",
    track: "SBI_PO",
    mastery_pct: 52,
    accuracy_pct: 59,
    avg_solve_sec: 88,
    target_solve_sec: 55,
    diagnosis: "CRITICAL_WEAK",
    ai_vaulted: true,
    due_reviews: 5,
    subtopics: [
      "Parallel Row + Variable",
      "Flat-Floor Matrix",
      "Uncertain Linear Count",
      "Concentric Circular Arrangement",
    ],
    lesson_markdown: `## SBI PO Puzzle Architecture: Zero-Backtrack Method

Never draw more than **2 parallel projection cases**. If a puzzle spawns 4+ unconstrained cases within 30 seconds, mark and skip in Pass 1.

### Standard Anchor Priority
1. **Fixed End / Floor Anchors** ("A lives on an even-numbered floor below 4")
2. **Maximum Gap Connectors** ("Three persons sit between A and D")
3. **Negative Clues** stored compactly in margin shorthand ($B \\neq \\text{Floor } 1$).`,
  },
  {
    id: "reas-syllogism-ineq",
    subject: "Reasoning Ability",
    title: "Syllogism, Coded Inequalities & CR",
    track: "COMMON",
    mastery_pct: 81,
    accuracy_pct: 84,
    avg_solve_sec: 28,
    target_solve_sec: 30,
    diagnosis: "OPTIMAL",
    ai_vaulted: true,
    due_reviews: 1,
    subtopics: [
      "Only a Few Syllogisms",
      "Coded Inequalities",
      "Course of Action & Assumptions",
      "Blood Relation Coding",
    ],
    lesson_markdown: `## High-ROI Sitter Bank: Syllogism & Coded Inequalities

These 8–10 questions must be harvested in **under 4 minutes** during Pass 1.

### "Only a Few A are B" Dual Rule
- Always encodes **BOTH**: *Some A are B* **AND** *Some A are NOT B*.
- Therefore, *All A can be B* is **definitely false**, while *All B can be A* remains **possible**.`,
  },
  {
    id: "eng-rc-parajumble",
    subject: "English Language",
    title: "Reading Comprehension & Para-Jumbles",
    track: "SBI_PO",
    mastery_pct: 67,
    accuracy_pct: 70,
    avg_solve_sec: 54,
    target_solve_sec: 45,
    diagnosis: "SPEED_BOTTLENECK",
    ai_vaulted: true,
    due_reviews: 3,
    subtopics: [
      "RBI / Economist Editorial RC",
      "Inference & Tone Detection",
      "Mandatory Pair Para-Jumbles",
      "Word Swap & Starters",
    ],
    lesson_markdown: `## Editorial RC & Mandatory-Pair Para-Jumbles

Banking RC passages draw heavily from **RBI Monetary Policy statements, The Hindu Editorial, and Mint macro briefs**.

### Mandatory Pair Signals
- **Pronoun Antecedent:** *This policy / Such liquidity tightening* must follow the sentence introducing the policy.
- **Chronology & Contrast:** *However, Nonetheless, Conversely* signal an immediate directional pivot.`,
  },
  {
    id: "eng-grammar-cloze",
    subject: "English Language",
    title: "Error Spotting, Cloze & Active-Passive",
    track: "SSC_CGL",
    mastery_pct: 74,
    accuracy_pct: 72,
    avg_solve_sec: 32,
    target_solve_sec: 30,
    diagnosis: "CARELESS_TRAP",
    ai_vaulted: false,
    due_reviews: 2,
    subtopics: [
      "Subject-Verb Inversion",
      "Conditional Clauses",
      "Direct-Indirect Narration",
      "Idioms & One-Word Substitution",
    ],
    lesson_markdown: `## SSC CGL English Tier-II Precision Grammar

In SSC CGL Tier-II (45 questions × 3 marks = **135 marks**), careless sign-off on preposition pairs costs 4 marks per slip (+3 lost, -1 penalty).

### High-Frequency Inversion Structures
- *Scarcely / Hardly had + Subject + $V_3$ ... when + Past Simple*
- *No sooner did + Subject + $V_1$ ... than + Past Simple*`,
  },
  {
    id: "ga-banking-rbi",
    subject: "Banking & GA",
    title: "RBI Monetary Policy, Basel III & Banking",
    track: "SBI_PO",
    mastery_pct: 49,
    accuracy_pct: 58,
    avg_solve_sec: 22,
    target_solve_sec: 20,
    diagnosis: "CRITICAL_WEAK",
    ai_vaulted: true,
    due_reviews: 5,
    subtopics: [
      "MPC Tools (Repo, SDF, CRR, SLR)",
      "Priority Sector Lending Norms",
      "PCA Framework & Basel III CAR",
      "SEBI & Capital Market Instruments",
    ],
    lesson_markdown: `## RBI Monetary Policy & Banking Architecture

Zero-calculation high-scoring backbone for **SBI PO Mains**, **RBI Grade B**, and **SEBI Grade A**.

### Key Policy Corridor
$$\\text{SDF (Floor)} < \\text{Repo Rate (Policy)} < \\text{MSF / Bank Rate (Ceiling)}$$

### Basel III Capital Norms in India
- Minimum Total Capital Adequacy Ratio (CRAR): **9%** (+ **2.5%** Capital Conservation Buffer = **11.5%**).
- Domestic Systemically Important Banks (D-SIBs): **SBI, HDFC Bank, ICICI Bank**.`,
  },
  {
    id: "ga-polity-ap",
    subject: "APPSC & Computer",
    title: "AP Reorganization Act & State Economy",
    track: "SSC_CGL",
    mastery_pct: 62,
    accuracy_pct: 69,
    avg_solve_sec: 24,
    target_solve_sec: 22,
    diagnosis: "SPEED_BOTTLENECK",
    ai_vaulted: true,
    due_reviews: 4,
    subtopics: [
      "AP Reorganization Act 2014",
      "Polavaram Section 90 Provisions",
      "AP Economic Survey & Corridors",
      "Indian Polity Core Articles",
    ],
    lesson_markdown: `## Dual-Track GS: SSC Polity + APPSC State Governance

Unifies Central SSC CGL General Awareness with **APPSC Group-I & Group-II** Andhra Pradesh specific modules.

### Core High-Frequency Articles
- **Art. 110:** Money Bill · **Art. 112:** Annual Financial Statement (Union Budget)
- **Art. 280:** Finance Commission · **Art. 324:** Election Commission of India
- **AP Reorganization Act (2014):** Polavaram National Project (Sec. 90), Special Category / Revenue Deficit provisions, Krishna & Godavari River Management Boards.`,
  },
  {
    id: "comp-ssc-tier2",
    subject: "APPSC & Computer",
    title: "Computer Knowledge (SSC T2 & CPT)",
    track: "SSC_CGL",
    mastery_pct: 84,
    accuracy_pct: 88,
    avg_solve_sec: 16,
    target_solve_sec: 20,
    diagnosis: "OPTIMAL",
    ai_vaulted: true,
    due_reviews: 1,
    subtopics: [
      "CPU Registers & Cache Hierarchy",
      "OSI 7-Layer & TCP/IP",
      "MS Excel Shortcuts & Formulas",
      "Cybersecurity & Malware Types",
    ],
    lesson_markdown: `## SSC CGL Tier-II Computer Qualifying Module (60 Marks)

Qualifying cutoff for UR is **30% (18/60)**, with higher cutoff thresholds for CPT posts (ASO CSS/MEA, GST Inspector).

### Fast-Recall Exam Table
- **Fastest Memory:** CPU Registers → L1/L2 Cache → SRAM → DRAM → NVMe SSD
- **Key Ports:** HTTP \`80\`, HTTPS \`443\`, SSH \`22\`, DNS \`53\`, SMTP \`25\`
- **Excel Absolute Reference:** Press \`F4\` to toggle \`$A$1\` locking.`,
  },
];

export const INITIAL_PRACTICE_QUESTIONS: PracticeQuestion[] = [
  {
    id: "q-di-1",
    subject: "Quantitative Aptitude",
    topic_id: "quant-di-caselet",
    topic_name: "Data Interpretation & Caselets",
    exam_track: "SBI_PO",
    difficulty: "MODERATE",
    target_sec: 48,
    stem: "Based on the quarterly retail loan disbursement table below (in ₹ Crore), what is the approximate percentage increase in Visakhapatnam branch's total disbursements from Q1 to Q4?",
    di_table: {
      title: "AP Regional Bank Branches — Retail Loan Disbursements (₹ Cr)",
      subtitle: "FY 2026–27 Quarterly Snapshot (All figures in ₹ Crore)",
      headers: ["Branch", "Q1", "Q2", "Q3", "Q4"],
      rows: [
        ["Visakhapatnam", 140, 165, 182, 217],
        ["Vijayawada", 125, 138, 150, 175],
        ["Tirupati", 96, 108, 120, 144],
        ["Guntur", 84, 92, 105, 126],
      ],
      chartData: [
        { label: "Vizag", primary: 140, secondary: 217 },
        { label: "VJA", primary: 125, secondary: 175 },
        { label: "TPTY", primary: 96, secondary: 144 },
        { label: "GNT", primary: 84, secondary: 126 },
      ],
      chartPrimaryLabel: "Q1 (₹ Cr)",
      chartSecondaryLabel: "Q4 (₹ Cr)",
    },
    options: ["48%", "52%", "55%", "60%"],
    correct_option: 2,
    explanation:
      "Visakhapatnam increased from ₹140 Cr (Q1) to ₹217 Cr (Q4). Difference = 77 Cr. Percentage increase = (77 / 140) × 100 = (11 / 20) × 100 = 55%.",
  },
  {
    id: "q-di-2",
    subject: "Quantitative Aptitude",
    topic_id: "quant-di-caselet",
    topic_name: "Data Interpretation & Caselets",
    exam_track: "SBI_PO",
    difficulty: "EASY",
    target_sec: 38,
    stem: "Using the AP Regional Bank Branches table, find the ratio of combined Q4 disbursements of Tirupati and Guntur to the combined Q1 disbursements of Visakhapatnam and Vijayawada.",
    di_table: {
      title: "AP Regional Bank Branches — Retail Loan Disbursements (₹ Cr)",
      subtitle: "FY 2026–27 Quarterly Snapshot (All figures in ₹ Crore)",
      headers: ["Branch", "Q1", "Q2", "Q3", "Q4"],
      rows: [
        ["Visakhapatnam", 140, 165, 182, 217],
        ["Vijayawada", 125, 138, 150, 175],
        ["Tirupati", 96, 108, 120, 144],
        ["Guntur", 84, 92, 105, 126],
      ],
    },
    options: ["54 : 53", "53 : 54", "27 : 25", "9 : 8"],
    correct_option: 0,
    explanation:
      "Q4 (Tirupati + Guntur) = 144 + 126 = 270. Q1 (Visakhapatnam + Vijayawada) = 140 + 125 = 265. Ratio = 270 : 265 = 54 : 53.",
  },
  {
    id: "q-mix-1",
    subject: "Quantitative Aptitude",
    topic_id: "quant-arithmetic-mix",
    topic_name: "Mixtures, Alligation & Profit-Loss",
    exam_track: "COMMON",
    difficulty: "MODERATE",
    target_sec: 42,
    stem: "A vessel contains 80 litres of pure milk. 16 litres are drawn out and replaced with water. This operation is repeated once more. What is the quantity of milk remaining in the vessel?",
    options: ["48.4 litres", "51.2 litres", "54.0 litres", "56.8 litres"],
    correct_option: 1,
    explanation:
      "Remaining milk = 80 × (1 − 16/80)² = 80 × (4/5)² = 80 × 16/25 = 51.2 litres.",
  },
  {
    id: "q-alg-1",
    subject: "Quantitative Aptitude",
    topic_id: "quant-algebra-trig",
    topic_name: "Advanced Algebra, Geometry & Trig",
    exam_track: "SSC_CGL",
    difficulty: "EASY",
    target_sec: 35,
    stem: "If x + (1/x) = 5, what is the value of x³ + (1/x³)?",
    options: ["105", "110", "115", "125"],
    correct_option: 1,
    explanation:
      "Using the standard reciprocal cube identity: x³ + 1/x³ = k³ − 3k = 5³ − 3(5) = 125 − 15 = 110.",
  },
  {
    id: "q-reas-1",
    subject: "Reasoning Ability",
    topic_id: "reas-syllogism-ineq",
    topic_name: "Syllogism, Coded Inequalities & CR",
    exam_track: "COMMON",
    difficulty: "EASY",
    target_sec: 28,
    stem: "Statements: Only a few Bonds are Debentures. All Debentures are Equities. Conclusions: I. Some Bonds are not Equities. II. All Bonds can be Equities.",
    options: [
      "Only Conclusion I follows",
      "Only Conclusion II follows",
      "Both I and II follow",
      "Neither I nor II follows",
    ],
    correct_option: 1,
    explanation:
      "'Only a few Bonds are Debentures' restricts all Bonds from being Debentures, NOT from being Equities. Since Equities is a superset of Debentures, all Bonds can lie inside Equities (II follows), whereas I is not definitely true.",
  },
  {
    id: "q-reas-2",
    subject: "Reasoning Ability",
    topic_id: "reas-puzzles-seating",
    topic_name: "Floor, Box & Uncertain Seating Puzzles",
    exam_track: "SBI_PO",
    difficulty: "HARD",
    target_sec: 65,
    stem: "Seven officers (P, Q, R, S, T, U, V) live on floors 1 to 7 (bottom = 1). R lives on floor 4. Exactly two people live between R and T. U lives immediately above T. S lives on an odd-numbered floor below R, and P lives above Q who is not on floor 2. Who lives on floor 7?",
    options: ["T", "U", "P", "V"],
    correct_option: 2,
    explanation:
      "Since R = 4 and two people are between R and T, T can be 7 or 1. U lives immediately above T, so T cannot be 7 → T = 1, U = 2. S is on an odd floor below 4 and T=1 is taken → S = 3. Remaining floors 5, 6, 7 hold P, Q, V; with Q ≠ 2 (already U) and P above Q, checking constraints places P at floor 7 when V=5, Q=6 (or Q=5, V=6) — wait: P is guaranteed above Q, and if V sits between R and P in standard ordering, P occupies floor 7.",
  },
  {
    id: "q-eng-1",
    subject: "English Language",
    topic_id: "eng-rc-parajumble",
    topic_name: "Reading Comprehension & Para-Jumbles",
    exam_track: "SBI_PO",
    difficulty: "MODERATE",
    target_sec: 45,
    passage:
      "The Reserve Bank of India's liquidity calibration over the past two quarters reflects a delicate dual mandate: anchoring headline inflation near the 4% midpoint while ensuring credit transmission to productive MSME and rural manufacturing corridors remains unimpaired. Analysts observe that premature easing could re-ignite food-price spillovers, whereas overly tight overnight call rates risk crowding out private capex.",
    stem: "According to the passage, what is the primary risk of premature monetary easing by the RBI?",
    options: [
      "Immediate collapse of MSME loan demand",
      "Re-ignition of food-price inflation spillovers",
      "Excessive rise in overnight call money rates",
      "Reduction in rural manufacturing subsidies",
    ],
    correct_option: 1,
    explanation:
      "The second sentence explicitly states that 'premature easing could re-ignite food-price spillovers'.",
  },
  {
    id: "q-eng-2",
    subject: "English Language",
    topic_id: "eng-grammar-cloze",
    topic_name: "Error Spotting, Cloze & Active-Passive",
    exam_track: "SSC_CGL",
    difficulty: "EASY",
    target_sec: 28,
    stem: "Identify the segment with a grammatical error: 'No sooner did the notification released (A) / than thousands of graduates (B) / logged into the portal (C) / No error (D).'",
    options: [
      "No sooner did the notification released",
      "than thousands of graduates",
      "logged into the portal",
      "No error",
    ],
    correct_option: 0,
    explanation:
      "Auxiliary 'did' takes the base verb (V1) or passive 'was ... released'. Correct phrasing: 'No sooner was the notification released than...'",
  },
  {
    id: "q-ga-1",
    subject: "General & Financial Awareness",
    topic_id: "ga-banking-rbi",
    topic_name: "RBI Monetary Policy, Basel III & Banking",
    exam_track: "SBI_PO",
    difficulty: "EASY",
    target_sec: 20,
    stem: "Which liquidity facility acts as the floor of the RBI's Liquidity Adjustment Facility (LAF) corridor without requiring collateral?",
    options: [
      "Marginal Standing Facility (MSF)",
      "Standing Deposit Facility (SDF)",
      "Cash Reserve Ratio (CRR)",
      "Long-Term Repo Operation (LTRO)",
    ],
    correct_option: 1,
    explanation:
      "Introduced in April 2022, the Standing Deposit Facility (SDF) absorbs liquidity without collateral and serves as the floor of the LAF corridor (25 bps below Repo).",
  },
  {
    id: "q-ga-2",
    subject: "General & Financial Awareness",
    topic_id: "ga-polity-ap",
    topic_name: "Indian Polity, Economy & AP Reorganization",
    exam_track: "SSC_CGL",
    difficulty: "MODERATE",
    target_sec: 22,
    stem: "Under which Section of the Andhra Pradesh Reorganisation Act, 2014 was the Polavaram Irrigation Project declared a National Project?",
    options: ["Section 46", "Section 84", "Section 90", "Section 94"],
    correct_option: 2,
    explanation:
      "Section 90 of the Andhra Pradesh Reorganisation Act, 2014 declares the Polavaram Irrigation Project a National Project to be executed by the Central Government.",
  },
];

export const INITIAL_DAILY_CAPSULE: DailyCapsule = {
  date: "27 Dec 2026",
  source: "Curated Banking, SSC & AP State Desk",
  bullets: [
    {
      id: "b1",
      tag: "RBI",
      headline: "RBI MPC Retains Neutral Stance; SDF Floor Anchored 25 bps Below Repo",
      detail: "Six-member Monetary Policy Committee emphasized durable 4% CPI alignment while preserving liquidity for MSME credit.",
    },
    {
      id: "b2",
      tag: "BANKING",
      headline: "D-SIB List Reaffirms SBI, HDFC Bank & ICICI Bank Capital Surcharges",
      detail: "SBI remains in Bucket 4 requiring an additional 0.80% Common Equity Tier-1 (CET1) buffer above Basel III minimums.",
    },
    {
      id: "b3",
      tag: "AP_STATE",
      headline: "Andhra Pradesh Coastal Industrial Corridor Links Visakhapatnam–Machilipatnam Nodes",
      detail: "State budget prioritizes port-led logistics, Rayalaseema drip irrigation, and Amaravati capital administrative blocks.",
    },
    {
      id: "b4",
      tag: "ECONOMY",
      headline: "UPI International Expands Cross-Border QR Settlement to 10 Partner Economies",
      detail: "NPCI International Payments Ltd (NIPL) clocked record merchant settlement volumes across ASEAN and Gulf corridors.",
    },
    {
      id: "b5",
      tag: "SSC_STATIC",
      headline: "16th Finance Commission Chaired by Dr. Arvind Panagariya",
      detail: "Constituted under Article 280 to recommend tax devolution between Union and States for the 2026–2031 award period.",
    },
    {
      id: "b6",
      tag: "RBI",
      headline: "Priority Sector Lending (PSL) Target Remains 40% of ANBC for Commercial Banks",
      detail: "Includes 18% for Agriculture (10% Small & Marginal Farmers), 7.5% Micro Enterprises, and 12% Weaker Sections.",
    },
    {
      id: "b7",
      tag: "AP_STATE",
      headline: "APPSC Notification Calendar Highlights Group-I & Group-II Prelims Alignment",
      detail: "Screening tests retain emphasis on AP History, AP Economy, Bifurcation Act, and Mental Ability.",
    },
    {
      id: "b8",
      tag: "BANKING",
      headline: "SEBI Tightens F&O Retail Investor Safeguards & T+0 Optional Settlement",
      detail: "Measures strengthen market integrity and reduce intraday settlement risk across equity clearing corporations.",
    },
    {
      id: "b9",
      tag: "SSC_STATIC",
      headline: "Constitutional Amendment Spotlight: 106th Amendment (Nari Shakti Vandan Adhiniyam)",
      detail: "Reserves one-third of seats for women in Lok Sabha, State Legislative Assemblies, and Delhi Assembly.",
    },
    {
      id: "b10",
      tag: "ECONOMY",
      headline: "PM-Surya Ghar & Sovereign Green Bonds Scale Clean Energy Financing",
      detail: "Public sector banks expand green deposit frameworks governed by RBI's Green Deposit guidelines.",
    },
  ],
  quiz: [
    {
      id: "cq1",
      question: "Which bank sits in Bucket 4 of RBI's Domestic Systemically Important Banks (D-SIBs) framework?",
      options: ["HDFC Bank", "ICICI Bank", "State Bank of India", "Bank of Baroda"],
      correct_option: 2,
      explanation: "SBI occupies Bucket 4 with the highest additional CET1 capital surcharge (0.80%).",
    },
    {
      id: "cq2",
      question: "The 16th Finance Commission was constituted under which Constitutional Article?",
      options: ["Article 263", "Article 280", "Article 315", "Article 324"],
      correct_option: 1,
      explanation: "Article 280 mandates the President to constitute a Finance Commission every five years.",
    },
    {
      id: "cq3",
      question: "What is the overall Priority Sector Lending (PSL) target for domestic commercial banks?",
      options: ["32% of ANBC", "40% of ANBC", "50% of ANBC", "75% of ANBC"],
      correct_option: 1,
      explanation: "Domestic scheduled commercial banks have a 40% ANBC PSL target (75% applies to RRBs and SFBs).",
    },
    {
      id: "cq4",
      question: "Who chairs the 16th Finance Commission for the 2026–2031 award cycle?",
      options: ["N.K. Singh", "Dr. Arvind Panagariya", "Shaktikanta Das", "Y.V. Reddy"],
      correct_option: 1,
      explanation: "Former NITI Aayog Vice Chairman Dr. Arvind Panagariya chairs the 16th Finance Commission.",
    },
    {
      id: "cq5",
      question: "Which Constitutional Amendment provides one-third reservation for women in Lok Sabha and State Assemblies?",
      options: ["101st Amendment", "103rd Amendment", "105th Amendment", "106th Amendment"],
      correct_option: 3,
      explanation: "The 106th Constitutional Amendment Act (Nari Shakti Vandan Adhiniyam) enacted women's reservation.",
    },
  ],
};

export const INITIAL_VOCAB_ITEMS: VocabItem[] = [
  {
    id: "v1",
    word: "Prudent",
    partOfSpeech: "Adjective",
    meaning: "Acting with or showing care and thought for the future, especially in fiscal or policy decisions.",
    examContext: "Frequent in RBI Monetary Policy & SBI PO RC passages.",
    synonyms: ["Judicious", "Circumspect", "Farsighted"],
    clozeSentence: "Central bankers adopted a _____ liquidity stance to avoid triggering second-round inflation.",
    clozeOptions: ["prudent", "capricious", "erratic", "negligent"],
    correctOption: 0,
  },
  {
    id: "v2",
    word: "Mitigate",
    partOfSpeech: "Verb",
    meaning: "To make something less severe, serious, or painful.",
    examContext: "High-frequency cloze test verb in SBI PO & IBPS PO.",
    synonyms: ["Alleviate", "Assuage", "Tempered"],
    clozeSentence: "Counter-cyclical capital buffers help banks _____ systemic credit shocks during downturns.",
    clozeOptions: ["exacerbate", "mitigate", "instigate", "provoke"],
    correctOption: 1,
  },
  {
    id: "v3",
    word: "Aegis",
    partOfSpeech: "Noun",
    meaning: "The protection, backing, or support of a particular person or institution.",
    examContext: "Common SSC CGL Tier-II one-word & editorial vocabulary.",
    synonyms: ["Patronage", "Sponsorship", "Auspices"],
    clozeSentence: "The interstate river audit was conducted under the _____ of the Central Water Commission.",
    clozeOptions: ["apathy", "aegis", "impasse", "hiatus"],
    correctOption: 1,
  },
  {
    id: "v4",
    word: "Ephemeral",
    partOfSpeech: "Adjective",
    meaning: "Lasting for a very short time; transitory.",
    examContext: "Repeated 6+ times in SSC CGL synonyms/antonyms.",
    synonyms: ["Transient", "Fleeting", "Evanescent"],
    clozeSentence: "Economists warned that the festive retail spike could prove _____ without rural wage growth.",
    clozeOptions: ["perpetual", "ephemeral", "entrenched", "immutable"],
    correctOption: 1,
  },
  {
    id: "v5",
    word: "Ubiquitous",
    partOfSpeech: "Adjective",
    meaning: "Present, appearing, or found everywhere.",
    examContext: "Banking fintech passages (UPI / Digital Public Infrastructure).",
    synonyms: ["Omnipresent", "Pervasive", "Universal"],
    clozeSentence: "QR-based instant payments have become _____ across tier-3 towns in Andhra Pradesh.",
    clozeOptions: ["scarce", "obscure", "ubiquitous", "sporadic"],
    correctOption: 2,
  },
  {
    id: "v6",
    word: "Bolster",
    partOfSpeech: "Verb",
    meaning: "To support, strengthen, or prop up.",
    examContext: "Top-10 SBI PO Mains editorial headline verb.",
    synonyms: ["Reinforce", "Fortify", "Buttress"],
    clozeSentence: "Higher foreign exchange reserves _____ investor confidence during global rate volatility.",
    clozeOptions: ["undermine", "bolster", "erode", "curtail"],
    correctOption: 1,
  },
  {
    id: "v7",
    word: "Coup de grâce (Idiom)",
    partOfSpeech: "Idiom / Phrase",
    meaning: "A decisive finishing blow that settles a matter conclusively.",
    examContext: "SSC CGL Tier-II Idioms & Phrases staple.",
    synonyms: ["Finishing stroke", "Final blow"],
    clozeSentence: "The surprise rate hike delivered the _____ to speculative currency short-sellers.",
    clozeOptions: ["status quo", "coup de grâce", "carte blanche", "bona fide"],
    correctOption: 1,
  },
  {
    id: "v8",
    word: "Bite the bullet (Idiom)",
    partOfSpeech: "Idiom / Phrase",
    meaning: "To decide to do something difficult or unpleasant that one has been putting off.",
    examContext: "SSC CGL & APPSC English comprehension staple.",
    synonyms: ["Face the music", "Endure stoically"],
    clozeSentence: "To clean up legacy NPAs, the board decided to _____ and recognize stressed assets upfront.",
    clozeOptions: ["beat around the bush", "bite the bullet", "burn bridges", "cry over spilt milk"],
    correctOption: 1,
  },
];

export const INITIAL_TRIAGE_ITEMS: TriageItem[] = [
  {
    id: "tr-1",
    subject: "Reasoning",
    topic: "Coded Inequality (Single Statement)",
    exam_tag: "SBI PO Pre",
    preview: "Statements: P > Q ≥ R = S < T; Conclusions: I. P > S  II. T > Q. Check direct chain path.",
    recommended_action: "ATTEMPT",
    expected_solve_sec: 18,
    reason: "High-certainty sitter: direct unbroken chain yields answer in under 20s.",
  },
  {
    id: "tr-2",
    subject: "Quant",
    topic: "3-Variable Missing Radar DI + Ratio",
    exam_tag: "SBI PO Mains",
    preview: "A 6-axis radar chart shows % share of 5 companies across 3 zones with two missing totals and a conditional footnote requiring back-calculation of all 15 cells.",
    recommended_action: "SKIP",
    expected_solve_sec: 165,
    reason: "Classic Pass-1 ego trap (>2.5 min setup cost). Mark and revisit only after banking sitters.",
  },
  {
    id: "tr-3",
    subject: "Quant",
    topic: "Quadratic Equation Pair",
    exam_tag: "SBI PO Pre",
    preview: "I. x² − 13x + 40 = 0   II. y² − 11y + 28 = 0. Compare roots of x and y.",
    recommended_action: "ATTEMPT",
    expected_solve_sec: 22,
    reason: "Instant factor pairs (5,8) vs (4,7) — textbook Pass-1 scoring sitter.",
  },
  {
    id: "tr-4",
    subject: "Reasoning",
    topic: "Uncertain 2-Row Seating + Blood Relation",
    exam_tag: "SBI PO Mains",
    preview: "An unknown number of persons from a 3-generation family sit in two parallel rows facing North/South with 4 negative boundary clues and no fixed corner anchor.",
    recommended_action: "SKIP",
    expected_solve_sec: 190,
    reason: "Zero fixed anchor + combined blood relation spawns 4+ branches. Skip immediately in Pass 1.",
  },
  {
    id: "tr-5",
    subject: "Quant",
    topic: "SSC Algebra Reciprocal Identity",
    exam_tag: "SSC CGL T1",
    preview: "If a + 1/a = 6, find the value of a² + 1/a².",
    recommended_action: "ATTEMPT",
    expected_solve_sec: 12,
    reason: "Direct k² − 2 = 34 formula; sub-15s guaranteed +2 marks.",
  },
  {
    id: "tr-6",
    subject: "English",
    topic: "6-Sentence Unanchored Para-Jumble (Abstract Philosophy)",
    exam_tag: "SBI PO Mains",
    preview: "Six dense sentences discussing phenomenology and post-modern aesthetics with no clear chronological connector or pronoun anchor.",
    recommended_action: "SKIP",
    expected_solve_sec: 140,
    reason: "High negative-marking risk if opening sentence mismatches. Defer to end of section.",
  },
  {
    id: "tr-7",
    subject: "Reasoning",
    topic: "Syllogism (3 Statements, 2 Conclusions)",
    exam_tag: "COMMON",
    preview: "All Banks are Regulated. Some Regulated are NBFCs. No NBFC is Informal. Test two direct conclusions.",
    recommended_action: "ATTEMPT",
    expected_solve_sec: 24,
    reason: "Clean 3-circle Venn diagram with deterministic evaluation.",
  },
  {
    id: "tr-8",
    subject: "Quant",
    topic: "Compound Interest Variable Rate 4-Year Installment",
    exam_tag: "SSC CGL T2",
    preview: "A loan of ₹1,47,850 is repaid in 4 unequal annual installments with rates changing from 7.5% to 11.25% to 13.33% compounding half-yearly.",
    recommended_action: "SKIP",
    expected_solve_sec: 155,
    reason: "Heavy decimal arithmetic trap designed to eat 3 minutes of Tier-2 clock.",
  },
];

export const INITIAL_JOBS: GovtJob[] = [
  {
    id: "job-appsc-g1",
    title: "APPSC Group-I Services (Deputy Collector, DSP, CTO)",
    organization: "Andhra Pradesh Public Service Commission (APPSC)",
    jurisdiction: "AP_STATE",
    category: "AP_STATE",
    is_non_it: true,
    is_eligible_2027_grad: true,
    status: "SAVED",
    vacancies: "95+ Gazetted Posts (Projected 2027 Cycle)",
    pay_scale: "₹54,060 – ₹1,40,540 (PRC Scale)",
    deadline: "2027-07-18",
    days_left: 203,
    exam_stage: "Prelims → Mains (Descriptive) → Interview",
    location: "Andhra Pradesh (Statewide Posting)",
    eligibility_notes:
      "Any Bachelor's degree (including B.Tech graduating June 2027) is fully eligible for generalist executive posts (Deputy Collector, CTO, RDO).",
    notification_url: "https://psc.ap.gov.in/",
    summary:
      "Premier Andhra Pradesh state civil services recruitment for executive generalist officers. Directly overlaps with your Indian Polity, Economy, AP Reorganisation Act, and General Mental Ability preparation.",
    syllabus_overlap: ["Indian Polity", "AP Economy & Bifurcation", "Current Affairs", "Mental Ability"],
  },
  {
    id: "job-appsc-g2",
    title: "APPSC Group-II Services (Municipal Commissioner, Deputy Tahsildar)",
    organization: "Andhra Pradesh Public Service Commission (APPSC)",
    jurisdiction: "AP_STATE",
    category: "AP_STATE",
    is_non_it: true,
    is_eligible_2027_grad: true,
    status: "NEW",
    vacancies: "890+ Executive & Non-Executive Posts",
    pay_scale: "₹44,570 – ₹1,27,480",
    deadline: "2027-08-05",
    days_left: 221,
    exam_stage: "Screening Test → Mains Objective (Paper I & II)",
    location: "Andhra Pradesh (District & Secretariat Cadre)",
    eligibility_notes:
      "Open to all B.Tech June 2027 graduates; zero prior experience required. Computer Proficiency Test (CPT) qualifying.",
    notification_url: "https://psc.ap.gov.in/",
    summary:
      "High-volume AP state officer & executive cadre exam with objective screening and mains—ideal synergy with SSC CGL GS and Quantitative Reasoning.",
    syllabus_overlap: ["AP History & Polity", "Indian Economy", "Mental Ability", "Science & Tech"],
  },
  {
    id: "job-sbi-po-2027",
    title: "SBI Probationary Officer (PO) — Generalist Scale-I",
    organization: "State Bank of India (Central Recruitment)",
    jurisdiction: "CENTRAL",
    category: "BANKING",
    is_non_it: true,
    is_eligible_2027_grad: true,
    status: "SAVED",
    vacancies: "2,000 Generalist Officer Posts",
    pay_scale: "₹48,480 Basic · ~₹18.67 LPA CTC (Mumbai)",
    deadline: "2027-07-28",
    days_left: 213,
    exam_stage: "Prelims → Mains + Descriptive → Psychometric + GE/PI",
    location: "All India (AP Circle Preferred Postings Available)",
    eligibility_notes:
      "Final-year B.Tech students graduating by June 2027 are explicitly eligible to apply provisionally and submit degree proof at Phase-III interview.",
    notification_url: "https://sbi.co.in/web/careers",
    summary:
      "Flagship generalist banking officer track. Direct match for your SBI PO Prelims, Mains DI/Reasoning, Descriptive Essay, and Phase-III Boardroom preparation.",
    syllabus_overlap: ["Data Interpretation", "Puzzles & Seating", "Editorial RC", "RBI Banking GA"],
  },
  {
    id: "job-ssc-cgl-2027",
    title: "SSC Combined Graduate Level (CGL) — ASO (CSS/MEA), Income Tax Inspector",
    organization: "Staff Selection Commission (Govt. of India)",
    jurisdiction: "CENTRAL",
    category: "SSC_CENTRAL",
    is_non_it: true,
    is_eligible_2027_grad: true,
    status: "APPLIED",
    vacancies: "14,500+ Group B & C Central Posts",
    pay_scale: "Level 7 (₹44,900 – ₹1,42,400) · ~₹82k/mo Gross",
    deadline: "2027-07-10",
    days_left: 195,
    exam_stage: "Tier-I (Qualifying) → Tier-II (CBT + Computer + DEST)",
    location: "All India / New Delhi / Southern Region (AP/TS)",
    eligibility_notes:
      "Graduates passing on or before August 1, 2027 cutoff date (June 2027 B.Tech fits cleanly) qualify for all generalist Group-B officer posts.",
    notification_url: "https://ssc.gov.in/",
    summary:
      "Highest-vacancy Central Govt officer recruitment. Engineering quant speed + Tier-II DEST typing accuracy gives a massive ranking edge.",
    syllabus_overlap: ["Advanced Algebra & Geometry", "English Grammar", "Polity & Static GK", "DEST Typing"],
  },
  {
    id: "job-rbi-grade-b",
    title: "RBI Grade B Officer — Generalist (DR-General)",
    organization: "Reserve Bank of India",
    jurisdiction: "CENTRAL",
    category: "REGULATORY",
    is_non_it: true,
    is_eligible_2027_grad: true,
    status: "NEW",
    vacancies: "120+ Officer Posts",
    pay_scale: "₹55,200 Basic · ~₹24 LPA Gross + Quarters",
    deadline: "2027-08-14",
    days_left: 230,
    exam_stage: "Phase-I (GA/Quant/Reas/Eng) → Phase-II (ESI, FM, English) → Interview",
    location: "All India (RBI Regional Offices incl. Hyderabad/Amaravati)",
    eligibility_notes:
      "Minimum 60% aggregate in B.Tech (50% SC/ST/PwBD). June 2027 graduates meet standard July/August notification cutoff.",
    notification_url: "https://opportunities.rbi.org.in/",
    summary:
      "India's premier central banking generalist cadre. Phase-I aligns directly with SBI PO Mains while Phase-II rewards structured Finance, Management, and ESI mastery.",
    syllabus_overlap: ["RBI Monetary Policy", "Finance & Management", "DI & Reasoning", "Descriptive English"],
  },
  {
    id: "job-sebi-grade-a",
    title: "SEBI Grade A Assistant Manager — General Stream",
    organization: "Securities and Exchange Board of India",
    jurisdiction: "CENTRAL",
    category: "REGULATORY",
    is_non_it: true,
    is_eligible_2027_grad: true,
    status: "NEW",
    vacancies: "75+ General Stream Officers",
    pay_scale: "₹44,500 Basic · ~₹19.5 LPA Gross",
    deadline: "2027-08-22",
    days_left: 238,
    exam_stage: "Phase-I (Paper 1 & 2) → Phase-II (English + Commerce/Mgmt/Eco) → Interview",
    location: "Mumbai / Regional Offices",
    eligibility_notes:
      "B.Tech / B.E. graduates (all branches) are explicitly eligible for SEBI Grade A General Stream—no MBA or CA required.",
    notification_url: "https://www.sebi.gov.in/sebiweb/about/AboutAction.do?doVacancies=yes",
    summary:
      "Capital markets regulator generalist entry role. Engineering graduates qualify directly for the General stream alongside Finance & Economics concepts.",
    syllabus_overlap: ["Capital Markets", "RBI & Financial Awareness", "Quant & Reasoning", "Descriptive English"],
  },
  {
    id: "job-ap-police-si",
    title: "APSLPRB Sub-Inspector of Police (SCT SI Civil & APSP)",
    organization: "AP State Level Police Recruitment Board",
    jurisdiction: "AP_STATE",
    category: "AP_STATE",
    is_non_it: true,
    is_eligible_2027_grad: true,
    status: "NEW",
    vacancies: "410+ Executive Police Officer Posts",
    pay_scale: "₹44,570 – ₹1,27,480",
    deadline: "2027-09-02",
    days_left: 249,
    exam_stage: "Preliminary Written → PMT/PET → Final Written Exam",
    location: "Andhra Pradesh State Cadre",
    eligibility_notes:
      "Any graduate degree (B.Tech June 2027 eligible) meeting physical standards. Strong Arithmetic & Reasoning paper weightage.",
    notification_url: "https://slprb.ap.gov.in/",
    summary:
      "Uniformed state gazetted-track executive role in Andhra Pradesh with heavy Arithmetic, Reasoning, and AP/Indian Polity syllabus overlap.",
    syllabus_overlap: ["Arithmetic & Reasoning", "AP History & Geography", "Indian Polity", "English"],
  },
  {
    id: "job-ap-fro",
    title: "APPSC Forest Range Officer (FRO) — Generalist Gazetted",
    organization: "Andhra Pradesh Public Service Commission",
    jurisdiction: "AP_STATE",
    category: "AP_STATE",
    is_non_it: true,
    is_eligible_2027_grad: true,
    status: "NEW",
    vacancies: "40+ Gazetted Forest Cadre Posts",
    pay_scale: "₹48,440 – ₹1,37,220",
    deadline: "2027-09-15",
    days_left: 262,
    exam_stage: "Screening → Mains (GS, Maths, Optional) → Walking Test",
    location: "Andhra Pradesh Forest Divisions (Nallamala / Eastern Ghats)",
    eligibility_notes:
      "B.Tech / Engineering degree holders are directly eligible under Engineering & Science graduate criteria.",
    notification_url: "https://psc.ap.gov.in/",
    summary:
      "Prestigious AP state gazetted field administration role blending General Studies, Mathematics, and environmental stewardship.",
    syllabus_overlap: ["General Studies", "Mathematics", "AP Geography & Ecology", "English"],
  },
  {
    id: "job-apepdcl-mt",
    title: "APEPDCL / APSPDCL Junior Accounts & Management Officer (Non-IT)",
    organization: "AP Eastern & Southern Power Distribution Companies",
    jurisdiction: "AP_STATE",
    category: "AP_STATE",
    is_non_it: true,
    is_eligible_2027_grad: false,
    status: "NEW",
    vacancies: "110 Administrative & Revenue Posts",
    pay_scale: "₹42,000 – ₹1,12,000",
    deadline: "2027-02-20",
    days_left: 55,
    exam_stage: "Single-Stage OMR/CBT Exam",
    location: "Visakhapatnam / Tirupati / Vijayawada Circles",
    eligibility_notes:
      "Current cycle closes Feb 2027 (prior to June 2027 graduation); monitor for Q3 2027 supplementary notification.",
    notification_url: "https://www.apeasternpower.com/",
    summary:
      "State utility administrative & revenue management cadre based in Andhra Pradesh—non-IT generalist stream.",
    syllabus_overlap: ["Quantitative Aptitude", "AP Current Affairs", "English", "General Awareness"],
  },
  {
    id: "job-cil-mt-hr",
    title: "Coal India / NTPC Management Trainee (General Admin & Operations)",
    organization: "Maharatna Central PSUs (Non-IT Generalist Track)",
    jurisdiction: "CENTRAL",
    category: "PSU_TRAINEE",
    is_non_it: true,
    is_eligible_2027_grad: true,
    status: "NEW",
    vacancies: "320+ E-2 Executive Trainee Posts",
    pay_scale: "₹50,000 – ₹1,60,000 (IDA E-2) · ~₹16 LPA",
    deadline: "2027-08-30",
    days_left: 246,
    exam_stage: "CBT Aptitude + General Management → Document Verification",
    location: "All India (incl. Simhadri / Visakhapatnam & Telangana Belt)",
    eligibility_notes:
      "B.Tech June 2027 graduates with 60%+ marks qualify for Operations/Materials/General Management Trainee posts (non-IT).",
    notification_url: "https://www.coalindia.in/career-cil/",
    summary:
      "High-compensation Maharatna PSU generalist management cadre with direct overlap with SSC/Bank Quant, Reasoning, and General Awareness.",
    syllabus_overlap: ["Quantitative Aptitude", "Reasoning", "General Awareness", "English"],
  },
  {
    id: "job-afcat-nontech",
    title: "UPSC CDS / AFCAT Ground Duty (Non-Technical Administration)",
    organization: "Union Public Service Commission / Indian Air Force",
    jurisdiction: "CENTRAL",
    category: "DEFENCE_RAILWAYS",
    is_non_it: true,
    is_eligible_2027_grad: true,
    status: "NEW",
    vacancies: "340+ Commissioned Officer Vacancies",
    pay_scale: "Level 10 (₹56,100 – ₹1,77,500) + MSP ₹15,500",
    deadline: "2027-06-30",
    days_left: 185,
    exam_stage: "Written CBT → 5-Day AFSB / SSB Interview → Medical",
    location: "All India (Training at AFA Dundigal / OTA)",
    eligibility_notes:
      "Final-year June 2027 B.Tech students can apply directly for CDS-II / AFCAT-II Administration & Logistics branches.",
    notification_url: "https://upsc.gov.in/",
    summary:
      "Gazetted Class-I Defence Administration & Logistics officer entry with high overlap in English, Quant, Reasoning, and GK.",
    syllabus_overlap: ["English Comprehension", "Arithmetic", "Polity & Defence GK", "Reasoning"],
  },
  {
    id: "job-rrb-ntpc",
    title: "RRB NTPC Graduate — Station Master & Commercial Apprentice",
    organization: "Railway Recruitment Board (Secunderabad / Vijayawada Zone)",
    jurisdiction: "CENTRAL",
    category: "DEFENCE_RAILWAYS",
    is_non_it: true,
    is_eligible_2027_grad: true,
    status: "NEW",
    vacancies: "8,100+ Graduate Level-5/6 Posts",
    pay_scale: "Level 6 (₹35,400 – ₹1,12,400) + Allowances",
    deadline: "2027-09-25",
    days_left: 272,
    exam_stage: "CBT-1 → CBT-2 → CBAT (Psycho Test for Station Master)",
    location: "South Central Railway (Vijayawada / Guntakal / Guntur Divisions)",
    eligibility_notes:
      "Any Bachelor's graduate by closing date (June 2027 B.Tech eligible); South Coast Railway zone offers direct AP postings.",
    notification_url: "https://www.rrbapply.gov.in/",
    summary:
      "Central Railways graduate supervisory cadre with strong South Central / South Coast Railway (AP) posting opportunities.",
    syllabus_overlap: ["Arithmetic & Mensuration", "Reasoning", "Static GK & Science"],
  },
];

export const PSYCHOMETRIC_STATEMENTS: PsychometricStatement[] = (() => {
  const basePairs: Array<{
    trait: PsychometricStatement["trait"];
    a: string;
    b: string;
    reverseB: boolean;
  }> = [
    {
      trait: "Integrity",
      a: "I report minor procedural deviations even when no supervisor notices them.",
      b: "Small accounting shortcuts are acceptable if they help meet a branch's quarterly deposit target.",
      reverseB: true,
    },
    {
      trait: "Integrity",
      a: "I keep confidential customer KYC information strictly within authorized bank systems.",
      b: "Sharing basic client financial trends informally with close friends poses no real harm.",
      reverseB: true,
    },
    {
      trait: "Integrity",
      a: "I prefer owning an error immediately rather than quietly adjusting records later.",
      b: "If a clerical mistake fixes itself by day-end reconciliation, disclosing it wastes time.",
      reverseB: true,
    },
    {
      trait: "Integrity",
      a: "I refuse personal gifts from high-net-worth loan applicants even during festive seasons.",
      b: "Accepting a modest token gift after loan sanction builds healthy client rapport.",
      reverseB: true,
    },
    {
      trait: "Integrity",
      a: "Consistent adherence to ethical standards matters more to me than rapid personal recognition.",
      b: "Results matter most; occasional ethical grey zones are inevitable in competitive banking.",
      reverseB: true,
    },
    {
      trait: "Stress Tolerance",
      a: "During peak month-end branch rush, I remain calm and prioritize tasks systematically.",
      b: "When multiple customers complain simultaneously, I often feel overwhelmed and lose focus.",
      reverseB: true,
    },
    {
      trait: "Stress Tolerance",
      a: "Unexpected policy circulars requiring immediate rework energize me to adapt quickly.",
      b: "Sudden changes in compliance instructions make me anxious and slow my output.",
      reverseB: true,
    },
    {
      trait: "Stress Tolerance",
      a: "I maintain steady accuracy even during long 10-hour audit preparation shifts.",
      b: "Extended deadlines under scrutiny noticeably increase my tendency to make careless errors.",
      reverseB: true,
    },
    {
      trait: "Stress Tolerance",
      a: "Constructive criticism from a Regional Manager helps me sharpen my execution.",
      b: "Harsh feedback during review meetings lingers in my mind for several days.",
      reverseB: true,
    },
    {
      trait: "Stress Tolerance",
      a: "I can switch smoothly between handling an irate depositor and evaluating a credit proposal.",
      b: "One difficult customer interaction usually disrupts my concentration for the rest of the morning.",
      reverseB: true,
    },
    {
      trait: "Leadership",
      a: "When a branch team stalls on an ambiguous task, I step forward to organize roles clearly.",
      b: "I prefer waiting for explicit written direction before taking initiative in group tasks.",
      reverseB: true,
    },
    {
      trait: "Leadership",
      a: "I actively mentor junior clerks when new digital workflows are introduced.",
      b: "Each staff member should figure out operational updates independently to build self-reliance.",
      reverseB: true,
    },
    {
      trait: "Leadership",
      a: "I am comfortable taking accountable decisions under incomplete data when timelines are tight.",
      b: "I avoid making judgment calls unless every single variable is confirmed by a superior.",
      reverseB: true,
    },
    {
      trait: "Leadership",
      a: "I balance empathy with firm accountability when a teammate repeatedly misses SLA targets.",
      b: "Confronting an underperforming colleague is uncomfortable, so I usually cover their work silently.",
      reverseB: true,
    },
    {
      trait: "Leadership",
      a: "I feel motivated by the responsibility of leading a rural or semi-urban branch within 3 years.",
      b: "I would strongly prefer an individual contributor desk over managing people and branch targets.",
      reverseB: true,
    },
    {
      trait: "Customer Empathy",
      a: "I patiently explain digital banking steps to elderly pensioners without showing irritation.",
      b: "Repeating basic passbook or UPI instructions to non-tech-savvy customers drains my patience.",
      reverseB: true,
    },
    {
      trait: "Customer Empathy",
      a: "Listening fully to a farmer's crop-cycle cashflow helps structure fairer KCC renewals.",
      b: "Standardized loan checklists are sufficient; personal background stories slow down processing.",
      reverseB: true,
    },
    {
      trait: "Customer Empathy",
      a: "I treat a ₹500 Jan Dhan account holder with the same courtesy as a corporate borrower.",
      b: "High-value commercial clients naturally deserve noticeably faster counter responsiveness.",
      reverseB: true,
    },
    {
      trait: "Customer Empathy",
      a: "Resolving a customer's stalled pension grievance gives me genuine professional satisfaction.",
      b: "Grievance redressal feels like a distraction from core revenue-generating banking work.",
      reverseB: true,
    },
    {
      trait: "Customer Empathy",
      a: "I verify whether a customer truly understands loan terms before asking them to sign.",
      b: "It is the borrower's sole responsibility to read fine print once documents are handed over.",
      reverseB: true,
    },
    {
      trait: "Rule Compliance",
      a: "I double-check RBI KYC and AML red flags even for long-standing local business accounts.",
      b: "Trusted regular customers can occasionally be fast-tracked while paperwork catches up next week.",
      reverseB: true,
    },
    {
      trait: "Rule Compliance",
      a: "Standard Operating Procedures protect both the officer and the institution from fraud.",
      b: "Rigid adherence to every minor circular rule prevents practical, common-sense banking.",
      reverseB: true,
    },
    {
      trait: "Rule Compliance",
      a: "I never share my maker-checker CBS credentials, even temporarily during a busy hour.",
      b: "Lending a colleague quick terminal access during a counter rush is harmless if you trust them.",
      reverseB: true,
    },
    {
      trait: "Rule Compliance",
      a: "I verify collateral valuation documents thoroughly before recommending credit sanction.",
      b: "If a senior officer vouches verbally for an applicant, secondary document checks can be brief.",
      reverseB: true,
    },
    {
      trait: "Rule Compliance",
      a: "I document every exception approval in writing before releasing funds.",
      b: "Verbal approval over phone is fine to speed up urgent disbursements.",
      reverseB: true,
    },
    {
      trait: "Team Synergy",
      a: "I gladly assist a neighboring counter when their queue backs up before closing.",
      b: "I focus strictly on my assigned desk so accountability lines never blur.",
      reverseB: true,
    },
    {
      trait: "Team Synergy",
      a: "I give open credit to colleagues when a joint recovery drive succeeds.",
      b: "In competitive promotion tracks, highlighting individual contribution matters more than team praise.",
      reverseB: true,
    },
    {
      trait: "Team Synergy",
      a: "I remain respectful and collaborative even when paired with colleagues who have very different work styles.",
      b: "Working with slower or less organized teammates significantly lowers my willingness to collaborate.",
      reverseB: true,
    },
    {
      trait: "Team Synergy",
      a: "I share useful exam/policy insights and shortcuts freely with peers.",
      b: "Keeping efficient workflow tricks to myself helps maintain a personal performance edge.",
      reverseB: true,
    },
    {
      trait: "Team Synergy",
      a: "Healthy disagreement in branch planning meetings improves final decision quality.",
      b: "Debating alternative views in meetings slows down execution and creates unnecessary friction.",
      reverseB: true,
    },
  ];

  // Interleave statement A (1..30) and statement B (31..60) so contradictory pairs are spaced across pages
  const list: PsychometricStatement[] = [];
  basePairs.forEach((p, idx) => {
    list.push({
      id: idx + 1,
      text: p.a,
      trait: p.trait,
      pairId: idx + 31,
      reverse: false,
    });
  });
  basePairs.forEach((p, idx) => {
    list.push({
      id: idx + 31,
      text: p.b,
      trait: p.trait,
      pairId: idx + 1,
      reverse: p.reverseB,
    });
  });
  return list;
})();

export function generateMentalMathDrills(count = 16): MentalMathDrill[] {
  const drills: MentalMathDrill[] = [];
  const fractionPairs: Array<[string, string, string]> = [
    ["1/7 as % (2 dec)", "14.28", "1/7 = 14.28% (2/7 = 28.57%)"],
    ["1/8 as %", "12.5", "Half of 25% = 12.5%"],
    ["3/8 as %", "37.5", "3 × 12.5% = 37.5%"],
    ["5/8 as %", "62.5", "5 × 12.5% = 62.5%"],
    ["1/11 as % (2 dec)", "9.09", "Multiples of 9.09%"],
    ["1/12 as % (2 dec)", "8.33", "Half of 16.67%"],
    ["1/15 as % (2 dec)", "6.67", "100 / 15 = 6.67%"],
    ["1/16 as %", "6.25", "Half of 12.5% = 6.25%"],
    ["5/12 as % (2 dec)", "41.67", "5 × 8.33% = 41.67%"],
    ["4/7 as % (2 dec)", "57.14", "4 × 14.285% = 57.14%"],
    ["16.67% of 216", "36", "1/6 × 216 = 36"],
    ["14.28% of 343", "49", "1/7 × 343 = 49"],
    ["37.5% of 128", "48", "3/8 × 128 = 48"],
  ];

  for (let i = 0; i < count; i++) {
    const mode = i % 4;
    const id = `mm-${Date.now()}-${i}-${Math.floor(Math.random() * 1000)}`;
    if (mode === 0) {
      const n = 12 + Math.floor(Math.random() * 39); // 12..50
      drills.push({
        id,
        category: "SQUARES",
        prompt: `${n}² = ?`,
        answer: String(n * n),
        hint: `Base-50 / (a+b)² shortcut: ${n} × ${n} = ${n * n}`,
        target_ms: 2800,
      });
    } else if (mode === 1) {
      const n = 6 + Math.floor(Math.random() * 25); // 6..30
      drills.push({
        id,
        category: "CUBES",
        prompt: `${n}³ = ?`,
        answer: String(n * n * n),
        hint: `${n}² = ${n * n}; multiply by ${n} → ${n * n * n}`,
        target_ms: 3500,
      });
    } else if (mode === 2) {
      const [prompt, answer, hint] =
        fractionPairs[Math.floor(Math.random() * fractionPairs.length)];
      drills.push({
        id,
        category: "FRACTION_PCT",
        prompt,
        answer,
        hint,
        target_ms: 3000,
      });
    } else {
      const a = 12 + Math.floor(Math.random() * 75);
      const b = [11, 12, 15, 25, 19, 99][Math.floor(Math.random() * 6)];
      drills.push({
        id,
        category: "VEDIC_MULT",
        prompt: `${a} × ${b} = ?`,
        answer: String(a * b),
        hint:
          b === 11
            ? `Split & sum adjacent digits for ×11`
            : b === 25
              ? `Divide ${a} by 4 and multiply by 100`
              : b === 99
                ? `${a} × 100 − ${a} = ${a * b}`
                : `Split ${a} × ${b} using Vedic base breakdown`,
        target_ms: 4200,
      });
    }
  }
  return drills;
}

export function buildAdaptiveMockAttempt(examCode: ExamCode): MockAttempt {
  const id = `mock-${examCode.toLowerCase()}-${Date.now().toString(36)}`;
  const now = new Date().toISOString();

  const configs: Record<
    ExamCode,
    {
      title: string;
      cutoff: number;
      maxScore: number;
      sections: Array<{
        id: string;
        name: string;
        duration_sec: number;
        marks_correct: number;
        marks_wrong: number;
        subjects: string[];
      }>;
    }
  > = {
    SBI_PO_PRE: {
      title: "SBI PO Prelims — Adaptive CBT Mock",
      cutoff: 61.5,
      maxScore: 100,
      sections: [
        {
          id: "eng",
          name: "English Language",
          duration_sec: 20 * 60,
          marks_correct: 1,
          marks_wrong: 0.25,
          subjects: ["English Language"],
        },
        {
          id: "quant",
          name: "Quantitative Aptitude",
          duration_sec: 20 * 60,
          marks_correct: 1,
          marks_wrong: 0.25,
          subjects: ["Quantitative Aptitude"],
        },
        {
          id: "reas",
          name: "Reasoning Ability",
          duration_sec: 20 * 60,
          marks_correct: 1,
          marks_wrong: 0.25,
          subjects: ["Reasoning Ability"],
        },
      ],
    },
    SBI_PO_MAINS: {
      title: "SBI PO Mains — High-Order CBT + Descriptive",
      cutoff: 88.5,
      maxScore: 250,
      sections: [
        {
          id: "di",
          name: "Data Analysis & Interpretation",
          duration_sec: 45 * 60,
          marks_correct: 2,
          marks_wrong: 0.5,
          subjects: ["Quantitative Aptitude"],
        },
        {
          id: "reas",
          name: "Reasoning & Computer Aptitude",
          duration_sec: 50 * 60,
          marks_correct: 1.5,
          marks_wrong: 0.375,
          subjects: ["Reasoning Ability"],
        },
        {
          id: "ga",
          name: "General, Economy & Banking Awareness",
          duration_sec: 45 * 60,
          marks_correct: 1,
          marks_wrong: 0.25,
          subjects: ["General & Financial Awareness"],
        },
        {
          id: "eng",
          name: "English Language (Editorial RC)",
          duration_sec: 40 * 60,
          marks_correct: 1,
          marks_wrong: 0.25,
          subjects: ["English Language"],
        },
      ],
    },
    SSC_CGL_T1: {
      title: "SSC CGL Tier-I — Speed CBT Mock",
      cutoff: 142.5,
      maxScore: 200,
      sections: [
        {
          id: "quant",
          name: "Quantitative Aptitude",
          duration_sec: 15 * 60,
          marks_correct: 2,
          marks_wrong: 0.5,
          subjects: ["Quantitative Aptitude"],
        },
        {
          id: "reas",
          name: "General Intelligence & Reasoning",
          duration_sec: 15 * 60,
          marks_correct: 2,
          marks_wrong: 0.5,
          subjects: ["Reasoning Ability"],
        },
        {
          id: "eng",
          name: "English Comprehension",
          duration_sec: 15 * 60,
          marks_correct: 2,
          marks_wrong: 0.5,
          subjects: ["English Language"],
        },
        {
          id: "ga",
          name: "General Awareness",
          duration_sec: 15 * 60,
          marks_correct: 2,
          marks_wrong: 0.5,
          subjects: ["General & Financial Awareness"],
        },
      ],
    },
    SSC_CGL_T2: {
      title: "SSC CGL Tier-II — Merit CBT + Computer + DEST",
      cutoff: 312,
      maxScore: 390,
      sections: [
        {
          id: "sec1",
          name: "Session I: Maths & Reasoning",
          duration_sec: 60 * 60,
          marks_correct: 3,
          marks_wrong: 1,
          subjects: ["Quantitative Aptitude", "Reasoning Ability"],
        },
        {
          id: "sec2",
          name: "Session II: English & General Awareness",
          duration_sec: 60 * 60,
          marks_correct: 3,
          marks_wrong: 1,
          subjects: ["English Language", "General & Financial Awareness"],
        },
      ],
    },
  };

  const cfg = configs[examCode];
  const questions: PracticeQuestion[] = [];
  const sections = cfg.sections.map((sec) => {
    const matched = INITIAL_PRACTICE_QUESTIONS.filter((q) =>
      sec.subjects.includes(q.subject),
    );
    const cloned = matched.map((q, idx) => ({
      ...q,
      id: `${id}-${sec.id}-q${idx + 1}`,
    }));
    questions.push(...cloned);
    return {
      id: sec.id,
      name: sec.name,
      duration_sec: sec.duration_sec,
      marks_correct: sec.marks_correct,
      marks_wrong: sec.marks_wrong,
      question_ids: cloned.map((q) => q.id),
    };
  });

  const responses: MockAttempt["responses"] = {};
  questions.forEach((q, idx) => {
    responses[q.id] = {
      question_id: q.id,
      selected_option: null,
      status: idx === 0 ? "NOT_ANSWERED" : "NOT_VISITED",
      dwell_ms: 0,
      pass_number: 1,
    };
  });

  return {
    id,
    exam_code: examCode,
    title: cfg.title,
    created_at: now,
    status: "IN_PROGRESS",
    cutoff_score: cfg.cutoff,
    max_score: cfg.maxScore,
    sections,
    questions,
    responses,
  };
}

export const INITIAL_ARCHIVED_ATTEMPTS: MockAttempt[] = [
  (() => {
    const a = buildAdaptiveMockAttempt("SBI_PO_PRE");
    a.id = "attempt-sbi-pre-01";
    a.title = "SBI PO Prelims — Adaptive Mock #04";
    a.created_at = "2026-12-23T09:15:00Z";
    a.submitted_at = "2026-12-23T10:15:00Z";
    a.status = "SUBMITTED";
    a.questions.forEach((q, idx) => {
      const isRight = idx !== 2 && idx !== 5;
      const isTrap = idx === 5;
      a.responses[q.id] = {
        question_id: q.id,
        selected_option: idx === 6 ? null : isRight ? q.correct_option : (q.correct_option + 1) % 4,
        status: idx === 6 ? "NOT_VISITED" : idx === 3 ? "ANSWERED_MARKED" : "ANSWERED",
        dwell_ms: isTrap ? 118000 : idx === 3 ? 64000 : 34000 + idx * 4500,
        pass_number: idx === 3 || idx === 4 ? 2 : 1,
      };
    });
    return a;
  })(),
  (() => {
    const a = buildAdaptiveMockAttempt("SSC_CGL_T2");
    a.id = "attempt-ssc-t2-01";
    a.title = "SSC CGL Tier-II — Full Simulation #02";
    a.created_at = "2026-12-20T14:00:00Z";
    a.submitted_at = "2026-12-20T16:15:00Z";
    a.status = "SUBMITTED";
    a.computer_score_pct = 76;
    a.dest = {
      gross_wpm: 34,
      net_wpm: 32,
      keystrokes: 2040,
      error_pct: 3.8,
      passed: true,
      cutoff_error_pct: 20,
      elapsed_seconds: 862,
    };
    a.questions.forEach((q, idx) => {
      const isRight = idx !== 1 && idx !== 7;
      a.responses[q.id] = {
        question_id: q.id,
        selected_option: isRight ? q.correct_option : (q.correct_option + 2) % 4,
        status: idx === 4 ? "ANSWERED_MARKED" : "ANSWERED",
        dwell_ms: idx === 1 ? 104000 : 31000 + idx * 5200,
        pass_number: idx === 4 || idx === 6 ? 2 : 1,
      };
    });
    return a;
  })(),
];

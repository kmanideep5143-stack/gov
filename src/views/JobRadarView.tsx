import React, { useMemo, useState } from "react";
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MapPin,
  Radar,
  ShieldCheck,
} from "lucide-react";
import { useGovPrep } from "../context/GovPrepContext";
import { refreshJobs, safeExternalUrl } from "../lib/api";
import type { JobCategory, JobStatus } from "../types";

type JurisdictionFilter = "ALL" | "AP_STATE" | "CENTRAL";

const CATEGORY_OPTIONS: Array<{ value: "ALL" | JobCategory; label: string }> = [
  { value: "ALL", label: "All Categories" },
  { value: "AP_STATE", label: "AP State" },
  { value: "BANKING", label: "Banking" },
  { value: "SSC_CENTRAL", label: "SSC / Central" },
  { value: "REGULATORY", label: "Regulatory" },
  { value: "PSU_TRAINEE", label: "PSU" },
  { value: "DEFENCE_RAILWAYS", label: "Defence & Rail" },
];

export function JobRadarView() {
  const { jobs, setJobsList, updateJobStatus, showToast } = useGovPrep();

  const [jurisdiction, setJurisdiction] = useState<JurisdictionFilter>("ALL");
  const [category, setCategory] = useState<"ALL" | JobCategory>("ALL");
  const [only2027, setOnly2027] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"ALL" | JobStatus>("ALL");
  const [selectedId, setSelectedId] = useState<string>(() => jobs[0]?.id ?? "");
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  // Strictly enforce AP State + Central Non-IT generalist openings only
  const filteredJobs = useMemo(() => {
    return jobs.filter((j) => {
      if (!j.is_non_it) return false;
      if (jurisdiction !== "ALL" && j.jurisdiction !== jurisdiction) return false;
      if (category !== "ALL" && j.category !== category) return false;
      if (only2027 && !j.is_eligible_2027_grad) return false;
      if (statusFilter !== "ALL" && j.status !== statusFilter) return false;
      return true;
    });
  }, [jobs, jurisdiction, category, only2027, statusFilter]);

  const activeJob = useMemo(
    () =>
      filteredJobs.find((j) => j.id === selectedId) ?? filteredJobs[0] ?? null,
    [filteredJobs, selectedId],
  );

  async function handleScanOpenings() {
    if (scanning) return;
    setScanning(true);
    setScanError(null);
    try {
      const res = await refreshJobs();
      if (Array.isArray(res.jobs) && res.jobs.length > 0) {
        setJobsList(res.jobs);
        setSelectedId(res.jobs[0].id);
        showToast(
          res.added > 0
            ? `Radar added ${res.added} new AP/Central generalist opening(s)`
            : "Radar synchronized with latest AP + Central notifications",
        );
      }
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : "Failed to scan openings.",
      );
    } finally {
      setScanning(false);
    }
  }

  const officialHref = activeJob
    ? safeExternalUrl(activeJob.notification_url)
    : null;

  return (
    <div className="h-full flex flex-col gap-3 min-h-0">
      {/* Multi-Axis Filter Toolbar */}
      <section className="aurora-panel rounded-2xl p-3 shrink-0 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Jurisdiction Filter */}
          <div className="flex items-center rounded-lg bg-[#0A0F22] p-0.5 border border-white/[0.07] text-[11px] font-medium">
            {(
              [
                { id: "ALL", label: "AP + Central" },
                { id: "AP_STATE", label: "AP State Only" },
                { id: "CENTRAL", label: "Central Govt" },
              ] as const
            ).map((j) => (
              <button
                key={j.id}
                type="button"
                onClick={() => setJurisdiction(j.id)}
                className={`rounded-md px-2.5 py-1 transition-colors whitespace-nowrap ${
                  jurisdiction === j.id
                    ? "bg-[#9B8CFF] text-[#080B18] font-semibold"
                    : "text-[#929BB5] hover:text-[#F5F6FF]"
                }`}
              >
                {j.label}
              </button>
            ))}
          </div>

          {/* Category Select */}
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as "ALL" | JobCategory)}
            aria-label="Filter by category"
            className="rounded-lg border border-white/[0.1] bg-[#0A0F22] px-2.5 py-1.5 text-xs text-[#F5F6FF] focus:border-[#9B8CFF] focus:outline-none"
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <div className="flex items-center rounded-lg bg-[#0A0F22] p-0.5 border border-white/[0.07] font-mono text-[10.5px]">
            {(["ALL", "NEW", "SAVED", "APPLIED"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md px-2 py-1 transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? "bg-[#1A2242] text-[#F5F6FF] font-semibold"
                    : "text-[#929BB5] hover:text-[#F5F6FF]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* 2027 Grad Only Toggle */}
          <button
            type="button"
            onClick={() => setOnly2027((v) => !v)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              only2027
                ? "border-[#B9F36A]/50 bg-[#B9F36A]/15 text-[#B9F36A]"
                : "border-white/[0.1] bg-[#0A0F22] text-[#929BB5] hover:text-[#F5F6FF]"
            }`}
          >
            2027 Grad Only {only2027 ? "✓" : ""}
          </button>
        </div>

        {/* Scan Openings Button */}
        <button
          type="button"
          disabled={scanning}
          onClick={() => void handleScanOpenings()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#48C8FF] px-3.5 py-1.5 text-xs font-semibold text-[#080B18] hover:brightness-110 disabled:opacity-60 whitespace-nowrap"
        >
          {scanning ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Radar className="h-3.5 w-3.5" />
          )}
          Scan Openings
        </button>
      </section>

      {scanError && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200 shrink-0">
          {scanError}
        </div>
      )}

      {/* Master-Detail Split Pane */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Left 5 Cols: Scrollable Openings List */}
        <section className="lg:col-span-5 min-h-[300px] lg:min-h-0 aurora-panel rounded-2xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-3.5 py-2.5 shrink-0">
            <span className="font-display text-xs font-semibold text-[#F5F6FF]">
              AP + Central Non-IT Generalist Openings
            </span>
            <span className="font-mono text-[10.5px] text-[#929BB5] tabular-nums">
              {filteredJobs.length} roles
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-2.5 space-y-2">
            {filteredJobs.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#929BB5]">
                No AP State or Central Non-IT openings match your current filters.
              </div>
            ) : (
              filteredJobs.map((job) => {
                const isSelected = activeJob?.id === job.id;
                return (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => setSelectedId(job.id)}
                    className={`w-full rounded-xl border p-3 text-left transition-all ${
                      isSelected
                        ? "border-[#9B8CFF]/55 bg-[#182042]"
                        : "border-white/[0.065] bg-[#0B1024]/80 hover:border-white/[0.16]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-mono text-[10px]">
                        <span
                          className={`rounded border px-1.5 py-0.5 font-bold ${
                            job.jurisdiction === "AP_STATE"
                              ? "border-[#FBBF24]/45 bg-[#FBBF24]/15 text-[#FBBF24]"
                              : "border-[#9B8CFF]/45 bg-[#9B8CFF]/15 text-[#C7BDFF]"
                          }`}
                        >
                          {job.jurisdiction === "AP_STATE" ? "AP" : "CENTRAL"}
                        </span>
                        <span className="text-[#929BB5]">{job.category}</span>
                      </div>
                      <span
                        className={`font-mono text-[10px] font-semibold ${
                          job.status === "APPLIED"
                            ? "text-[#B9F36A]"
                            : job.status === "SAVED"
                              ? "text-[#48C8FF]"
                              : "text-[#929BB5]"
                        }`}
                      >
                        {job.status}
                      </span>
                    </div>

                    <div className="mt-1.5 text-xs font-semibold text-[#F5F6FF] leading-snug">
                      {job.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#929BB5] truncate">
                      {job.organization}
                    </div>

                    <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[#929BB5] tabular-nums">
                      <span>Due {job.deadline}</span>
                      <span
                        className={
                          job.is_eligible_2027_grad
                            ? "text-[#B9F36A]"
                            : "text-rose-300"
                        }
                      >
                        {job.is_eligible_2027_grad
                          ? "2027 B.Tech Eligible"
                          : "Pre-Jun 2027 Cycle"}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Right 7 Cols: Full Opportunity Dossier */}
        <section className="lg:col-span-7 min-h-[340px] lg:min-h-0 aurora-panel rounded-2xl p-5 flex flex-col justify-between gap-4 overflow-y-auto thin-scroll">
          {activeJob ? (
            <>
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <span
                        className={
                          activeJob.jurisdiction === "AP_STATE"
                            ? "text-[#FBBF24] font-bold"
                            : "text-[#9B8CFF] font-bold"
                        }
                      >
                        {activeJob.jurisdiction === "AP_STATE"
                          ? "ANDHRA PRADESH STATE"
                          : "CENTRAL GOVERNMENT"}
                      </span>
                      <span className="text-white/25">·</span>
                      <span className="text-[#929BB5]">
                        NON-IT GENERALIST OFFICER
                      </span>
                    </div>
                    <h1 className="mt-1 font-display text-xl font-bold text-[#F5F6FF]">
                      {activeJob.title}
                    </h1>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#929BB5]">
                      <span>{activeJob.organization}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 text-[#C8D0E8]">
                        <MapPin className="h-3.5 w-3.5 text-[#48C8FF]" />
                        {activeJob.location}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Key Metadata Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-white/[0.07] bg-[#0B1024]/85 p-3">
                    <div className="text-[10.5px] text-[#929BB5]">Pay Scale / CTC</div>
                    <div className="mt-0.5 font-mono text-xs font-semibold text-[#B9F36A]">
                      {activeJob.pay_scale}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-[#0B1024]/85 p-3">
                    <div className="text-[10.5px] text-[#929BB5]">Vacancies</div>
                    <div className="mt-0.5 font-mono text-xs font-semibold text-[#F5F6FF]">
                      {activeJob.vacancies}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-[#0B1024]/85 p-3">
                    <div className="text-[10.5px] text-[#929BB5]">Deadline</div>
                    <div className="mt-0.5 font-mono text-xs font-semibold text-[#FBBF24] tabular-nums">
                      {activeJob.deadline} ({activeJob.days_left}d left)
                    </div>
                  </div>
                </div>

                {/* June 2027 B.Tech Eligibility Verification */}
                <div
                  className={`rounded-xl border p-3.5 flex items-start gap-2.5 ${
                    activeJob.is_eligible_2027_grad
                      ? "border-[#B9F36A]/35 bg-[#B9F36A]/10"
                      : "border-[#FBBF24]/35 bg-[#FBBF24]/10"
                  }`}
                >
                  <ShieldCheck
                    className={`h-4.5 w-4.5 shrink-0 mt-0.5 ${
                      activeJob.is_eligible_2027_grad
                        ? "text-[#B9F36A]"
                        : "text-[#FBBF24]"
                    }`}
                  />
                  <div className="text-xs leading-relaxed">
                    <div className="font-semibold text-[#F5F6FF]">
                      June 2027 B.Tech Eligibility:{" "}
                      {activeJob.is_eligible_2027_grad
                        ? "CONFIRMED ELIGIBLE"
                        : "EARLIER CYCLE — MONITOR Q3 2027"}
                    </div>
                    <p className="mt-0.5 text-[#D2DAF0]">
                      {activeJob.eligibility_notes}
                    </p>
                  </div>
                </div>

                {/* Summary & Selection Stages */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#F5F6FF]">
                    Role Brief & Exam Stages
                  </div>
                  <p className="text-xs leading-relaxed text-[#C8D0E8]">
                    {activeJob.summary}
                  </p>
                  <div className="font-mono text-[11px] text-[#48C8FF]">
                    Stages: {activeJob.exam_stage}
                  </div>
                </div>

                {/* Syllabus Overlap */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#929BB5]">
                  <span className="font-mono text-[10.5px] text-[#9B8CFF]">
                    SYLLABUS OVERLAP:
                  </span>
                  {activeJob.syllabus_overlap.map((item, idx) => (
                    <span key={item} className="text-[#F5F6FF]">
                      {item}
                      {idx < activeJob.syllabus_overlap.length - 1 && (
                        <span className="ml-2 text-white/25">·</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void updateJobStatus(
                        activeJob.id,
                        activeJob.status === "SAVED" ? "NEW" : "SAVED",
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      activeJob.status === "SAVED"
                        ? "border-[#48C8FF]/50 bg-[#48C8FF]/18 text-[#48C8FF]"
                        : "border-white/[0.12] bg-white/[0.04] text-[#F5F6FF] hover:border-[#48C8FF]/45"
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {activeJob.status === "SAVED" ? "Saved ✓" : "Save"}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      void updateJobStatus(
                        activeJob.id,
                        activeJob.status === "APPLIED" ? "SAVED" : "APPLIED",
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      activeJob.status === "APPLIED"
                        ? "border-[#B9F36A]/55 bg-[#B9F36A]/20 text-[#B9F36A]"
                        : "border-[#B9F36A]/35 bg-[#B9F36A]/10 text-[#B9F36A] hover:bg-[#B9F36A]/20"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {activeJob.status === "APPLIED" ? "Applied ✓" : "Mark Applied"}
                  </button>
                </div>

                {officialHref && (
                  <a
                    href={officialHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#9B8CFF] px-4 py-2 text-xs font-semibold text-[#080B18] hover:brightness-110 whitespace-nowrap"
                  >
                    Open Official Notification
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </>
          ) : (
            <div className="m-auto text-xs text-[#929BB5]">
              Select an AP State or Central Non-IT opening to view its full dossier.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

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
import { GlassFolder } from "../components/GlassFolder";
import { CornerBracketFrame } from "../components/CornerBracketFrame";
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
  const [openFolder, setOpenFolder] = useState<"AP" | "CENTRAL" | null>(null);
  const [category, setCategory] = useState<"ALL" | JobCategory>("ALL");
  const [only2027, setOnly2027] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"ALL" | JobStatus>("ALL");
  const [selectedId, setSelectedId] = useState<string>(() => jobs[0]?.id ?? "");
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  // Strictly enforce AP State + Central Non-IT generalist openings only
  const apJobs = useMemo(
    () => jobs.filter((j) => j.is_non_it && j.jurisdiction === "AP_STATE"),
    [jobs],
  );
  const centralJobs = useMemo(
    () => jobs.filter((j) => j.is_non_it && j.jurisdiction === "CENTRAL"),
    [jobs],
  );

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
            ? `Added ${res.added} new AP/Central generalist opening(s)`
            : "Radar synced with AP + Central non-IT notifications",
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
    <div className="h-full flex flex-col gap-4 min-h-0">
      {/* Top 2 Interactive 3D Frosted Glass Folders (AP State Ember + Central Dusk/Glacier) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 shrink-0 pt-2">
        <GlassFolder
          compact
          title="Andhra Pradesh State"
          subtitle="APPSC Group-I/II · AP Police SI · AP FRO · AP Discoms"
          badgeText={`AP STATE · ${apJobs.length} POSTS`}
          palette="ember"
          isOpen={openFolder === "AP"}
          onToggle={() => {
            const nextOpen = openFolder === "AP" ? null : "AP";
            setOpenFolder(nextOpen);
            setJurisdiction(nextOpen === "AP" ? "AP_STATE" : "ALL");
          }}
          items={apJobs.slice(0, 3).map((j) => ({
            id: j.id,
            title: j.title.split("(")[0].trim(),
            meta: j.is_eligible_2027_grad ? "2027 OK" : "MONITOR",
            statusColor: j.is_eligible_2027_grad ? "text-[#10B981]" : "text-[#F59E0B]",
            onClick: () => {
              setJurisdiction("AP_STATE");
              setSelectedId(j.id);
              setOpenFolder(null);
            },
          }))}
        />

        <GlassFolder
          compact
          title="All-India Central Govt"
          subtitle="SBI · IBPS · SSC CGL · RBI · SEBI · NABARD · RRB"
          badgeText={`CENTRAL · ${centralJobs.length} POSTS`}
          palette="glacier"
          isOpen={openFolder === "CENTRAL"}
          onToggle={() => {
            const nextOpen = openFolder === "CENTRAL" ? null : "CENTRAL";
            setOpenFolder(nextOpen);
            setJurisdiction(nextOpen === "CENTRAL" ? "CENTRAL" : "ALL");
          }}
          items={centralJobs.slice(0, 3).map((j) => ({
            id: j.id,
            title: j.title.split("—")[0].trim(),
            meta: j.is_eligible_2027_grad ? "2027 OK" : "MONITOR",
            statusColor: j.is_eligible_2027_grad ? "text-[#10B981]" : "text-[#F59E0B]",
            onClick: () => {
              setJurisdiction("CENTRAL");
              setSelectedId(j.id);
              setOpenFolder(null);
            },
          }))}
        />
      </div>

      {/* Compact Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[#25252B] py-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center border border-[#25252B] bg-[#111114] p-0.5 text-[11px] font-medium">
            {(
              [
                { id: "ALL", label: "All" },
                { id: "AP_STATE", label: "AP State" },
                { id: "CENTRAL", label: "Central" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setJurisdiction(opt.id)}
                className={`px-2.5 py-1 transition-colors whitespace-nowrap ${
                  jurisdiction === opt.id
                    ? "bg-[#F2F2F5] text-[#0A0A0C] font-semibold"
                    : "text-[#8C8C96] hover:text-[#F2F2F5]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as "ALL" | JobCategory)}
            aria-label="Category filter"
            className="border border-[#25252B] bg-[#111114] px-2.5 py-1 text-xs text-[#F2F2F5] focus:border-[#4B4B56] focus:outline-none"
          >
            {CATEGORY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center border border-[#25252B] bg-[#111114] p-0.5 font-mono text-[10.5px]">
            {(["ALL", "NEW", "SAVED", "APPLIED"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2 py-1 transition-colors ${
                  statusFilter === st
                    ? "bg-[#1D1D22] text-[#F2F2F5] font-semibold"
                    : "text-[#8C8C96] hover:text-[#F2F2F5]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setOnly2027((v) => !v)}
            className={`border px-2.5 py-1 font-mono text-[10.5px] transition-colors whitespace-nowrap ${
              only2027
                ? "border-[#10B981]/60 bg-[#10B981]/12 text-[#10B981]"
                : "border-[#25252B] bg-[#111114] text-[#8C8C96] hover:text-[#F2F2F5]"
            }`}
          >
            2027 Grad Only {only2027 ? "✓" : ""}
          </button>
        </div>

        <button
          type="button"
          disabled={scanning}
          onClick={() => void handleScanOpenings()}
          className="inline-flex items-center gap-1.5 bg-[#F2F2F5] px-3.5 py-1.5 text-xs font-semibold text-[#0A0A0C] hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
        >
          {scanning ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Radar className="h-3.5 w-3.5" />
          )}
          Scan Openings
        </button>
      </div>

      {scanError && (
        <div className="border border-[#F43F5E]/40 bg-[#F43F5E]/10 px-3 py-1.5 text-xs text-[#F43F5E] shrink-0">
          {scanError}
        </div>
      )}

      {/* Split-Pane Openings Selector + Opportunity Dossier */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-5 min-h-[240px] lg:min-h-0 border border-[#25252B] bg-[#111114] flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#25252B] px-4 py-2.5 shrink-0 font-mono text-[10.5px]">
            <span className="text-[#8C8C96] uppercase">Non-IT Generalist List</span>
            <span className="text-[#F2F2F5] tabular-nums">{filteredJobs.length}</span>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-2.5 space-y-2">
            {filteredJobs.map((job) => {
              const selected = activeJob?.id === job.id;
              return (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => setSelectedId(job.id)}
                  className={`w-full border p-3 text-left transition-colors ${
                    selected
                      ? "border-[#F2F2F5]/60 bg-[#1D1D22]"
                      : "border-[#25252B] bg-[#17171B] hover:border-[#35353E]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                    <span
                      className={
                        job.jurisdiction === "AP_STATE"
                          ? "text-[#F59E0B] font-semibold"
                          : "text-[#38BDF8] font-semibold"
                      }
                    >
                      {job.jurisdiction === "AP_STATE" ? "AP STATE" : "CENTRAL"}
                    </span>
                    <span
                      className={
                        job.status === "APPLIED"
                          ? "text-[#10B981]"
                          : job.status === "SAVED"
                            ? "text-[#F2F2F5]"
                            : "text-[#8C8C96]"
                      }
                    >
                      {job.status}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[#F2F2F5] leading-snug">
                    {job.title}
                  </div>
                  <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-[#8C8C96] tabular-nums">
                    <span>Due {job.deadline}</span>
                    <span
                      className={
                        job.is_eligible_2027_grad
                          ? "text-[#10B981]"
                          : "text-[#F59E0B]"
                      }
                    >
                      {job.is_eligible_2027_grad ? "2027 Eligible" : "Pre-Jun 2027"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <CornerBracketFrame
          className="lg:col-span-7 min-h-[280px] lg:min-h-0 flex flex-col overflow-hidden"
          innerClassName="p-5 flex-1 min-h-0 flex flex-col justify-between gap-4 overflow-y-auto thin-scroll"
        >
          {activeJob ? (
            <>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center gap-2 font-mono text-[10.5px]">
                    <span
                      className={
                        activeJob.jurisdiction === "AP_STATE"
                          ? "text-[#F59E0B] font-semibold"
                          : "text-[#38BDF8] font-semibold"
                      }
                    >
                      {activeJob.jurisdiction === "AP_STATE" ? "AP STATE" : "CENTRAL"}
                    </span>
                    <span className="text-[#35353E]">·</span>
                    <span className="text-[#8C8C96]">{activeJob.category}</span>
                    <span className="text-[#35353E]">·</span>
                    <span className="text-[#10B981]">NON-IT GENERALIST</span>
                  </div>
                  <h2 className="mt-1.5 font-display text-xl font-bold text-[#F2F2F5]">
                    {activeJob.title}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#8C8C96]">
                    <span>{activeJob.organization}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 text-[#CACAD2]">
                      <MapPin className="h-3.5 w-3.5" />
                      {activeJob.location}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 border-y border-[#25252B] py-3.5">
                  <div>
                    <div className="font-mono text-[10px] text-[#8C8C96] uppercase">Pay Scale</div>
                    <div className="mt-0.5 font-mono text-xs font-semibold text-[#10B981]">
                      {activeJob.pay_scale}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] text-[#8C8C96] uppercase">Vacancies</div>
                    <div className="mt-0.5 font-mono text-xs font-semibold text-[#F2F2F5]">
                      {activeJob.vacancies}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] text-[#8C8C96] uppercase">Deadline</div>
                    <div className="mt-0.5 font-mono text-xs font-semibold text-[#F59E0B] tabular-nums">
                      {activeJob.deadline} ({activeJob.days_left}d)
                    </div>
                  </div>
                </div>

                <div
                  className={`border p-3 flex items-start gap-2.5 text-xs ${
                    activeJob.is_eligible_2027_grad
                      ? "border-[#10B981]/35 bg-[#10B981]/10"
                      : "border-[#F59E0B]/35 bg-[#F59E0B]/10"
                  }`}
                >
                  <ShieldCheck
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      activeJob.is_eligible_2027_grad
                        ? "text-[#10B981]"
                        : "text-[#F59E0B]"
                    }`}
                  />
                  <div>
                    <div className="font-semibold text-[#F2F2F5]">
                      2027 Grad Eligible:{" "}
                      {activeJob.is_eligible_2027_grad ? "Confirmed" : "Earlier Cycle"}
                    </div>
                    <p className="mt-0.5 text-[#CACAD2]">
                      {activeJob.eligibility_notes}
                    </p>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[#CACAD2]">
                  {activeJob.summary}
                </p>

                <div className="font-mono text-[11px] text-[#8C8C96]">
                  Stages:{" "}
                  <span className="text-[#F2F2F5]">{activeJob.exam_stage}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#25252B] pt-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void updateJobStatus(
                        activeJob.id,
                        activeJob.status === "SAVED" ? "NEW" : "SAVED",
                      )
                    }
                    className={`inline-flex items-center gap-1.5 border px-3.5 py-2 text-xs font-medium transition-colors ${
                      activeJob.status === "SAVED"
                        ? "border-[#F2F2F5] bg-[#1D1D22] text-[#F2F2F5]"
                        : "border-[#35353E] bg-[#17171B] text-[#CACAD2] hover:text-[#F2F2F5]"
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {activeJob.status === "SAVED" ? "Saved" : "Save"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void updateJobStatus(
                        activeJob.id,
                        activeJob.status === "APPLIED" ? "SAVED" : "APPLIED",
                      )
                    }
                    className={`inline-flex items-center gap-1.5 border px-3.5 py-2 text-xs font-medium transition-colors ${
                      activeJob.status === "APPLIED"
                        ? "border-[#10B981] bg-[#10B981]/15 text-[#10B981]"
                        : "border-[#35353E] bg-[#17171B] text-[#10B981] hover:border-[#10B981]/60"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {activeJob.status === "APPLIED" ? "Applied" : "Mark Applied"}
                  </button>
                </div>

                {officialHref && (
                  <a
                    href={officialHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 bg-[#F2F2F5] px-4 py-2 text-xs font-semibold text-[#0A0A0C] hover:opacity-90 whitespace-nowrap"
                  >
                    Official Notification
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </>
          ) : (
            <div className="m-auto text-xs text-[#8C8C96]">
              Select an AP State or Central Non-IT opening to view dossier.
            </div>
          )}
        </CornerBracketFrame>
      </div>
    </div>
  );
}

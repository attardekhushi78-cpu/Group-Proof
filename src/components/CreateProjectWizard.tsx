"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Plus, X, ArrowRight, Sparkles } from "lucide-react";
import { DEFAULT_DOMAINS, type Project } from "@/types/domain";

interface CreateProjectWizardProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function CreateProjectWizard({
  open,
  onClose,
  onCreated,
}: CreateProjectWizardProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [teamSize, setTeamSize] = useState(4);
  const [selectedDomains, setSelectedDomains] = useState<string[]>([
    "Coding",
    "Research",
    "Documentation",
    "Testing",
  ]);
  const [creatorDomains, setCreatorDomains] = useState<string[]>([
    "Coding",
    "Testing",
  ]);
  const [customDomain, setCustomDomain] = useState("");
  const [allDomains, setAllDomains] = useState<string[]>([...DEFAULT_DOMAINS]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdProject, setCreatedProject] = useState<Project | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  if (!open) return null;

  const toggleProjectDomain = (domain: string) => {
    setSelectedDomains((prev) => {
      const next = prev.includes(domain)
        ? prev.filter((d) => d !== domain)
        : [...prev, domain];
      setCreatorDomains((cd) => cd.filter((d) => next.includes(d)));
      return next;
    });
  };

  const toggleCreatorDomain = (domain: string) => {
    setCreatorDomains((prev) =>
      prev.includes(domain) ? prev.filter((d) => d !== domain) : [...prev, domain]
    );
  };

  const handleAddCustomDomain = () => {
    const clean = customDomain.trim();
    if (!clean) return;
    if (!allDomains.some((d) => d.toLowerCase() === clean.toLowerCase())) {
      setAllDomains((prev) => [...prev, clean]);
    }
    if (!selectedDomains.some((d) => d.toLowerCase() === clean.toLowerCase())) {
      setSelectedDomains((prev) => [...prev, clean]);
    }
    setCustomDomain("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          teamSize,
          domains: selectedDomains,
          creatorDomains:
            creatorDomains.length > 0 ? creatorDomains : selectedDomains.slice(0, 2),
        }),
      });
      const data = (await res.json()) as { project?: Project; error?: string };
      if (!res.ok || !data.project) {
        setError(data.error ?? "Unable to create project.");
        return;
      }
      setCreatedProject(data.project);
      onCreated();
    } catch {
      setError("Network error while creating project.");
    } finally {
      setLoading(false);
    }
  };

  const copyText = (value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedCode(value);
    setTimeout(() => setCopiedCode(null), 1600);
  };

  const handleResetAndClose = () => {
    setCreatedProject(null);
    setName("");
    setDescription("");
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div className="w-full max-w-2xl border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] shadow-2xl my-8">
        <div className="px-6 py-4 border-b border-[#d6d9e0] dark:border-[#262b34] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#0f766e] dark:text-teal-400">
              {createdProject ? "Project Ready" : "Create New Project Wizard"}
            </p>
            <h2 className="text-base font-semibold">
              {createdProject
                ? createdProject.name
                : "Configure Project Domains & Invite Codes"}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="p-1.5 border border-[#d6d9e0] dark:border-[#262b34] hover:bg-[#efeff2] dark:hover:bg-[#1b2028] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {createdProject ? (
          <div className="p-6 space-y-5">
            <div className="p-3.5 border border-[#0f766e]/40 bg-[#0f766e]/5 text-xs flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#0f766e] dark:text-teal-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Two separate role codes generated successfully.
                </p>
                <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                  Share the Student Invite Code with teammates and the Teacher Share
                  Code with your faculty evaluator (teachers are never counted as
                  student members).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10]">
                <p className="text-[11px] font-mono uppercase text-slate-500">
                  Student Invite Code
                </p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xl font-mono font-bold tracking-wider">
                    {createdProject.studentInviteCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(createdProject.studentInviteCode)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] cursor-pointer"
                  >
                    {copiedCode === createdProject.studentInviteCode ? (
                      <Check className="w-3.5 h-3.5 text-teal-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>Copy</span>
                  </button>
                </div>
              </div>

              <div className="p-4 border border-[#0f766e]/40 bg-[#0f766e]/5">
                <p className="text-[11px] font-mono uppercase text-[#0f766e] dark:text-teal-400">
                  Teacher Share Code
                </p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xl font-mono font-bold tracking-wider">
                    {createdProject.teacherShareCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(createdProject.teacherShareCode)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] cursor-pointer"
                  >
                    {copiedCode === createdProject.teacherShareCode ? (
                      <Check className="w-3.5 h-3.5 text-teal-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>Copy</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-4 py-2 text-xs font-medium border border-[#d6d9e0] dark:border-[#262b34] cursor-pointer"
              >
                Back to Hub
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = createdProject.id;
                  handleResetAndClose();
                  router.push(`/projects/${id}`);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#0f766e] text-white hover:bg-[#0d655e] cursor-pointer"
              >
                <span>Open Project Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium mb-1">
                  Project Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Autonomous Attendance & Lab Queue System"
                  className="w-full px-3 py-2 text-sm border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] focus:outline-none focus:border-[#0f766e]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Target Team Size
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={teamSize}
                  onChange={(e) => setTeamSize(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] focus:outline-none focus:border-[#0f766e]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                Project Description
              </label>
              <textarea
                required
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe the project goal, deliverables, and evaluation context..."
                className="w-full px-3 py-2 text-sm border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] focus:outline-none focus:border-[#0f766e]"
              />
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium">
                  Active Work Domains ({selectedDomains.length} selected)
                </label>
                <span className="text-[11px] text-slate-500">
                  Teammates can hold multiple domains
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {allDomains.map((domain) => {
                  const checked = selectedDomains.includes(domain);
                  return (
                    <label
                      key={domain}
                      className={`flex items-center gap-2 px-2.5 py-2 text-xs border cursor-pointer select-none transition-colors ${
                        checked
                          ? "border-[#0f766e] bg-[#0f766e]/10 text-[#0f766e] dark:text-teal-300 font-medium"
                          : "border-[#d6d9e0] dark:border-[#262b34] hover:border-slate-400"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleProjectDomain(domain)}
                        className="accent-[#0f766e]"
                      />
                      <span className="truncate">{domain}</span>
                    </label>
                  );
                })}
              </div>

              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={customDomain}
                  onChange={(e) => setCustomDomain(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCustomDomain();
                    }
                  }}
                  placeholder="+ Add Custom Domain (e.g., PCB Design, UI/UX, Field Survey)"
                  className="flex-1 px-3 py-1.5 text-xs border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] focus:outline-none focus:border-[#0f766e]"
                />
                <button
                  type="button"
                  onClick={handleAddCustomDomain}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#d6d9e0] dark:border-[#262b34] hover:bg-[#efeff2] dark:hover:bg-[#1b2028] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Domain</span>
                </button>
              </div>
            </div>

            {selectedDomains.length > 0 && (
              <div className="space-y-1.5 pt-1 border-t border-[#d6d9e0] dark:border-[#262b34]">
                <label className="block text-xs font-medium pt-2">
                  Your Initial Assigned Domains (you can log in any domain later)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {selectedDomains.map((domain) => {
                    const active = creatorDomains.includes(domain);
                    return (
                      <button
                        key={domain}
                        type="button"
                        onClick={() => toggleCreatorDomain(domain)}
                        className={`px-2.5 py-1 text-xs border cursor-pointer ${
                          active
                            ? "bg-[#0f766e] text-white border-[#0f766e]"
                            : "border-[#d6d9e0] dark:border-[#262b34] text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        {domain}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {error && (
              <div className="p-2.5 text-xs border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-4 py-2 text-xs font-medium border border-[#d6d9e0] dark:border-[#262b34] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 text-xs font-medium bg-[#0f766e] text-white hover:bg-[#0d655e] disabled:opacity-50 cursor-pointer"
              >
                {loading ? "Creating..." : "Create Project & Generate Codes"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

import React, { useState, useEffect, useCallback } from "react";
import {
  Users,
  AlertTriangle,
  CheckCircle,
  HelpCircle,
  MessageSquare,
  Shield,
  Clock,
  Search,
  PlusCircle,
  RefreshCw,
  Sliders,
  Send,
  Cpu,
  Database,
  Download,
} from "lucide-react";
import {
  adminFetchAllUsers,
  adminFetchAllIssues,
  adminUpdateIssue,
  adminSetUserRole,
  addIssueEntry,
  adminDeleteUser,
  adminDeleteIssue,
  fetchIssues,
  exportAllUserTelemetry,
  getStorageMode,
} from "../lib/storage";
import { UserAccount, ComplaintIssue, MetabolicProfile } from "../types";

interface AdminConsoleProps {
  currentUserProfile: MetabolicProfile;
  onRefreshTelemetry: () => void;
  uxMode: "simple" | "expert";
  activeUserUid: string;
  activeUserEmail: string;
}

export default function AdminConsole({
  currentUserProfile,
  onRefreshTelemetry,
  activeUserUid,
  activeUserEmail,
}: AdminConsoleProps) {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [issues, setIssues] = useState<ComplaintIssue[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [activeSubTab, setActiveSubTab] = useState<"issues" | "users" | "add_issue" | "diagnostics">("issues");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");

  // New Issue Form
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCategory, setNewCategory] = useState<ComplaintIssue["category"]>("General Feedback");
  const [newSeverity, setNewSeverity] = useState<ComplaintIssue["severity"]>("Medium");
  const [reporterName, setReporterName] = useState(currentUserProfile.name || "");
  const [reporterEmail, setReporterEmail] = useState(activeUserEmail || "");

  // Admin Response
  const [respondingToId, setRespondingToId] = useState<string | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState<ComplaintIssue["status"]>("Investigating");

  // Diagnostics
  const [serverHealth, setServerHealth] = useState<{
    ok: boolean;
    geminiConfigured: boolean;
    model: string;
  } | null>(null);

  const isAdminUser = Boolean(currentUserProfile.isAdmin);

  const reloadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      if (isAdminUser) {
        const [allUsers, allIssues] = await Promise.all([
          adminFetchAllUsers(),
          adminFetchAllIssues(),
        ]);
        setUsers(allUsers);
        setIssues(allIssues);
      } else {
        const myIssues = await fetchIssues();
        setIssues(myIssues);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err?.message || "Failed to load support tickets.");
    } finally {
      setLoading(false);
    }
  }, [isAdminUser]);

  useEffect(() => {
    reloadData();
  }, [reloadData]);

  useEffect(() => {
    if (activeSubTab !== "diagnostics") return;
    fetch("/api/health")
      .then((r) => r.json())
      .then((data) => setServerHealth(data))
      .catch(() => setServerHealth(null));
  }, [activeSubTab]);

  const handleToggleAdminStatus = async (userId: string, currentStatus: boolean | undefined) => {
    if (userId === activeUserUid) {
      setErrorMsg("You cannot remove your own administrator role.");
      return;
    }
    try {
      setLoading(true);
      await adminSetUserRole(userId, !currentStatus);
      setSuccessMsg("User role updated.");
      setTimeout(() => setSuccessMsg(null), 3000);
      await reloadData();
      onRefreshTelemetry();
    } catch {
      setErrorMsg("Failed to update user role.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (userId === activeUserUid) {
      setErrorMsg("You cannot delete the currently signed-in account.");
      return;
    }
    if (!window.confirm("Permanently remove this user record?")) {
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      await adminDeleteUser(userId);
      setSuccessMsg("User record removed.");
      setTimeout(() => setSuccessMsg(null), 3000);
      await reloadData();
    } catch {
      setErrorMsg("Failed to delete user record.");
    } finally {
      setLoading(false);
    }
  };

  const handleInstantResolve = async (issueId: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await adminUpdateIssue(issueId, "Resolved", "Marked resolved by administrator.");
      setSuccessMsg("Ticket marked as Resolved.");
      setTimeout(() => setSuccessMsg(null), 3000);
      await reloadData();
    } catch {
      setErrorMsg("Failed to update ticket.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteIssue = async (issueId: string) => {
    if (!window.confirm("Delete this support ticket permanently?")) {
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      await adminDeleteIssue(issueId);
      setSuccessMsg("Ticket deleted.");
      setTimeout(() => setSuccessMsg(null), 3000);
      await reloadData();
    } catch {
      setErrorMsg("Failed to delete ticket.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDesc.trim()) {
      setErrorMsg("Please enter both a subject and a detailed description.");
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      await addIssueEntry({
        name: reporterName.trim() || currentUserProfile.name || "User",
        email: reporterEmail.trim() || activeUserEmail || "user@metabolic.tech",
        category: newCategory,
        severity: newSeverity,
        title: newTitle.trim(),
        description: newDesc.trim(),
      });

      setSuccessMsg("Support ticket submitted.");
      setNewTitle("");
      setNewDesc("");
      setTimeout(() => setSuccessMsg(null), 4000);
      await reloadData();
      setActiveSubTab("issues");
    } catch {
      setErrorMsg("Failed to submit ticket.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateIssueState = async (issueId: string) => {
    setLoading(true);
    try {
      await adminUpdateIssue(issueId, updatingStatus, adminNotes);
      setSuccessMsg(`Ticket status updated to ${updatingStatus}.`);
      setRespondingToId(null);
      setAdminNotes("");
      setTimeout(() => setSuccessMsg(null), 3000);
      await reloadData();
    } catch {
      setErrorMsg("Failed to update ticket status.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportTelemetry = async () => {
    try {
      const payload = await exportAllUserTelemetry();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `metabolic-tech-export-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setSuccessMsg("Exported your complete telemetry JSON.");
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch {
      setErrorMsg("Failed to export telemetry.");
    }
  };

  const openIssues = issues.filter((x) => x.status !== "Resolved");
  const resolvedIssues = issues.filter((x) => x.status === "Resolved");
  const criticalIssuesCount = issues.filter((x) => x.severity === "Critical").length;

  const filteredIssues = issues.filter((item) => {
    const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
    const matchesStatus = statusFilter === "All" || item.status === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      searchQuery === "" ||
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q);
    return matchesCategory && matchesStatus && matchesSearch;
  });

  const storageMode = getStorageMode();

  return (
    <div
      className="bg-slate-900 border border-slate-850 rounded-2xl p-6 relative overflow-hidden backdrop-blur-md"
      id="admin_control_terminal"
    >
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-600 to-emerald-500" />

      {/* Title & Sub-navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2 uppercase tracking-tight">
            <Shield className="h-5 w-5 text-indigo-400" />
            {isAdminUser ? "Admin Console & Support Tickets" : "Support Center & Data Export"}
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {isAdminUser
              ? "Manage registered accounts, triage user feedback, and inspect service health."
              : "Report bugs, share calculation feedback, or export your health data."}
          </p>
        </div>

        <div className="flex flex-wrap gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 self-start">
          <button
            type="button"
            onClick={() => {
              setActiveSubTab("issues");
              reloadData();
            }}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition uppercase duration-150 cursor-pointer ${
              activeSubTab === "issues"
                ? "bg-slate-900 border border-slate-800 text-indigo-400"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {isAdminUser ? `Tickets (${filteredIssues.length})` : `My Tickets (${filteredIssues.length})`}
          </button>

          {isAdminUser && (
            <button
              type="button"
              onClick={() => {
                setActiveSubTab("users");
                reloadData();
              }}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition uppercase duration-150 cursor-pointer ${
                activeSubTab === "users"
                  ? "bg-slate-900 border border-slate-800 text-indigo-400"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Users ({users.length})
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveSubTab("add_issue")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition uppercase duration-150 flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === "add_issue"
                ? "bg-indigo-600 text-white font-extrabold"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <PlusCircle className="h-3.5 w-3.5" /> Submit Issue
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("diagnostics")}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition uppercase duration-150 flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === "diagnostics"
                ? "bg-emerald-600 text-slate-950 font-extrabold"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Database className="h-3.5 w-3.5" /> Data Export
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3.5 rounded-xl text-xs leading-relaxed mb-6">
          <span className="font-extrabold text-[10px] bg-red-500/20 px-1.5 py-0.5 rounded mr-2 uppercase">
            Error
          </span>
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-3.5 rounded-xl text-xs leading-relaxed mb-6 font-semibold flex items-center gap-2">
          <CheckCircle className="h-4 w-4 text-emerald-400 shrink-0" />
          {successMsg}
        </div>
      )}

      {/* Admin Metrics */}
      {isAdminUser && activeSubTab !== "add_issue" && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-850">
            <div className="text-[10px] tracking-wider text-slate-500 font-mono uppercase flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-blue-500" /> Registered Users
            </div>
            <div className="text-2xl font-black text-slate-100 mt-1 font-mono">{users.length}</div>
            <div className="text-[9px] text-slate-500 mt-1.5 font-mono">
              Active accounts
            </div>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-850">
            <div className="text-[10px] tracking-wider text-slate-500 font-mono uppercase flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-yellow-500" /> Open Tickets
            </div>
            <div className="text-2xl font-black text-slate-100 mt-1 font-mono">{openIssues.length}</div>
            <div className="text-[9px] text-yellow-500 mt-1.5 font-mono flex items-center gap-1">
              <Clock className="h-3 w-3" /> Pending review
            </div>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-850">
            <div className="text-[10px] tracking-wider text-slate-500 font-mono uppercase flex items-center gap-1.5">
              <CheckCircle className="h-3.5 w-3.5 text-emerald-500" /> Resolved
            </div>
            <div className="text-2xl font-black text-slate-100 mt-1 font-mono">
              {resolvedIssues.length}
            </div>
            <div className="text-[9px] text-emerald-400 mt-1.5 font-mono">
              {issues.length ? Math.round((resolvedIssues.length / issues.length) * 100) : 100}% resolution rate
            </div>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-850">
            <div className="text-[10px] tracking-wider text-slate-500 font-mono uppercase flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-red-500" /> Critical Issues
            </div>
            <div
              className={`text-2xl font-black mt-1 font-mono ${
                criticalIssuesCount > 0 ? "text-red-400" : "text-slate-100"
              }`}
            >
              {criticalIssuesCount}
            </div>
            <div className="text-[9px] text-slate-500 mt-1.5 font-mono">High-priority triage</div>
          </div>
        </div>
      )}

      {/* Submit Issue Form */}
      {activeSubTab === "add_issue" && (
        <form
          onSubmit={handleSubmitIssue}
          className="space-y-4 max-w-2xl bg-slate-950 p-5 rounded-xl border border-slate-850"
        >
          <div className="border-b border-slate-900 pb-3">
            <h4 className="text-sm font-bold text-slate-200 uppercase flex items-center gap-1.5">
              <MessageSquare className="h-4 w-4 text-indigo-400" /> Submit Support Ticket
            </h4>
            <p className="text-[10px] text-slate-500 mt-1">
              Report UI issues, calculation discrepancies, or feature requests.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[9px] text-slate-500 uppercase tracking-wider font-mono mb-1.5">
                Your Name
              </label>
              <input
                type="text"
                placeholder="Your name"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[9px] text-slate-500 uppercase tracking-wider font-mono mb-1.5">
                Contact Email
              </label>
              <input
                type="email"
                placeholder="name@example.com"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                value={reporterEmail}
                onChange={(e) => setReporterEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[9px] text-slate-500 uppercase tracking-wider font-mono mb-1.5">
                Category
              </label>
              <select
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-300 focus:outline-none focus:border-indigo-500 cursor-pointer"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as ComplaintIssue["category"])}
              >
                <option value="Device Connection">Device &amp; Browser Compatibility</option>
                <option value="Web Interface Bug">Web Interface Bug</option>
                <option value="Calculations & Analytics">Calculations &amp; Analytics</option>
                <option value="General Feedback">General Feedback</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-[9px] text-slate-500 uppercase tracking-wider font-mono mb-1.5">
                Severity
              </label>
              <div className="grid grid-cols-4 gap-1 select-none">
                {(["Low", "Medium", "High", "Critical"] as const).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setNewSeverity(sev)}
                    className={`py-2 text-[10px] font-bold rounded-lg border uppercase transition cursor-pointer text-center ${
                      newSeverity === sev
                        ? "bg-indigo-600 border-indigo-500 text-white font-extrabold"
                        : "bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    {sev}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[9px] text-slate-500 uppercase tracking-wider font-mono mb-1.5">
              Subject
            </label>
            <input
              type="text"
              required
              placeholder="Brief summary of the issue"
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 placeholder-slate-600"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-[9px] text-slate-500 uppercase tracking-wider font-mono mb-1.5">
              Description
            </label>
            <textarea
              required
              rows={4}
              placeholder="Describe what happened and how to reproduce it..."
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 placeholder-slate-600"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold py-2.5 rounded-lg text-xs uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Submit Ticket
          </button>
        </form>
      )}

      {/* Tickets List */}
      {activeSubTab === "issues" && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-slate-950 p-3 rounded-xl border border-slate-850">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search tickets..."
                className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3.5 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <div className="flex items-center gap-1">
                <span className="text-[9px] uppercase font-mono text-slate-500">Category</span>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="bg-slate-900 border border-slate-800 text-xs text-slate-300 rounded px-2 py-1 focus:outline-none focus:border-indigo-500"
                >
                  <option value="All">All Categories</option>
                  <option value="Device Connection">Device Connection</option>
                  <option value="Web Interface Bug">UI Bug</option>
                  <option value="Calculations & Analytics">Calculations &amp; Analytics</option>
                  <option value="General Feedback">Feedback</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="flex items-center gap-1">
                <span className="text-[9px] uppercase font-mono text-slate-500">Status</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-slate-900 border border-slate-800 text-xs text-slate-300 rounded px-2 py-1 focus:outline-none focus:border-indigo-500"
                >
                  <option value="All">All Statuses</option>
                  <option value="New">New</option>
                  <option value="Investigating">Investigating</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {filteredIssues.length === 0 ? (
              <div className="text-center py-10 bg-slate-950 rounded-xl border border-slate-850">
                <HelpCircle className="h-8 w-8 mx-auto text-slate-700" />
                <p className="text-xs text-slate-400 mt-2 uppercase font-black tracking-wider">
                  No support tickets found
                </p>
                <p className="text-[10px] text-slate-600 mt-1">
                  Click &ldquo;Submit Issue&rdquo; to log a bug report or feedback item.
                </p>
              </div>
            ) : (
              filteredIssues.map((issue) => (
                <div
                  key={issue.id}
                  className={`p-4 rounded-xl border transition ${
                    issue.status === "Resolved"
                      ? "bg-slate-950/40 border-slate-900 opacity-80"
                      : "bg-slate-950 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[8px] font-sans font-black uppercase px-2 py-0.5 rounded ${
                            issue.severity === "Critical"
                              ? "bg-red-500/20 text-red-400 border border-red-500/30 font-bold"
                              : issue.severity === "High"
                                ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                                : issue.severity === "Medium"
                                  ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                                  : "bg-slate-850 text-slate-400 border border-slate-800"
                          }`}
                        >
                          {issue.severity}
                        </span>
                        <span className="text-[9px] font-mono text-slate-400 font-bold">
                          {issue.category}
                        </span>
                        <span
                          className={`text-[9px] font-mono font-black uppercase px-1.5 py-0.5 rounded ${
                            issue.status === "Resolved"
                              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20"
                              : issue.status === "Investigating"
                                ? "bg-blue-500/15 text-blue-400 border border-blue-500/20"
                                : "bg-yellow-500/10 text-yellow-500 border border-yellow-500/20"
                          }`}
                        >
                          {issue.status}
                        </span>
                      </div>

                      <h4 className="text-sm font-extrabold text-slate-100 mt-2 font-sans tracking-tight">
                        {issue.title}
                      </h4>
                    </div>

                    <div className="text-right text-[10px] text-slate-500 font-mono">
                      <span>Submitted: {new Date(issue.created_at).toLocaleString()}</span>
                      <div className="mt-1 flex items-center justify-end gap-1.5">
                        <span className="text-slate-400 font-bold">{issue.name}</span>
                        <span className="text-slate-600">({issue.email})</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 mt-2.5 leading-relaxed bg-slate-900/60 p-2.5 rounded-lg border border-slate-900 max-w-4xl whitespace-pre-wrap font-mono">
                    {issue.description}
                  </p>

                  {issue.admin_notes && (
                    <div className="mt-3 bg-indigo-950/20 border border-indigo-500/20 p-3 rounded-lg text-xs leading-relaxed max-w-4xl">
                      <div className="font-mono text-[9px] font-black uppercase text-indigo-400 flex items-center gap-1.5 mb-1.5">
                        <Cpu className="h-3.5 w-3.5 text-indigo-400" />
                        Resolution Note:
                      </div>
                      <p className="text-slate-300 font-sans italic">{issue.admin_notes}</p>
                    </div>
                  )}

                  {isAdminUser && (
                    <div className="mt-4 pt-3.5 border-t border-slate-900 flex justify-between items-center flex-wrap gap-2">
                      <span className="text-[10px] text-slate-500 font-mono">ID: {issue.id}</span>

                      {respondingToId === issue.id ? (
                        <div className="w-full mt-2 space-y-2 max-w-2xl bg-slate-900 p-3 rounded-lg border border-slate-800">
                          <label className="block text-[9px] font-mono uppercase tracking-wider text-slate-400">
                            Update Ticket
                          </label>
                          <div className="flex flex-wrap gap-2">
                            <select
                              value={updatingStatus}
                              onChange={(e) =>
                                setUpdatingStatus(e.target.value as ComplaintIssue["status"])
                              }
                              className="bg-slate-950 border border-slate-800 text-xs text-slate-200 px-2 py-1.5 rounded focus:outline-none"
                            >
                              <option value="New">New</option>
                              <option value="Investigating">Investigating</option>
                              <option value="Resolved">Resolved</option>
                            </select>
                            <input
                              type="text"
                              placeholder="Resolution notes..."
                              className="flex-1 bg-slate-950 border border-slate-800 px-3 py-1 text-xs text-slate-200 focus:outline-none rounded focus:border-indigo-500"
                              value={adminNotes}
                              onChange={(e) => setAdminNotes(e.target.value)}
                            />
                            <button
                              type="button"
                              onClick={() => handleUpdateIssueState(issue.id)}
                              className="bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold px-3 py-1 text-xs rounded transition uppercase cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setRespondingToId(null)}
                              className="text-slate-400 hover:text-slate-200 text-xs px-2 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setRespondingToId(issue.id);
                              setAdminNotes(issue.admin_notes || "");
                              setUpdatingStatus(issue.status);
                            }}
                            className="bg-slate-900 border border-slate-800 text-indigo-400 hover:text-white hover:bg-indigo-600 px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition cursor-pointer flex items-center gap-1"
                          >
                            <Sliders className="h-3.5 w-3.5" /> Respond
                          </button>

                          {issue.status !== "Resolved" && (
                            <button
                              type="button"
                              onClick={() => handleInstantResolve(issue.id)}
                              className="bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-600 hover:text-slate-950 px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition cursor-pointer flex items-center gap-1"
                            >
                              <CheckCircle className="h-3.5 w-3.5" /> Resolve
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDeleteIssue(issue.id)}
                            className="bg-red-950/40 border border-red-500/30 text-red-400 hover:bg-red-600 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Registered Users (Admins only) */}
      {isAdminUser && activeSubTab === "users" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-850">
            <span className="text-xs text-slate-400 font-mono uppercase">Registered Accounts</span>
            <span className="text-[10px] text-slate-500 font-mono">
              Total: <b className="text-slate-300">{users.length}</b>
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-850 max-w-full">
            <table className="w-full text-left text-xs bg-slate-950 font-sans border-collapse">
              <thead>
                <tr className="bg-slate-900/80 text-slate-400 uppercase font-mono border-b border-slate-850 text-[9px] tracking-wider">
                  <th className="p-3.5">User / Email</th>
                  <th className="p-3.5">Onboarding</th>
                  <th className="p-3.5">Metrics</th>
                  <th className="p-3.5">Role</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900 leading-normal">
                {users.map((client) => {
                  const isSelf = client.uid === activeUserUid;
                  return (
                    <tr key={client.uid} className="hover:bg-slate-900/30 transition">
                      <td className="p-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="h-8 w-8 rounded-full bg-slate-850 border border-slate-700 flex items-center justify-center font-bold text-indigo-400 text-xs font-mono">
                            {client.displayName
                              ? client.displayName.substring(0, 2).toUpperCase()
                              : "US"}
                          </div>
                          <div>
                            <div className="font-bold text-slate-200">
                              {client.displayName} {isSelf && "(You)"}
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono">{client.email}</div>
                          </div>
                        </div>
                      </td>

                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                            client.onboarded
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : "bg-zinc-800 text-slate-400 border border-slate-800"
                          }`}
                        >
                          {client.onboarded ? "Configured" : "Pending"}
                        </span>
                      </td>

                      <td className="p-3.5">
                        {client.metabolic_profile ? (
                          <div className="font-mono text-[10px] text-slate-300">
                            {client.metabolic_profile.biological_sex},{" "}
                            {client.metabolic_profile.height_cm}cm,{" "}
                            {client.metabolic_profile.weight_kg}kg
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-600 font-mono italic">
                            Not configured
                          </span>
                        )}
                      </td>

                      <td className="p-3.5">
                        <div className="flex items-center gap-1 text-[10px] font-mono">
                          {client.isAdmin ? (
                            <span className="bg-purple-950/40 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded flex items-center gap-1 font-black">
                              <Shield className="h-3 w-3 text-purple-400" /> ADMIN
                            </span>
                          ) : (
                            <span className="text-slate-500 uppercase">Standard User</span>
                          )}
                        </div>
                      </td>

                      <td className="p-3.5 text-right font-sans">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleToggleAdminStatus(client.uid, client.isAdmin)}
                            className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                              client.isAdmin
                                ? "bg-slate-900 border border-purple-500/20 text-purple-400 hover:bg-purple-950/20"
                                : "bg-indigo-950/40 border border-indigo-500/30 text-indigo-400 hover:bg-indigo-600 hover:text-white"
                            }`}
                          >
                            {client.isAdmin ? "Remove Admin" : "Make Admin"}
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleDeleteUser(client.uid)}
                            className="px-2.5 py-1 rounded text-[10px] font-bold uppercase bg-red-950/40 border border-red-500/30 text-red-400 hover:bg-red-600 hover:text-white transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Data Export */}
      {activeSubTab === "diagnostics" && (
        <div className="space-y-6">
          <div className="bg-slate-950 p-5 rounded-xl border border-slate-850 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-900 pb-4 gap-4">
              <div>
                <h4 className="text-sm font-bold text-slate-200 uppercase flex items-center gap-1.5">
                  <Database className="h-4 w-4 text-emerald-400" /> Data Export
                </h4>
                <p className="text-[11px] text-slate-400 mt-1">
                  Download a JSON copy of your profile, meal logs, hydration records, and weight history.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportTelemetry}
                className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 px-4 py-2 rounded-lg text-xs font-black uppercase transition cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-emerald-950/20 active:scale-95"
              >
                <Download className="h-3.5 w-3.5" /> Export My Data (JSON)
              </button>
            </div>

            {isAdminUser && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-850">
                  <span className="block text-[10px] text-slate-500 uppercase font-mono mb-1">
                    Database
                  </span>
                  <span className="font-bold text-slate-100">
                    {storageMode === "supabase" ? "Cloud Sync" : "Offline"}
                  </span>
                </div>

                <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-850">
                  <span className="block text-[10px] text-slate-500 uppercase font-mono mb-1">
                    Service Status
                  </span>
                  <span
                    className={`font-bold ${
                      serverHealth?.ok ? "text-emerald-400" : "text-amber-400"
                    }`}
                  >
                    {serverHealth?.ok ? "Online" : "Checking"}
                  </span>
                </div>

                <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-850">
                  <span className="block text-[10px] text-slate-500 uppercase font-mono mb-1">
                    Meal Analysis
                  </span>
                  <span className="font-bold text-slate-200">
                    {serverHealth?.geminiConfigured ? "AI Active" : "Standard"}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

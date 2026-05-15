"use client";

import React, { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase";
import {
  LogOut, Calendar, Clock, Trash2, LayoutDashboard, CheckCircle,
  AlertCircle, Users, ShieldCheck, Eye, EyeOff, Search, ChevronDown,
  ChevronUp, Mail, MapPin, X, Edit2, Check, IndianRupee, TrendingUp,
  TrendingDown, FileText, Filter, Plus, Wallet, BarChart3, ChevronRight,
  Download, AlertTriangle
} from "lucide-react";
import * as XLSX from "xlsx";

// ── Types ─────────────────────────────────────────────────────────────────────
type Tab = "dashboard" | "daysheet" | "security";
type DayEntry = {
  id: string;
  date: string;
  type: "income" | "expense";
  category: string;
  description: string;
  amount: number;
  created_at: string;
  buying_rate?: number;
  selling_rate?: number;
};

// ── Constants ─────────────────────────────────────────────────────────────────
const TIME_SLOTS = ["ALL", "10:00 AM", "11:00 AM", "12:00 PM", "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM"];
const INCOME_CATS = ["Service Charge", "Repair Fee", "Parts Sale", "Consultation", "Other Income"];
const EXPENSE_CATS = ["Parts Purchase", "Tools", "Transport", "Rent", "Salaries", "Utilities", "Marketing", "Other Expense"];

const STATUS_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  "Pending": { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-400" },
  "Confirmed": { bg: "bg-blue-50", text: "text-blue-700", dot: "bg-blue-400" },
  "Engineer Assigned": { bg: "bg-violet-50", text: "text-violet-700", dot: "bg-violet-400" },
  "On The Way": { bg: "bg-orange-50", text: "text-orange-700", dot: "bg-orange-400" },
  "Completed": { bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-400" },
  "Cancelled": { bg: "bg-red-50", text: "text-red-600", dot: "bg-red-400" },
};

// ── Helpers ───────────────────────────────────────────────────────────────────
const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
const today = () => new Date().toISOString().split("T")[0];
const nDaysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().split("T")[0]; };

// ══════════════════════════════════════════════════════════════════════════════
export default function AdminPage() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loadingAuth, setLoadingAuth] = useState(true);

  // Recovery
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryStep, setRecoveryStep] = useState(1);
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveryOTP, setRecoveryOTP] = useState("");
  const [recoveryNewPassword, setRecoveryNewPassword] = useState("");
  const [recoveryError, setRecoveryError] = useState("");
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [recoverySuccess, setRecoverySuccess] = useState(false);

  // App state
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [bookings, setBookings] = useState<any[]>([]);
  const [timeBlocks, setTimeBlocks] = useState<any[]>([]);
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterDate, setFilterDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedBookingId, setExpandedBookingId] = useState<string | null>(null);
  const [blockDate, setBlockDate] = useState("");
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [blockReason, setBlockReason] = useState("");
  const [editingBookingId, setEditingBookingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editSlot, setEditSlot] = useState("");
  const [editingBlockDate, setEditingBlockDate] = useState<string | null>(null);
  const [adminsList, setAdminsList] = useState<any[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [newAdminLoading, setNewAdminLoading] = useState(false);
  const [newAdminSuccess, setNewAdminSuccess] = useState("");
  const [newAdminError, setNewAdminError] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Daysheet state
  const [dayEntries, setDayEntries] = useState<DayEntry[]>([]);
  const [dsFilterRange, setDsFilterRange] = useState<"all" | "today" | "15" | "30">("30");
  const [dsFilterDate, setDsFilterDate] = useState("");
  const [dsSearch, setDsSearch] = useState("");
  const [dsFilterType, setDsFilterType] = useState<"all" | "income" | "expense">("all");
  const [showAddEntry, setShowAddEntry] = useState(false);
  const [newEntry, setNewEntry] = useState<Partial<DayEntry> & { buying_rate?: number; selling_rate?: number }>({ type: "income", date: today(), category: "Service Charge", amount: 0, description: "" });
  const [editEntryId, setEditEntryId] = useState<string | null>(null);
  const [batchCleanup, setBatchCleanup] = useState<{ start: string; end: string; isDue: boolean; count: number } | null>(null);
  const [isProcessingCleanup, setIsProcessingCleanup] = useState(false);

  // ── Supabase Auth ────────────────────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoadingAuth(false);
      if (session) { fetchData(); fetchDaysheet(); }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      if (s) { fetchData(); fetchDaysheet(); }
    });
    return () => subscription.unsubscribe();
  }, []);

  const fetchData = async () => {
    const td = today();
    const { data: bData } = await supabase.from("bookings").select("*").order("created_at", { ascending: false });
    const { data: tData } = await supabase.from("time_blocks").select("*").gte("blocked_date", td).order("blocked_date", { ascending: true });
    setBookings(bData || []);
    setTimeBlocks(tData || []);
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user?.email === "admin@pcfix.com") fetchAdmins(session.access_token);
  };

  const fetchDaysheet = async () => {
    const { data, error } = await supabase.from("daysheet").select("*").order("date", { ascending: false }).order("created_at", { ascending: false });
    if (error) {
      console.error("Fetch error:", error);
      return;
    }
    setDayEntries(data || []);
    if (data && data.length > 0) {
      // Find oldest date
      const sorted = [...data].sort((a, b) => a.date.localeCompare(b.date));
      const oldest = sorted[0].date;
      const oldestDate = new Date(oldest);
      
      // Start is 1st of that month
      const start = new Date(oldestDate.getFullYear(), oldestDate.getMonth(), 1);
      // End is last day of the 6th month
      const end = new Date(oldestDate.getFullYear(), oldestDate.getMonth() + 6, 0);
      
      const startStr = start.toISOString().split("T")[0];
      const endStr = end.toISOString().split("T")[0];
      const isDue = new Date() > end;
      
      const batchItems = data.filter(e => e.date >= startStr && e.date <= endStr);
      
      if (isDue && batchItems.length > 0) {
        setBatchCleanup({ start: startStr, end: endStr, isDue, count: batchItems.length });
      } else {
        setBatchCleanup(null);
      }
    } else {
      setBatchCleanup(null);
    }
  };

  const handleBatchCleanup = async () => {
    if (!batchCleanup) return;
    
    const confirmMsg = `WARNING: This will download ${batchCleanup.count} entries from ${batchCleanup.start} to ${batchCleanup.end} and then PERMANENTLY DELETE them from the system.\n\nProceed?`;
    
    if (!confirm(confirmMsg)) return;
    
    setIsProcessingCleanup(true);
    try {
      // 1. Fetch exact data for export
      const { data, error: fetchErr } = await supabase
        .from("daysheet")
        .select("*")
        .gte("date", batchCleanup.start)
        .lte("date", batchCleanup.end)
        .order("date", { ascending: true });
        
      if (fetchErr || !data) throw fetchErr;

      // 2. Generate Excel
      const worksheet = XLSX.utils.json_to_sheet(data.map(e => ({
        Date: e.date,
        Type: e.type.toUpperCase(),
        Category: e.category,
        Description: e.description,
        "Buy Rate": e.buying_rate || 0,
        "Sell Rate": e.selling_rate || 0,
        Amount: e.amount,
        "Created At": new Date(e.created_at).toLocaleString()
      })));
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Daysheet");
      XLSX.writeFile(workbook, `Daysheet_Batch_${batchCleanup.start}_to_${batchCleanup.end}.xlsx`);

      // 3. Delete from DB
      const { error: delErr } = await supabase
        .from("daysheet")
        .delete()
        .gte("date", batchCleanup.start)
        .lte("date", batchCleanup.end);
        
      if (delErr) throw delErr;

      alert("Batch successfully downloaded and deleted.");
      fetchDaysheet();
    } catch (err: any) {
      console.error(err);
      alert("Error during batch process: " + err.message);
    } finally {
      setIsProcessingCleanup(false);
    }
  };

  const fetchAdmins = async (token: string) => {
    setLoadingAdmins(true);
    try {
      const res = await fetch("/api/admin/users", { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.users) setAdminsList(data.users);
    } catch (e) { console.error(e); }
    finally { setLoadingAdmins(false); }
  };

  // ── Login / Recovery ─────────────────────────────────────────────────────────
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingAuth(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) alert(error.message);
    setLoadingAuth(false);
  };

  const handleSendRecoveryOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryLoading(true); setRecoveryError("");
    const { error } = await supabase.auth.resetPasswordForEmail(recoveryEmail, {
      redirectTo: `${window.location.origin}/admin`,
    });
    if (error) setRecoveryError(error.message); else setRecoveryStep(2);
    setRecoveryLoading(false);
  };

  const handleVerifyAndReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryLoading(true); setRecoveryError("");
    const { error: vErr } = await supabase.auth.verifyOtp({ email: recoveryEmail, token: recoveryOTP, type: "recovery" });
    if (vErr) { setRecoveryError(vErr.message); setRecoveryLoading(false); return; }
    const { error: uErr } = await supabase.auth.updateUser({ password: recoveryNewPassword });
    if (uErr) setRecoveryError(uErr.message);
    else { setRecoverySuccess(true); setTimeout(() => { setIsRecovering(false); setRecoveryStep(1); setRecoverySuccess(false); }, 3000); }
    setRecoveryLoading(false);
  };

  // ── Booking Actions ──────────────────────────────────────────────────────────
  const updateStatus = async (id: string, status: string) => {
    await supabase.from("bookings").update({ status }).eq("id", id);
    const booking = bookings.find(b => b.id === id);
    if (booking) fetch("/api/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "STATUS_UPDATE", booking, status }) }).catch(console.error);
    fetchData();
  };

  const updateBookingDate = async (id: string) => {
    if (!editDate) return;
    await supabase.from("bookings").update({ preferred_date: editDate, preferred_time_slot: editSlot || bookings.find(b => b.id === id)?.preferred_time_slot }).eq("id", id);
    setEditingBookingId(null); fetchData();
  };

  const deleteBooking = async (id: string) => {
    if (confirm("Delete this booking?")) { await supabase.from("bookings").delete().eq("id", id); fetchData(); }
  };

  const handleWhatsApp = (b: any) => {
    const phone = b.phone_number.replace(/\D/g, "");
    const reviewUrl = `${window.location.origin}/review/${b.feedback_token}`;
    let msg = `Hi ${b.full_name}, this is PCFIX IT Solutions regarding your booking for ${b.service_needed}. `;
    if (b.status === "Completed") msg += `Your service is successfully completed! Please rate us: ${reviewUrl}`;
    else if (b.status === "Confirmed") msg += `Your booking is confirmed for ${b.preferred_date} at ${b.preferred_time_slot}.`;
    else if (b.status === "On The Way") msg += "Our technician is on the way to your location.";
    else if (b.status === "Cancelled") msg += "Your booking has been cancelled.";
    else msg += "We have received your request and will contact you shortly.";
    window.open(`https://wa.me/91${phone}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  // ── Block Actions ────────────────────────────────────────────────────────────
  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSlots.length === 0) { alert("Select at least one slot."); return; }
    if (editingBlockDate) await supabase.from("time_blocks").delete().eq("blocked_date", editingBlockDate);
    const blocks = selectedSlots.map(slot => ({ blocked_date: blockDate, blocked_time_slot: slot, reason: blockReason || "Admin Blocked" }));
    const { error } = await supabase.from("time_blocks").insert(blocks);
    if (error) alert(error.message);
    else { setEditingBlockDate(null); setBlockDate(""); setSelectedSlots([]); setBlockReason(""); fetchData(); }
  };

  const deleteBlock = async (date: string) => {
    if (confirm("Remove all restrictions for this date?")) { await supabase.from("time_blocks").delete().eq("blocked_date", date); fetchData(); }
  };

  // ── Admin Actions ────────────────────────────────────────────────────────────
  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault(); setNewAdminLoading(true); setNewAdminError(""); setNewAdminSuccess("");
    try {
      const { createClient } = await import("@supabase/supabase-js");
      const tmp = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL || "", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "", { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
      const { data, error } = await tmp.auth.signUp({ email: newAdminEmail, password: newAdminPassword });
      if (error) throw error;
      setNewAdminSuccess(`✓ Admin created: ${data.user?.email}`);
      setNewAdminEmail(""); setNewAdminPassword("");
      const { data: { session } } = await supabase.auth.getSession();
      if (session) fetchAdmins(session.access_token);
    } catch (err: any) { setNewAdminError(err.message || "Failed"); }
    finally { setNewAdminLoading(false); }
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newAdminPassword.length < 6) return alert("Min 6 characters");
    const { error } = await supabase.auth.updateUser({ password: newAdminPassword });
    if (error) alert(error.message); else { alert("Password updated!"); setNewAdminPassword(""); }
  };

  const handleDeleteAdmin = async (id: string) => {
    if (!confirm("Delete this admin?")) return;
    const { data: { session } } = await supabase.auth.getSession();
    await fetch("/api/admin/users", { method: "DELETE", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` }, body: JSON.stringify({ id }) });
    if (session) fetchAdmins(session.access_token);
  };

  const handleDeactivateAdmin = async (id: string, isDeactivated: boolean) => {
    if (!confirm(`${isDeactivated ? "Activate" : "Deactivate"} this admin?`)) return;
    const { data: { session } } = await supabase.auth.getSession();
    await fetch("/api/admin/users", { method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` }, body: JSON.stringify({ id, deactivate: !isDeactivated }) });
    if (session) fetchAdmins(session.access_token);
  };

  // ── Daysheet Actions ─────────────────────────────────────────────────────────
  const saveDayEntry = async () => {
    if (newEntry.amount === undefined || newEntry.amount === null || !newEntry.date || !newEntry.category) {
      alert("Please fill all required fields.");
      return;
    }
    const payload: any = { 
      date: newEntry.date, 
      type: newEntry.type, 
      category: newEntry.category, 
      description: newEntry.description || "", 
      amount: Number(newEntry.amount) 
    };
    if (newEntry.buying_rate !== undefined) payload.buying_rate = Number(newEntry.buying_rate);
    if (newEntry.selling_rate !== undefined) payload.selling_rate = Number(newEntry.selling_rate);
    try {
      if (editEntryId) {
        const { error } = await supabase.from("daysheet").update(payload).eq("id", editEntryId);
        if (error) throw error;
        setEditEntryId(null);
      } else {
        const { error } = await supabase.from("daysheet").insert(payload);
        if (error) throw error;
      }
      setNewEntry({ type: "income", date: today(), category: "Service Charge", amount: 0, description: "" });
      setShowAddEntry(false);
      fetchDaysheet();
    } catch (e: any) {
      console.error("Save error:", e);
    }
  };

  const deleteDayEntry = async (id: string) => {
    if (confirm("Delete this entry?")) { await supabase.from("daysheet").delete().eq("id", id); fetchDaysheet(); }
  };

  const startEditEntry = (e: DayEntry) => {
    setEditEntryId(e.id);
    setNewEntry({ type: e.type, date: e.date, category: e.category, description: e.description, amount: e.amount, buying_rate: e.buying_rate, selling_rate: e.selling_rate });
    setShowAddEntry(true);
  };

  // ── Computed / Filtered ───────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const total = bookings.length;
    const pending = bookings.filter(b => b.status === "Pending").length;
    const completed = bookings.filter(b => b.status === "Completed").length;
    const todayCount = bookings.filter(b => new Date(b.created_at).toDateString() === new Date().toDateString()).length;
    return { total, pending, completed, todayCount };
  }, [bookings]);

  const filteredBookings = useMemo(() => bookings.filter(b => {
    const matchStatus = filterStatus === "All" || b.status === filterStatus;
    const matchDate = filterDate === "" || b.preferred_date === filterDate;
    const sl = searchQuery.toLowerCase();
    const matchSearch = !searchQuery || (b.full_name?.toLowerCase().includes(sl)) || (b.phone_number?.includes(searchQuery));
    return matchStatus && matchDate && matchSearch;
  }), [bookings, filterStatus, filterDate, searchQuery]);

  const filteredEntries = useMemo(() => {
    let entries = [...dayEntries];
    const rangeStart = dsFilterRange === "today" ? today() : dsFilterRange === "15" ? nDaysAgo(15) : dsFilterRange === "30" ? nDaysAgo(30) : null;
    if (rangeStart) entries = entries.filter(e => e.date >= rangeStart);
    if (dsFilterDate) entries = entries.filter(e => e.date === dsFilterDate);
    if (dsFilterType !== "all") entries = entries.filter(e => e.type === dsFilterType);
    if (dsSearch) entries = entries.filter(e => e.description.toLowerCase().includes(dsSearch.toLowerCase()) || e.category.toLowerCase().includes(dsSearch.toLowerCase()));
    return entries;
  }, [dayEntries, dsFilterRange, dsFilterDate, dsFilterType, dsSearch]);

  const dsStats = useMemo(() => {
    const income = filteredEntries.filter(e => e.type === "income").reduce((s, e) => s + e.amount, 0);
    const expense = filteredEntries.filter(e => e.type === "expense").reduce((s, e) => s + e.amount, 0);
    return { income, expense, profit: income - expense };
  }, [filteredEntries]);

  const groupedBlocks = useMemo(() => Object.values(
    timeBlocks.reduce((acc: any, block: any) => {
      if (!acc[block.blocked_date]) acc[block.blocked_date] = { date: block.blocked_date, slots: [], reason: block.reason };
      acc[block.blocked_date].slots.push(block.blocked_time_slot);
      return acc;
    }, {})
  ) as any[], [timeBlocks]);

  // ══════════════════════════════════════════════════════════════════════════════
  // Loading
  if (loadingAuth) return (
    <div className="flex items-center justify-center min-h-screen" style={{ background: "#0A0A0A" }}>
      <div className="flex flex-col items-center gap-4">
        <div className="w-8 h-8 rounded-full border-2 border-white/10 border-t-white animate-spin" />
        <p className="text-white/40 text-xs font-mono tracking-widest uppercase">Initializing</p>
      </div>
    </div>
  );

  // ── LOGIN PAGE ────────────────────────────────────────────────────────────────
  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0A0A0A", fontFamily: "'DM Mono', 'JetBrains Mono', monospace" }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Mono:ital,wght@0,300;0,400;0,500;1,300&family=DM+Sans:wght@300;400;500;700&display=swap');`}</style>

        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-5" style={{ background: "radial-gradient(circle, #7c3aed, transparent)" }} />
          <div className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full opacity-5" style={{ background: "radial-gradient(circle, #059669, transparent)" }} />
        </div>

        <div className="w-full max-w-sm px-6 relative z-10">
          <div className="mb-12">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-1 h-8 bg-violet-500 rounded-full" />
              <span className="text-white font-mono text-sm tracking-[0.3em] uppercase opacity-60">PCFIX</span>
            </div>
            <h1 className="text-3xl font-light text-white tracking-tight">Admin Console</h1>
            <p className="text-white/30 text-xs mt-1 font-mono">{isRecovering ? "_ recovery protocol" : "_ authenticated access"}</p>
          </div>

          {!isRecovering ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-white/30 text-[10px] font-mono tracking-widest uppercase block mb-2">Enter Email</label>
                <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter your email"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm font-mono focus:outline-none focus:border-violet-500/50 focus:bg-white/8 transition-all placeholder:text-white/20" />
              </div>
              <div>
                <label className="text-white/30 text-[10px] font-mono tracking-widest uppercase block mb-2">Password</label>
                <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm font-mono focus:outline-none focus:border-violet-500/50 focus:bg-white/8 transition-all placeholder:text-white/20" />
              </div>
              <button type="submit" disabled={loadingAuth}
                className="w-full mt-2 py-3 bg-violet-600 hover:bg-violet-500 text-white text-xs font-mono tracking-[0.2em] uppercase rounded-xl transition-all disabled:opacity-40 active:scale-[0.98]">
                {loadingAuth ? "Authenticating..." : "Login →"}
              </button>
              <button type="button" onClick={() => setIsRecovering(true)}
                className="w-full text-white/30 hover:text-white/60 text-[10px] font-mono tracking-widest uppercase transition-all mt-2">
                Forgot Password
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {recoverySuccess ? (
                <div className="text-center py-8">
                  <div className="text-emerald-400 text-lg mb-2 font-mono">✓ Password Updated</div>
                  <p className="text-white/30 text-xs font-mono">Redirecting...</p>
                </div>
              ) : recoveryStep === 1 ? (
                <form onSubmit={handleSendRecoveryOTP} className="space-y-4">
                  <div>
                    <label className="text-white/30 text-[10px] font-mono tracking-widest uppercase block mb-2">Recovery Email</label>
                    <input type="email" required value={recoveryEmail} onChange={e => setRecoveryEmail(e.target.value)} placeholder="your@email.com"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm font-mono focus:outline-none focus:border-violet-500/50 transition-all placeholder:text-white/20" />
                  </div>
                  {recoveryError && <p className="text-red-400 text-[10px] font-mono">{recoveryError}</p>}
                  <button type="submit" disabled={recoveryLoading}
                    className="w-full py-3 bg-violet-600 hover:bg-violet-500 text-white text-xs font-mono tracking-[0.2em] uppercase rounded-xl transition-all disabled:opacity-40">
                    {recoveryLoading ? "Sending..." : "Send Reset Code"}
                  </button>
                  <button type="button" onClick={() => setIsRecovering(false)}
                    className="w-full text-white/30 hover:text-white/60 text-[10px] font-mono tracking-widest uppercase transition-all">
                    ← Back to Login
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyAndReset} className="space-y-4">
                  <div className="border border-white/10 rounded-xl p-4 bg-white/5">
                    <p className="text-white/40 text-[10px] font-mono">OTP sent to {recoveryEmail}. Enter it below with your new password.</p>
                  </div>
                  <input type="text" required value={recoveryOTP} onChange={e => setRecoveryOTP(e.target.value)} placeholder="000000" maxLength={6}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-center text-xl font-mono tracking-[0.5em] focus:outline-none focus:border-violet-500/50 transition-all placeholder:text-white/20" />
                  <input type="password" required minLength={6} value={recoveryNewPassword} onChange={e => setRecoveryNewPassword(e.target.value)} placeholder="New password"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm font-mono focus:outline-none focus:border-violet-500/50 transition-all placeholder:text-white/20" />
                  {recoveryError && <p className="text-red-400 text-[10px] font-mono">{recoveryError}</p>}
                  <button type="submit" disabled={recoveryLoading}
                    className="w-full py-3 bg-violet-600 hover:bg-violet-500 text-white text-xs font-mono tracking-[0.2em] uppercase rounded-xl transition-all disabled:opacity-40">
                    {recoveryLoading ? "Verifying..." : "Confirm Reset"}
                  </button>
                </form>
              )}
            </div>
          )}
          <p className="text-white/15 text-[10px] font-mono text-center mt-12">© {new Date().getFullYear()} PCFIX IT Solutions</p>
        </div>
      </div>
    );
  }

  // ── MAIN DASHBOARD ────────────────────────────────────────────────────────────
  const isMaster = session?.user?.email === "admin@pcfix.com";

  return (
    <div className="min-h-screen" style={{ background: "#F4F3F0", fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:wght@300;400;500;600;700&display=swap');
        .mono { font-family: 'DM Mono', monospace; }
        input[type=date]::-webkit-calendar-picker-indicator { opacity: 0.4; }
        .tab-pill { transition: all 0.2s; }
      `}</style>

      {/* ── Navigation ── */}
      <aside className="fixed md:left-0 md:top-0 md:h-full md:w-20 bottom-0 left-0 w-full h-16 md:h-full flex flex-row md:flex-col items-center justify-around md:justify-start py-0 md:py-8 gap-2 md:gap-0 z-50 shadow-2xl md:shadow-none" style={{ background: "#1A1A1A" }}>
        <div className="hidden md:flex w-10 h-10 rounded-2xl items-center justify-center mb-6" style={{ background: "#7c3aed" }}>
          <LayoutDashboard size={18} className="text-white" />
        </div>
        <div className="flex-1 md:flex-none flex flex-row md:flex-col items-center justify-around md:justify-start w-full md:gap-3">
          {([
            { id: "dashboard", icon: BarChart3, label: "Stats" },
            { id: "daysheet", icon: IndianRupee, label: "Sheet" },
            ...(isMaster ? [{ id: "security", icon: ShieldCheck, label: "Sec" }] : []),
          ] as { id: Tab; icon: any; label: string }[]).map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id as Tab)}
              className={`flex-1 md:flex-none md:w-12 md:h-12 w-full h-full flex flex-col items-center justify-center gap-1 transition-all ${activeTab === t.id ? "bg-white/10 text-white" : "text-white/30 hover:text-white/60 hover:bg-white/5"}`}
              title={t.label}>
              <t.icon size={18} />
              <span className="text-[8px] tracking-wide uppercase mono opacity-70">{t.label}</span>
            </button>
          ))}
        </div>
        <button onClick={() => supabase.auth.signOut()} className="md:mt-auto md:w-10 md:h-10 w-12 h-12 flex items-center justify-center text-red-400 hover:bg-red-500/10 transition-all md:mb-2" title="Logout">
          <LogOut size={16} />
        </button>
      </aside>

      {/* ── Main Content ── */}
      <main className="md:ml-20 ml-0 min-h-screen pb-20 md:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 border-b flex flex-col md:flex-row md:items-center justify-between px-4 md:px-10 py-4 md:py-5 gap-3 md:gap-0" style={{ background: "#F4F3F0", borderColor: "#E5E3DF" }}>
          <div>
            <h1 className="text-xl font-semibold text-gray-900 tracking-tight">
              {activeTab === "dashboard" ? "Bookings Dashboard" : activeTab === "daysheet" ? "Daysheet & Finance" : "Security Control"}
            </h1>
            <p className="text-xs text-gray-400 mono mt-0.5">
              {activeTab === "dashboard" ? `${stats.total} total bookings` : activeTab === "daysheet" ? "Income & expense tracker" : "Master access control"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 md:px-4 py-1.5 md:py-2 rounded-xl" style={{ background: "#ECEAE6" }}>
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] md:text-xs mono text-gray-500 truncate max-w-[150px] md:max-w-none">{session.user.email}</span>
            </div>
          </div>
        </header>

        <div className="px-4 md:px-10 py-6 md:py-8">

          {/* ════════════════ DASHBOARD TAB ════════════════ */}
          <AnimatePresence mode="wait">
            {activeTab === "dashboard" && (
              <motion.div key="dashboard" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                {/* Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6 md:mb-8">
                  {[
                    { label: "Total", value: stats.total, color: "#7c3aed", bg: "#f5f3ff" },
                    { label: "Pending", value: stats.pending, color: "#d97706", bg: "#fffbeb" },
                    { label: "Completed", value: stats.completed, color: "#059669", bg: "#ecfdf5" },
                    { label: "Today", value: stats.todayCount, color: "#0284c7", bg: "#f0f9ff" },
                  ].map((s, i) => (
                    <div key={i} className="rounded-2xl p-4 md:p-6 border" style={{ background: s.bg, borderColor: "transparent" }}>
                      <p className="text-[10px] md:text-xs mono uppercase tracking-widest mb-1 md:mb-2" style={{ color: s.color, opacity: 0.7 }}>{s.label}</p>
                      <p className="text-2xl md:text-4xl font-light" style={{ color: s.color }}>{s.value}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Bookings Table */}
                  <div className="lg:col-span-2 rounded-2xl border overflow-hidden" style={{ background: "#fff", borderColor: "#E5E3DF" }}>
                    <div className="p-6 border-b" style={{ borderColor: "#F0EEE9" }}>
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="font-semibold text-gray-800">Bookings</h2>
                        <span className="text-xs mono text-gray-400">{filteredBookings.length} records</span>
                      </div>
                      <div className="flex gap-3 flex-wrap">
                        <div className="relative flex-1 min-w-[140px]">
                          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 pointer-events-none" />
                          <input type="text" placeholder="Name or phone…" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                            className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border outline-none transition-all focus:border-violet-300 text-gray-900" style={{ borderColor: "#E5E3DF", background: "#FAFAF8" }} />
                        </div>
                        <div className="relative">
                          <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)}
                            className="px-3 py-2 text-xs rounded-xl border outline-none transition-all focus:border-violet-300 text-gray-900" style={{ borderColor: "#E5E3DF", background: "#FAFAF8" }} />
                          {filterDate && <button onClick={() => setFilterDate("")} className="absolute -right-1.5 -top-1.5 w-4 h-4 bg-gray-400 rounded-full text-white flex items-center justify-center hover:bg-red-500 transition-all"><X size={8} /></button>}
                        </div>
                        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                          className="px-3 py-2 text-xs rounded-xl border outline-none cursor-pointer text-gray-900" style={{ borderColor: "#E5E3DF", background: "#FAFAF8" }}>
                          {["All", "Pending", "Confirmed", "Engineer Assigned", "On The Way", "Completed", "Cancelled"].map(s => <option key={s}>{s}</option>)}
                        </select>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr style={{ background: "#FAFAF8" }}>
                            {["Customer", "Service", "Schedule", "Status", ""].map(h => (
                              <th key={h} className="px-6 py-3 text-[10px] mono uppercase tracking-widest text-gray-400 font-normal">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {filteredBookings.map(b => {
                            const sc = STATUS_COLORS[b.status] || { bg: "bg-gray-50", text: "text-gray-600", dot: "bg-gray-400" };
                            return (
                              <React.Fragment key={b.id}>
                                <tr className="border-t group hover:bg-violet-50/30 transition-colors cursor-pointer" style={{ borderColor: "#F0EEE9" }}>
                                  <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                      <div className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-semibold text-violet-700" style={{ background: "#F0EEFF" }}>
                                        {b.full_name?.charAt(0)}
                                      </div>
                                      <div>
                                        <p className="text-sm font-medium text-gray-800">{b.full_name}</p>
                                        <p className="text-[10px] mono text-gray-400">{b.phone_number}</p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-6 py-4">
                                    <p className="text-xs text-gray-700 font-medium">{b.service_needed}</p>
                                    <span className="text-[9px] mono px-1.5 py-0.5 rounded-md bg-gray-100 text-gray-500 mt-1 inline-block">{b.device_type}</span>
                                  </td>
                                  <td className="px-6 py-4">
                                    {editingBookingId === b.id ? (
                                      <div className="flex flex-col gap-1.5">
                                        <input type="date" value={editDate} onChange={e => setEditDate(e.target.value)} className="text-xs border rounded-lg px-2 py-1 outline-none" style={{ borderColor: "#E5E3DF" }} />
                                        <select value={editSlot} onChange={e => setEditSlot(e.target.value)} className="text-xs border rounded-lg px-2 py-1 outline-none" style={{ borderColor: "#E5E3DF" }}>
                                          {TIME_SLOTS.filter(s => s !== "ALL").map(s => <option key={s}>{s}</option>)}
                                        </select>
                                        <div className="flex gap-1">
                                          <button onClick={() => updateBookingDate(b.id)} className="flex-1 bg-gray-900 text-white text-[9px] mono py-1 rounded-lg">Save</button>
                                          <button onClick={() => setEditingBookingId(null)} className="flex-1 bg-gray-100 text-gray-500 text-[9px] mono py-1 rounded-lg">✕</button>
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-2">
                                        <div>
                                          <p className="text-xs text-gray-700">{b.preferred_date}</p>
                                          <p className="text-[10px] mono text-gray-400">{b.preferred_time_slot}</p>
                                        </div>
                                        <button onClick={() => { setEditingBookingId(b.id); setEditDate(b.preferred_date); setEditSlot(b.preferred_time_slot); }}
                                          className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-violet-500 transition-all">
                                          <Edit2 size={11} />
                                        </button>
                                      </div>
                                    )}
                                  </td>
                                  <td className="px-6 py-4">
                                    <select value={b.status} onChange={e => updateStatus(b.id, e.target.value)}
                                      className={`text-[9px] mono font-medium px-2.5 py-1.5 rounded-lg border-0 cursor-pointer ${sc.bg} ${sc.text}`}>
                                      {["Pending", "Confirmed", "Engineer Assigned", "On The Way", "Completed", "Cancelled"].map(s => <option key={s}>{s}</option>)}
                                    </select>
                                  </td>
                                  <td className="px-6 py-4">
                                    <div className="flex items-center gap-1 justify-end">
                                      <button onClick={() => setExpandedBookingId(expandedBookingId === b.id ? null : b.id)}
                                        className={`p-1.5 rounded-lg transition-all ${expandedBookingId === b.id ? "bg-violet-100 text-violet-600" : "text-gray-300 hover:text-violet-500 hover:bg-violet-50"}`}>
                                        {expandedBookingId === b.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                      </button>
                                      <button onClick={() => handleWhatsApp(b)} className="p-1.5 text-gray-300 hover:text-emerald-500 hover:bg-emerald-50 rounded-lg transition-all">
                                        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.414 0 .004 5.412 0 12.046c0 2.121.54 4.191 1.566 6.06L0 24l6.104-1.602a11.834 11.834 0 005.937 1.598h.005c6.635 0 12.045-5.411 12.049-12.047a11.82 11.82 0 00-3.483-8.43z" /></svg>
                                      </button>
                                      <button onClick={() => deleteBooking(b.id)} className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
                                        <Trash2 size={14} />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                                {expandedBookingId === b.id && (
                                  <tr style={{ background: "#FAFAF8" }}>
                                    <td colSpan={5} className="px-6 py-4 border-t" style={{ borderColor: "#F0EEE9" }}>
                                      <div className="grid grid-cols-4 gap-3">
                                        {[
                                          { icon: Mail, label: "Email", value: b.email || "—", color: "#0284c7" },
                                          { icon: MapPin, label: "Address", value: b.address || "—", color: "#d97706" },
                                          { icon: AlertCircle, label: "Issue", value: b.complaint_description || "—", color: "#7c3aed" },
                                          { icon: Clock, label: "Pickup", value: b.pickup_needed ? "Requested" : "Walk-in", color: "#059669" },
                                        ].map(d => (
                                          <div key={d.label} className="rounded-xl p-4 border" style={{ background: "#fff", borderColor: "#E5E3DF" }}>
                                            <div className="flex items-center gap-2 mb-2">
                                              <d.icon size={12} style={{ color: d.color }} />
                                              <span className="text-[9px] mono uppercase tracking-widest text-gray-400">{d.label}</span>
                                            </div>
                                            <p className="text-xs text-gray-700 font-medium leading-relaxed">{d.value}</p>
                                          </div>
                                        ))}
                                      </div>
                                    </td>
                                  </tr>
                                )}
                              </React.Fragment>
                            );
                          })}
                          {filteredBookings.length === 0 && (
                            <tr><td colSpan={5} className="py-16 text-center">
                              <Calendar size={24} className="mx-auto text-gray-200 mb-3" />
                              <p className="text-xs mono text-gray-400 uppercase tracking-widest">No records found</p>
                            </td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Slot Manager */}
                  <div className="space-y-4">
                    <div className="rounded-2xl border p-6" style={{ background: "#fff", borderColor: "#E5E3DF" }}>
                      <div className="flex items-center gap-3 mb-6">
                        <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "#F5F3FF" }}>
                          <Clock size={15} className="text-violet-600" />
                        </div>
                        <div>
                          <h2 className="text-sm font-semibold text-gray-800">Block Slots</h2>
                          <p className="text-[10px] mono text-gray-400">Availability control</p>
                        </div>
                      </div>
                      <form onSubmit={handleAddBlock} className="space-y-4">
                        <div>
                          <label className="text-[10px] mono uppercase tracking-widest text-gray-400 block mb-1.5">Date</label>
                          <input type="date" required value={blockDate} onChange={e => setBlockDate(e.target.value)} min={today()}
                            className="w-full border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-violet-300 transition-all" style={{ borderColor: "#E5E3DF" }} />
                        </div>
                        <div>
                          <label className="text-[10px] mono uppercase tracking-widest text-gray-400 block mb-2">Slots</label>
                          <div className="grid grid-cols-2 gap-1.5">
                            {TIME_SLOTS.map(slot => (
                              <label key={slot} className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-all text-[10px] mono ${selectedSlots.includes(slot) ? "border-violet-300 bg-violet-50 text-violet-700" : "border-gray-100 text-gray-500 hover:border-gray-200"} ${selectedSlots.includes("ALL") && slot !== "ALL" ? "opacity-40 pointer-events-none" : ""}`}>
                                <input type="checkbox" className="hidden" checked={selectedSlots.includes(slot)}
                                  onChange={e => {
                                    if (slot === "ALL") setSelectedSlots(e.target.checked ? ["ALL"] : []);
                                    else setSelectedSlots(e.target.checked ? [...selectedSlots.filter(s => s !== "ALL"), slot] : selectedSlots.filter(s => s !== slot));
                                  }} />
                                <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center ${selectedSlots.includes(slot) ? "bg-violet-600 border-violet-600" : "border-gray-300"}`}>
                                  {selectedSlots.includes(slot) && <Check size={8} className="text-white" />}
                                </div>
                                <span>{slot === "ALL" ? "Full Day" : slot}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="text-[10px] mono uppercase tracking-widest text-gray-400 block mb-1.5">Reason</label>
                          <input type="text" required value={blockReason} onChange={e => setBlockReason(e.target.value)} placeholder="e.g. Maintenance"
                            className="w-full border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-violet-300 transition-all" style={{ borderColor: "#E5E3DF" }} />
                        </div>
                        <div className="flex gap-2">
                          <button type="submit" className={`flex-1 py-2.5 rounded-xl text-xs mono uppercase tracking-widest text-white transition-all ${editingBlockDate ? "bg-violet-600 hover:bg-violet-500" : "bg-gray-900 hover:bg-black"}`}>
                            {editingBlockDate ? "Update" : "Apply Block"}
                          </button>
                          {editingBlockDate && (
                            <button type="button" onClick={() => { setEditingBlockDate(null); setBlockDate(""); setSelectedSlots([]); setBlockReason(""); }}
                              className="flex-1 py-2.5 rounded-xl text-xs mono uppercase tracking-widest bg-gray-100 text-gray-500 hover:bg-gray-200 transition-all">
                              Cancel
                            </button>
                          )}
                        </div>
                      </form>
                    </div>

                    {/* Active Blocks */}
                    <div className="rounded-2xl border p-5" style={{ background: "#fff", borderColor: "#E5E3DF" }}>
                      <h3 className="text-[10px] mono uppercase tracking-widest text-gray-400 mb-4 flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-400" /> Active Restrictions
                      </h3>
                      <div className="space-y-2">
                        {groupedBlocks.length === 0 && (
                          <p className="text-[10px] mono text-gray-300 text-center py-4">No active blocks</p>
                        )}
                        {groupedBlocks.map((g: any) => (
                          <div key={g.date} className={`flex items-center justify-between p-3 rounded-xl border transition-all ${editingBlockDate === g.date ? "border-violet-300 bg-violet-50" : "border-gray-100 hover:border-gray-200"}`}>
                            <div>
                              <p className="text-xs font-medium text-gray-800">{g.date}</p>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {g.slots.map((s: string) => <span key={s} className="text-[8px] mono bg-violet-100 text-violet-600 px-1.5 py-0.5 rounded-md">{s}</span>)}
                              </div>
                              <p className="text-[9px] mono text-gray-400 mt-0.5">{g.reason}</p>
                            </div>
                            <div className="flex gap-1 ml-2">
                              <button onClick={() => { setEditingBlockDate(g.date); setBlockDate(g.date); setSelectedSlots(g.slots); setBlockReason(g.reason); }}
                                className="p-1.5 text-gray-300 hover:text-violet-500 hover:bg-violet-50 rounded-lg transition-all">
                                <Edit2 size={12} />
                              </button>
                              <button onClick={() => deleteBlock(g.date)} className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ════════════════ DAYSHEET TAB ════════════════ */}
            {activeTab === "daysheet" && (
              <motion.div key="daysheet" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="rounded-2xl p-5 md:p-6" style={{ background: "#ECFDF5", border: "1px solid #A7F3D0" }}>
                    <div className="flex items-center gap-2 mb-2 md:mb-3">
                      <TrendingUp size={14} className="text-emerald-600" />
                      <p className="text-[10px] mono uppercase tracking-widest text-emerald-600">Total Income</p>
                    </div>
                    <p className="text-2xl md:text-3xl font-light text-emerald-700">{fmt(dsStats.income)}</p>
                  </div>
                  <div className="rounded-2xl p-5 md:p-6" style={{ background: "#FEF2F2", border: "1px solid #FECACA" }}>
                    <div className="flex items-center gap-2 mb-2 md:mb-3">
                      <TrendingDown size={14} className="text-red-600" />
                      <p className="text-[10px] mono uppercase tracking-widest text-red-600">Total Expense</p>
                    </div>
                    <p className="text-2xl md:text-3xl font-light text-red-700">{fmt(dsStats.expense)}</p>
                  </div>
                  <div className={`rounded-2xl p-5 md:p-6 ${dsStats.profit >= 0 ? "bg-violet-50" : "bg-amber-50"}`} style={{ border: `1px solid ${dsStats.profit >= 0 ? "#DDD6FE" : "#FDE68A"}` }}>
                    <div className="flex items-center gap-2 mb-2 md:mb-3">
                      <Wallet size={14} style={{ color: dsStats.profit >= 0 ? "#7c3aed" : "#d97706" }} />
                      <p className="text-[10px] mono uppercase tracking-widest" style={{ color: dsStats.profit >= 0 ? "#7c3aed" : "#d97706" }}>Net Profit</p>
                    </div>
                    <p className="text-2xl md:text-3xl font-light" style={{ color: dsStats.profit >= 0 ? "#6d28d9" : "#b45309" }}>
                      {dsStats.profit < 0 ? "-" : "+"}{fmt(Math.abs(dsStats.profit))}
                    </p>
                  </div>
                </div>

                {/* Filters + Add */}
                <div className="rounded-2xl border p-5 mb-4" style={{ background: "#fff", borderColor: "#E5E3DF" }}>
                  <div className="flex items-center gap-3 flex-wrap">
                    {/* Range Pills */}
                    <div className="flex items-center gap-1 p-1 rounded-xl" style={{ background: "#F4F3F0" }}>
                      {(["today", "15", "30", "all"] as const).map(r => (
                        <button key={r} onClick={() => { setDsFilterRange(r); setDsFilterDate(""); }}
                          className={`px-3 py-1.5 rounded-lg text-[10px] mono uppercase tracking-wider transition-all ${dsFilterRange === r ? "bg-white text-gray-800 shadow-sm" : "text-gray-400 hover:text-gray-600"}`}>
                          {r === "today" ? "Today" : r === "15" ? "15 Days" : r === "30" ? "30 Days" : "All Time"}
                        </button>
                      ))}
                    </div>

                    {/* Type Filter */}
                    <div className="flex items-center gap-1 p-1 rounded-xl" style={{ background: "#F4F3F0" }}>
                      {(["all", "income", "expense"] as const).map(t => (
                        <button key={t} onClick={() => setDsFilterType(t)}
                          className={`px-3 py-1.5 rounded-lg text-[10px] mono uppercase tracking-wider transition-all ${dsFilterType === t ? `bg-white shadow-sm ${t === "income" ? "text-emerald-700" : t === "expense" ? "text-red-700" : "text-gray-800"}` : "text-gray-400 hover:text-gray-600"}`}>
                          {t}
                        </button>
                      ))}
                    </div>

                    <div className="relative">
                      <input type="date" value={dsFilterDate} onChange={e => { setDsFilterDate(e.target.value); setDsFilterRange("all"); }}
                        className="px-3 py-2 text-xs rounded-xl border outline-none transition-all focus:border-violet-300 text-gray-900" style={{ borderColor: "#E5E3DF", background: "#FAFAF8" }} />
                      {dsFilterDate && <button onClick={() => setDsFilterDate("")} className="absolute -right-1.5 -top-1.5 w-4 h-4 bg-gray-400 rounded-full text-white flex items-center justify-center"><X size={8} /></button>}
                    </div>

                    <div className="relative flex-1 min-w-[160px]">
                      <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 pointer-events-none" />
                      <input type="text" placeholder="Search entries…" value={dsSearch} onChange={e => setDsSearch(e.target.value)}
                        className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border outline-none transition-all focus:border-violet-300 text-gray-900" style={{ borderColor: "#E5E3DF", background: "#FAFAF8" }} />
                    </div>

                    <button onClick={() => { setShowAddEntry(true); setEditEntryId(null); setNewEntry({ type: "income", date: today(), category: "Service Charge", amount: 0, description: "" }); }}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs mono uppercase tracking-widest text-white transition-all bg-gray-900 hover:bg-black">
                      <Plus size={13} /> Add Entry
                    </button>
                  </div>
                </div>

                {/* Add/Edit Form */}
                <AnimatePresence>
                  {showAddEntry && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                      className="rounded-2xl border overflow-hidden mb-4" style={{ background: "#FAFAF8", borderColor: "#E5E3DF" }}>
                      <div className="p-6">
                        <div className="flex items-center justify-between mb-5">
                          <h3 className="text-sm font-semibold text-gray-800">{editEntryId ? "Edit Entry" : "New Entry"}</h3>
                          <button onClick={() => { setShowAddEntry(false); setEditEntryId(null); }} className="text-gray-400 hover:text-gray-600 transition-all"><X size={16} /></button>
                        </div>
                        <div className={`grid grid-cols-1 sm:grid-cols-2 ${newEntry.type === "income" ? "lg:grid-cols-8" : "lg:grid-cols-6"} gap-4`}>
                          <div>
                            <label className="text-[10px] mono uppercase tracking-widest text-gray-400 block mb-1.5">Type</label>
                            <div className="flex gap-2">
                              {(["income", "expense"] as const).map(t => (
                                <button key={t} type="button" onClick={() => setNewEntry(p => ({ ...p, type: t, category: t === "income" ? "Service Charge" : "Parts Purchase" }))}
                                  className={`flex-1 py-2 rounded-xl text-[10px] mono uppercase tracking-wider border transition-all ${newEntry.type === t ? t === "income" ? "bg-emerald-600 text-white border-emerald-600" : "bg-red-600 text-white border-red-600" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}>
                                  {t}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div>
                            <label className="text-[10px] mono uppercase tracking-widest text-gray-400 block mb-1.5">Date</label>
                            <input type="date" value={newEntry.date} onChange={e => setNewEntry(p => ({ ...p, date: e.target.value }))}
                              className="w-full border rounded-xl px-3 py-2 text-xs outline-none focus:border-violet-300 transition-all text-gray-900" style={{ borderColor: "#E5E3DF", background: "#fff" }} />
                          </div>
                          <div>
                            <label className="text-[10px] mono uppercase tracking-widest text-gray-400 block mb-1.5">Category</label>
                            <select value={newEntry.category} onChange={e => setNewEntry(p => ({ ...p, category: e.target.value }))}
                              className="w-full border rounded-xl px-3 py-2 text-xs outline-none focus:border-violet-300 transition-all cursor-pointer text-gray-900" style={{ borderColor: "#E5E3DF", background: "#fff" }}>
                              {(newEntry.type === "income" ? INCOME_CATS : EXPENSE_CATS).map(c => <option key={c}>{c}</option>)}
                            </select>
                          </div>
                          <div className="sm:col-span-2">
                            <label className="text-[10px] mono uppercase tracking-widest text-gray-400 block mb-1.5">Description</label>
                            <input type="text" value={newEntry.description} onChange={e => setNewEntry(p => ({ ...p, description: e.target.value }))} placeholder="Notes (optional)"
                              className="w-full border rounded-xl px-3 py-2 text-xs outline-none focus:border-violet-300 transition-all text-gray-900" style={{ borderColor: "#E5E3DF", background: "#fff" }} />
                          </div>
                          
                          {newEntry.type === "income" ? (
                            <>
                              <div>
                                <label className="text-[10px] mono uppercase tracking-widest text-gray-400 block mb-1.5">Buy Rate (₹)</label>
                                <input type="number" min="0" value={newEntry.buying_rate || ""} 
                                  onChange={e => {
                                    const br = Number(e.target.value);
                                    const sr = newEntry.selling_rate || 0;
                                    setNewEntry(p => ({ ...p, buying_rate: br, amount: sr > 0 ? Math.max(0, sr - br) : 0 }));
                                  }} placeholder="0"
                                  className="w-full border rounded-xl px-3 py-2 text-xs outline-none focus:border-violet-300 transition-all text-gray-900" style={{ borderColor: "#E5E3DF", background: "#fff" }} />
                              </div>
                              <div>
                                <label className="text-[10px] mono uppercase tracking-widest text-gray-400 block mb-1.5">Sell Rate (₹)</label>
                                <input type="number" min="0" value={newEntry.selling_rate || ""} 
                                  onChange={e => {
                                    const sr = Number(e.target.value);
                                    const br = newEntry.buying_rate || 0;
                                    setNewEntry(p => ({ ...p, selling_rate: sr, amount: sr > 0 ? Math.max(0, sr - br) : sr }));
                                  }} placeholder="0"
                                  className="w-full border rounded-xl px-3 py-2 text-xs outline-none focus:border-violet-300 transition-all text-gray-900" style={{ borderColor: "#E5E3DF", background: "#fff" }} />
                              </div>
                              <div>
                                <label className="text-[10px] mono uppercase tracking-widest text-emerald-600 font-semibold block mb-1.5">Profit</label>
                                <div className="flex gap-2">
                                  <input type="number" min="0" value={newEntry.amount === 0 ? "" : newEntry.amount} 
                                    onChange={e => setNewEntry(p => ({ ...p, amount: Number(e.target.value), buying_rate: 0, selling_rate: 0 }))} placeholder="0"
                                    className="flex-1 border rounded-xl px-3 py-2 text-xs outline-none focus:border-emerald-400 transition-all w-full text-emerald-700 bg-emerald-50" style={{ borderColor: "#A7F3D0" }} />
                                  <button onClick={saveDayEntry}
                                    className="px-4 py-2 rounded-xl text-xs mono uppercase tracking-widest text-white bg-gray-900 hover:bg-black transition-all whitespace-nowrap">
                                    {editEntryId ? "Save" : "Add"}
                                  </button>
                                </div>
                              </div>
                            </>
                          ) : (
                            <div>
                              <label className="text-[10px] mono uppercase tracking-widest text-gray-400 block mb-1.5">Amount (₹)</label>
                              <div className="flex gap-2">
                                <input type="number" min="0" value={newEntry.amount === 0 ? "" : newEntry.amount} onChange={e => setNewEntry(p => ({ ...p, amount: Number(e.target.value) }))} placeholder="0"
                                  className="flex-1 border rounded-xl px-3 py-2 text-xs outline-none focus:border-violet-300 transition-all w-full text-gray-900" style={{ borderColor: "#E5E3DF", background: "#fff" }} />
                                <button onClick={saveDayEntry}
                                  className="px-4 py-2 rounded-xl text-xs mono uppercase tracking-widest text-white bg-gray-900 hover:bg-black transition-all whitespace-nowrap">
                                  {editEntryId ? "Save" : "Add"}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Batch Cleanup Banner */}
                {batchCleanup && (
                  <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
                    className="mb-6 p-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-4"
                    style={{ background: "#FFFBEB", borderColor: "#FEF3C7" }}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-600">
                        <AlertTriangle size={20} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-amber-900">6-Month Cleanup Due</h4>
                        <p className="text-xs text-amber-700">Data from {batchCleanup.start} to {batchCleanup.end} ({batchCleanup.count} entries) is ready for archival.</p>
                      </div>
                    </div>
                    <button 
                      onClick={handleBatchCleanup}
                      disabled={isProcessingCleanup}
                      className="flex items-center gap-2 px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs mono uppercase tracking-widest transition-all shadow-md shadow-amber-200 disabled:opacity-50">
                      {isProcessingCleanup ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white animate-spin rounded-full" />
                      ) : (
                        <Download size={14} />
                      )}
                      Download & Cleanup
                    </button>
                  </motion.div>
                )}

                {/* Entries Table */}
                <div className="rounded-2xl border overflow-hidden" style={{ background: "#fff", borderColor: "#E5E3DF" }}>
                  <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: "#F0EEE9" }}>
                    <span className="text-xs mono text-gray-400">{filteredEntries.length} entries</span>
                  </div>
                  <table className="w-full text-left">
                    <thead>
                      <tr style={{ background: "#FAFAF8" }}>
                        {["Date", "Type", "Category", "Description", "Buy/Sell Rate", "Amount", ""].map(h => (
                          <th key={h} className="px-6 py-3 text-[10px] mono uppercase tracking-widest text-gray-400 font-normal">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredEntries.map(e => (
                        <tr key={e.id} className="entry-row border-t hover:bg-gray-50/50 transition-colors group" style={{ borderColor: "#F0EEE9" }}>
                          <td className="px-6 py-4 text-xs mono text-gray-500">{e.date}</td>
                          <td className="px-6 py-4">
                            <span className={`text-[9px] mono uppercase tracking-widest px-2 py-1 rounded-lg font-medium ${e.type === "income" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                              {e.type}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-xs text-gray-600">{e.category}</td>
                          <td className="px-6 py-4 text-xs text-gray-500">{e.description || <span className="text-gray-300">—</span>}</td>
                          <td className="px-6 py-4">
                            {e.type === "income" && (e.buying_rate || e.selling_rate) ? (
                              <div className="flex flex-col gap-0.5 text-xs">
                                <span className="text-gray-500">Buy: {e.buying_rate ? fmt(e.buying_rate) : "—"}</span>
                                <span className="text-gray-500">Sell: {e.selling_rate ? fmt(e.selling_rate) : "—"}</span>
                              </div>
                            ) : <span className="text-gray-300">—</span>}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`text-sm font-semibold ${e.type === "income" ? "text-emerald-700" : "text-red-700"}`}>
                              {e.type === "income" ? "+" : "-"}{fmt(e.amount)}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="entry-actions flex items-center gap-1 justify-end">
                              <button onClick={() => startEditEntry(e)} className="p-1.5 text-gray-300 hover:text-violet-500 hover:bg-violet-50 rounded-lg transition-all"><Edit2 size={12} /></button>
                              <button onClick={() => deleteDayEntry(e.id)} className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"><Trash2 size={12} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredEntries.length === 0 && (
                        <tr><td colSpan={6} className="py-16 text-center">
                          <FileText size={24} className="mx-auto text-gray-200 mb-3" />
                          <p className="text-xs mono text-gray-400 uppercase tracking-widest">No entries found</p>
                          <button onClick={() => setShowAddEntry(true)} className="mt-4 text-[10px] mono text-violet-500 uppercase tracking-widest hover:underline">Add your first entry</button>
                        </td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}

            {/* ════════════════ SECURITY TAB ════════════════ */}
            {activeTab === "security" && isMaster && (
              <motion.div key="security" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-5">
                    {/* Change Password */}
                    <div className="rounded-2xl border p-6" style={{ background: "#fff", borderColor: "#E5E3DF" }}>
                      <h3 className="text-sm font-semibold text-gray-800 mb-5 flex items-center gap-2">
                        <div className="w-1 h-4 bg-violet-500 rounded-full" /> Update My Password
                      </h3>
                      <form onSubmit={handleChangeOwnPassword} className="space-y-3">
                        <input type="password" required minLength={6} value={newAdminPassword} onChange={e => setNewAdminPassword(e.target.value)} placeholder="New password (min 6 chars)"
                          className="w-full border rounded-xl px-4 py-3 text-sm outline-none focus:border-violet-300 transition-all text-gray-900" style={{ borderColor: "#E5E3DF" }} />
                        <button type="submit" className="w-full py-3 bg-gray-900 hover:bg-black text-white text-xs mono uppercase tracking-widest rounded-xl transition-all">Save Password</button>
                      </form>
                    </div>

                    {/* Create Admin */}
                    <div className="rounded-2xl border p-6" style={{ background: "#fff", borderColor: "#E5E3DF" }}>
                      <h3 className="text-sm font-semibold text-gray-800 mb-5 flex items-center gap-2">
                        <div className="w-1 h-4 bg-violet-500 rounded-full" /> Create Sub-Admin
                      </h3>
                      <form onSubmit={handleAddAdmin} className="space-y-3">
                        <input type="email" required value={newAdminEmail} onChange={e => setNewAdminEmail(e.target.value)} placeholder="Email address"
                          className="w-full border rounded-xl px-4 py-3 text-sm outline-none focus:border-violet-300 transition-all text-gray-900" style={{ borderColor: "#E5E3DF" }} />
                        <div className="relative">
                          <input type={showNewPassword ? "text" : "password"} required minLength={6} value={newAdminPassword} onChange={e => setNewAdminPassword(e.target.value)} placeholder="Password"
                            className="w-full border rounded-xl px-4 py-3 pr-10 text-sm outline-none focus:border-violet-300 transition-all text-gray-900" style={{ borderColor: "#E5E3DF" }} />
                          <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-600 transition-all">
                            {showNewPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        </div>
                        {newAdminError && <p className="text-xs text-red-500 mono">{newAdminError}</p>}
                        {newAdminSuccess && <p className="text-xs text-emerald-600 mono">{newAdminSuccess}</p>}
                        <button type="submit" disabled={newAdminLoading}
                          className="w-full py-3 bg-violet-600 hover:bg-violet-500 text-white text-xs mono uppercase tracking-widest rounded-xl transition-all disabled:opacity-50">
                          {newAdminLoading ? "Creating..." : "Authorize Admin"}
                        </button>
                      </form>
                    </div>
                  </div>

                  {/* Admin List */}
                  <div className="rounded-2xl border overflow-hidden" style={{ background: "#fff", borderColor: "#E5E3DF" }}>
                    <div className="px-6 py-5 border-b flex items-center gap-2" style={{ borderColor: "#F0EEE9" }}>
                      <Users size={14} className="text-violet-600" />
                      <h3 className="text-sm font-semibold text-gray-800">Authorized Personnel</h3>
                    </div>
                    {loadingAdmins ? (
                      <div className="p-10 text-center">
                        <div className="w-6 h-6 border-2 border-violet-200 border-t-violet-600 rounded-full animate-spin mx-auto mb-3" />
                        <p className="text-[10px] mono text-gray-400 uppercase tracking-widest">Loading...</p>
                      </div>
                    ) : (
                      <div className="divide-y" style={{ borderColor: "#F0EEE9" }}>
                        {adminsList.map(admin => {
                          const isMe = session?.user?.id === admin.id;
                          const isDeactivated = admin.banned_until != null;
                          return (
                            <div key={admin.id} className={`px-6 py-4 flex items-center justify-between ${isDeactivated ? "bg-red-50/30" : "hover:bg-gray-50/50"} transition-colors`}>
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <p className="text-sm font-medium text-gray-800">{admin.email}</p>
                                  {isMe && <span className="text-[8px] mono bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-lg uppercase tracking-wider">You</span>}
                                  {isDeactivated && <span className="text-[8px] mono bg-red-100 text-red-700 px-2 py-0.5 rounded-lg uppercase tracking-wider">Revoked</span>}
                                </div>
                                <p className="text-[10px] mono text-gray-400">Since {new Date(admin.created_at).toLocaleDateString()}</p>
                              </div>
                              {!isMe && (
                                <div className="flex gap-2">
                                  <button onClick={() => handleDeactivateAdmin(admin.id, isDeactivated)}
                                    className={`text-[9px] mono px-3 py-1.5 rounded-lg uppercase tracking-widest transition-all ${isDeactivated ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200" : "bg-amber-100 text-amber-700 hover:bg-amber-200"}`}>
                                    {isDeactivated ? "Restore" : "Revoke"}
                                  </button>
                                  <button onClick={() => handleDeleteAdmin(admin.id)} className="text-gray-300 hover:text-red-500 transition-all p-1.5 hover:bg-red-50 rounded-lg">
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
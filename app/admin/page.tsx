"use client";

import React, { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase";
import {
  LogOut, Calendar, Clock, Trash2, LayoutDashboard, CheckCircle,
  AlertCircle, Users, ShieldCheck, Eye, EyeOff, Search, ChevronDown,
  ChevronUp, Mail, MapPin, X, Edit2, Check, IndianRupee, TrendingUp,
  TrendingDown, FileText, Filter, Plus, Wallet, BarChart3, ChevronRight,
  Download, AlertTriangle, Sun, Moon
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
  quantity?: number;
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
  const [dsFilterMonth, setDsFilterMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [dsSearch, setDsSearch] = useState("");
  const [dsFilterType, setDsFilterType] = useState<"all" | "income" | "expense">("all");
  const [showAddEntry, setShowAddEntry] = useState(false);
  const [newEntry, setNewEntry] = useState<Partial<DayEntry> & { buying_rate?: number; selling_rate?: number; quantity?: number }>({ type: "income", date: today(), category: "Service Charge", amount: 0, description: "", quantity: 1 });
  const [editEntryId, setEditEntryId] = useState<string | null>(null);
  const [batchCleanup, setBatchCleanup] = useState<{ start: string; end: string; isDue: boolean; count: number } | null>(null);
  const [isProcessingCleanup, setIsProcessingCleanup] = useState(false);

  // UI state
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  // ── Theme Detection ──────────────────────────────────────────────────────────
  useEffect(() => {
    const saved = localStorage.getItem("admin-theme");
    if (saved === "dark" || saved === "light") {
      setTheme(saved);
    } else {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      setTheme(prefersDark ? "dark" : "light");
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("admin-theme", next);
  };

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
        Quantity: e.quantity || 1,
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
    if (newEntry.quantity !== undefined) payload.quantity = Number(newEntry.quantity);
    try {
      if (editEntryId) {
        const { error } = await supabase.from("daysheet").update(payload).eq("id", editEntryId);
        if (error) throw error;
        setEditEntryId(null);
      } else {
        const { error } = await supabase.from("daysheet").insert(payload);
        if (error) throw error;
      }
      setNewEntry({ type: "income", date: today(), category: "Service Charge", amount: 0, description: "", quantity: 1 });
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
    setNewEntry({ type: e.type, date: e.date, category: e.category, description: e.description, amount: e.amount, buying_rate: e.buying_rate, selling_rate: e.selling_rate, quantity: e.quantity || 1 });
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
    if (dsFilterMonth) {
      entries = entries.filter(e => e.date.startsWith(dsFilterMonth));
    }
    if (dsFilterType !== "all") entries = entries.filter(e => e.type === dsFilterType);
    if (dsSearch) entries = entries.filter(e => e.description.toLowerCase().includes(dsSearch.toLowerCase()) || e.category.toLowerCase().includes(dsSearch.toLowerCase()));
    return entries;
  }, [dayEntries, dsFilterMonth, dsFilterType, dsSearch]);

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
    <div
      data-theme={theme}
      className="min-h-screen"
      style={{ background: theme === "dark" ? "#0f172a" : "#f1f5f9", fontFamily: "'Inter', system-ui, sans-serif", color: theme === "dark" ? "#cbd5e1" : "#1e293b" }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Outfit:wght@300;400;500;600&display=swap');
        .mono { font-family: 'Outfit', monospace; }
        input[type=date]::-webkit-calendar-picker-indicator, input[type=month]::-webkit-calendar-picker-indicator { filter: invert(1) opacity(0.5); }
        [data-theme="light"] input[type=date]::-webkit-calendar-picker-indicator, [data-theme="light"] input[type=month]::-webkit-calendar-picker-indicator { filter: invert(0) opacity(0.4); }

        /* ── Dark theme base ── */
        .glass-panel { background: rgba(30, 41, 59, 0.4); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); border: 1px solid rgba(255, 255, 255, 0.05); }
        .glass-input { background: rgba(15, 23, 42, 0.5); border: 1px solid rgba(255, 255, 255, 0.1); color: #f8fafc; }
        .glass-input:focus { border-color: rgba(139, 92, 246, 0.5); outline: none; }

        /* ── Light theme overrides ── */
        [data-theme="light"] .glass-panel { background: rgba(255, 255, 255, 0.85) !important; border-color: rgba(0,0,0,0.08) !important; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
        [data-theme="light"] .glass-input { background: rgba(248, 250, 252, 0.95) !important; border-color: rgba(0,0,0,0.12) !important; color: #0f172a !important; }
        [data-theme="light"] .glass-input::placeholder { color: #94a3b8 !important; }
        [data-theme="light"] .glass-input:focus { border-color: rgba(139, 92, 246, 0.5) !important; }

        /* Grays - Darkened for better readability */
        [data-theme="light"] .text-slate-100 { color: #0f172a !important; }
        [data-theme="light"] .text-slate-200 { color: #1e293b !important; }
        [data-theme="light"] .text-slate-300 { color: #334155 !important; }
        [data-theme="light"] .text-slate-400 { color: #475569 !important; font-weight: 500 !important; }
        [data-theme="light"] .text-slate-500 { color: #64748b !important; }
        [data-theme="light"] .text-slate-600 { color: #94a3b8 !important; }
        
        /* Colored Text - Darken for contrast */
        [data-theme="light"] .text-violet-300, [data-theme="light"] .text-violet-400 { color: #6d28d9 !important; font-weight: 500 !important; }
        [data-theme="light"] .text-violet-300\/70 { color: rgba(109, 40, 217, 0.9) !important; font-weight: 600 !important; }
        [data-theme="light"] .text-emerald-300, [data-theme="light"] .text-emerald-400 { color: #059669 !important; font-weight: 500 !important; }
        [data-theme="light"] .text-rose-300, [data-theme="light"] .text-rose-400 { color: #e11d48 !important; font-weight: 500 !important; }
        [data-theme="light"] .text-amber-300, [data-theme="light"] .text-amber-400 { color: #d97706 !important; font-weight: 500 !important; }
        
        /* Hover states */
        [data-theme="light"] .hover\:text-white:hover { color: #0f172a !important; }
        [data-theme="light"] .hover\:text-violet-400:hover { color: #6d28d9 !important; }
        [data-theme="light"] .hover\:text-emerald-400:hover { color: #059669 !important; }
        [data-theme="light"] .hover\:text-rose-400:hover { color: #e11d48 !important; }

        /* Specific elements */
        [data-theme="light"] option.bg-slate-900 { background: #fff !important; color: #0f172a !important; }
        [data-theme="light"] .bg-slate-800 { background: #ffffff !important; border-color: rgba(0,0,0,0.15) !important; box-shadow: 0 2px 4px rgba(0,0,0,0.05) !important; }

        /* Borders and Backgrounds */
        [data-theme="light"] .border-white\/5  { border-color: rgba(0,0,0,0.08) !important; }
        [data-theme="light"] .border-white\/10 { border-color: rgba(0,0,0,0.15) !important; }
        [data-theme="light"] .divide-white\/5 > * + * { border-color: rgba(0,0,0,0.08) !important; }

        [data-theme="light"] .bg-slate-900\/50 { background: rgba(0, 0, 0, 0.04) !important; }
        [data-theme="light"] .bg-slate-900\/30 { background: rgba(0, 0, 0, 0.02) !important; }
        [data-theme="light"] .bg-white\/\[0\.02\] { background: rgba(0,0,0,0.02) !important; }
        [data-theme="light"] .bg-white\/5  { background: rgba(0,0,0,0.04) !important; }
        [data-theme="light"] .bg-white\/10 { background: rgba(0,0,0,0.08) !important; }
        
        [data-theme="light"] .hover\:bg-white\/5:hover  { background: rgba(0,0,0,0.06) !important; }
        [data-theme="light"] .hover\:bg-white\/\[0\.02\]:hover { background: rgba(0,0,0,0.04) !important; }
        [data-theme="light"] .hover\:bg-white\/10:hover { background: rgba(0,0,0,0.1) !important; }
        [data-theme="light"] .hover\:bg-white\/20:hover { background: rgba(0,0,0,0.15) !important; }

        [data-theme="light"] .shadow-black\/20 { box-shadow: 0 8px 24px rgba(0,0,0,0.08) !important; }
        [data-theme="light"] aside.glass-panel { background: rgba(255,255,255,0.92) !important; border-color: rgba(0,0,0,0.08) !important; }
      `}</style>

      {/* ── Navigation ── */}
      <aside className="fixed md:left-0 md:top-0 md:h-full md:w-24 bottom-0 left-0 w-full h-20 md:h-full flex flex-row md:flex-col items-center justify-around md:justify-start py-0 md:py-10 gap-2 md:gap-0 z-50 glass-panel border-r-0 md:border-r border-t md:border-t-0 md:rounded-none rounded-t-3xl" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
        <div className="hidden md:flex w-12 h-12 rounded-2xl items-center justify-center mb-8 shadow-lg shadow-violet-500/20" style={{ background: "linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)" }}>
          <LayoutDashboard size={20} className="text-white" />
        </div>
        <div className="flex-1 md:flex-none flex flex-row md:flex-col items-center justify-around md:justify-start w-full md:gap-4 px-2 md:px-0">
          {([
            { id: "dashboard", icon: BarChart3, label: "Stats" },
            { id: "daysheet", icon: IndianRupee, label: "Finance" },
            ...(isMaster ? [{ id: "security", icon: ShieldCheck, label: "Security" }] : []),
          ] as { id: Tab; icon: any; label: string }[]).map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id as Tab)}
              className={`flex-1 md:flex-none md:w-14 md:h-14 w-full h-full flex flex-col items-center justify-center gap-1.5 transition-all duration-300 rounded-2xl ${activeTab === t.id ? "bg-violet-500/20 text-violet-400 shadow-inner" : "text-slate-400 hover:text-white hover:bg-white/5"}`}
              title={t.label}>
              <t.icon size={20} className={activeTab === t.id ? "drop-shadow-[0_0_8px_rgba(139,92,246,0.5)]" : ""} />
              <span className="text-[9px] tracking-wider uppercase mono font-medium">{t.label}</span>
            </button>
          ))}
        </div>
        <button onClick={() => setShowLogoutConfirm(true)} className="md:mt-auto md:w-12 md:h-12 w-14 h-14 flex flex-col gap-1 items-center justify-center text-rose-400 hover:bg-rose-500/10 transition-all md:mb-4 rounded-2xl" title="Logout">
          <LogOut size={18} />
          <span className="text-[9px] tracking-wider uppercase mono md:hidden font-medium">Exit</span>
        </button>
      </aside>

      {/* ── Main Content ── */}
      <main className="md:ml-24 ml-0 min-h-screen pb-20 md:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 border-b flex flex-col md:flex-row md:items-center justify-between px-4 md:px-10 py-4 md:py-6 gap-3 md:gap-0 glass-panel border-0 border-b" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
          <div>
            <h1 className="text-2xl font-semibold text-slate-100 tracking-tight flex items-center gap-3">
              {activeTab === "dashboard" ? "Dashboard Overview" : activeTab === "daysheet" ? "Finance Daysheet" : "Security Protocol"}
            </h1>
            <p className="text-xs text-slate-400 mono mt-1 font-light">
              {activeTab === "dashboard" ? `Tracking ${stats.total} total operations` : activeTab === "daysheet" ? "Real-time revenue & expense monitor" : "Master access control & auditing"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* Theme Toggle */}
            <button onClick={toggleTheme}
              className="relative w-14 h-7 rounded-full transition-all duration-500 flex items-center px-1 flex-shrink-0 shadow-inner"
              style={{ background: theme === "dark" ? "rgba(139,92,246,0.3)" : "rgba(251,191,36,0.25)", border: `1px solid ${theme === "dark" ? "rgba(139,92,246,0.4)" : "rgba(251,191,36,0.4)"}` }}
              title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}>
              <span className={`absolute transition-all duration-500 ${theme === "dark" ? "left-1" : "left-7"}`}>
                {theme === "dark"
                  ? <Moon size={16} className="text-violet-300" />
                  : <Sun size={16} className="text-amber-500" />}
              </span>
            </button>

            {/* Email Badge */}
            <div className="flex items-center gap-2.5 px-4 py-2 rounded-2xl glass-panel shadow-lg shadow-black/20">
              <div className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </div>
              <span className="text-[10px] md:text-xs mono text-slate-300 truncate max-w-[150px] md:max-w-none tracking-wide">{session.user.email}</span>
            </div>
          </div>
        </header>

        <div className="px-4 md:px-10 py-6 md:py-8">

          {/* ════════════════ DASHBOARD TAB ════════════════ */}
          <AnimatePresence mode="wait">
            {activeTab === "dashboard" && (
              <motion.div key="dashboard" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                {/* Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 mb-6 md:mb-8">
                  {[
                    { label: "Total Bookings", value: stats.total, color: "#c084fc", glow: "rgba(192,132,252,0.2)" },
                    { label: "Pending Action", value: stats.pending, color: "#fbbf24", glow: "rgba(251,191,36,0.2)" },
                    { label: "Completed", value: stats.completed, color: "#34d399", glow: "rgba(52,211,153,0.2)" },
                    { label: "Today's Queue", value: stats.todayCount, color: "#38bdf8", glow: "rgba(56,189,248,0.2)" },
                  ].map((s, i) => (
                    <div key={i} className="rounded-3xl p-5 md:p-6 glass-panel relative overflow-hidden group transition-all duration-300 hover:-translate-y-1" style={{ boxShadow: `0 8px 32px ${s.glow}` }}>
                      <div className="absolute top-0 right-0 w-32 h-32 opacity-20 group-hover:opacity-40 transition-opacity rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" style={{ background: s.color }} />
                      <p className="text-[10px] md:text-[11px] mono uppercase tracking-widest mb-2 font-medium" style={{ color: s.color }}>{s.label}</p>
                      <p className="text-3xl md:text-5xl font-light text-slate-100">{s.value}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Bookings Table */}
                  <div className="lg:col-span-2 rounded-3xl glass-panel overflow-hidden border border-white/5">
                    <div className="p-6 border-b border-white/5 bg-gradient-to-r from-violet-500/10 via-transparent to-transparent">
                      <div className="flex items-center justify-between mb-5">
                        <h2 className="font-semibold text-slate-100 text-lg flex items-center gap-3">
                          <span className="w-1.5 h-6 bg-violet-500 rounded-full shadow-[0_0_10px_rgba(139,92,246,0.6)]" />
                          Recent Bookings
                        </h2>
                        <span className="text-[10px] mono text-violet-300/70 bg-violet-500/10 px-3 py-1 rounded-full border border-violet-500/20">{filteredBookings.length} records</span>
                      </div>
                      <div className="flex gap-3 flex-wrap">
                        <div className="relative flex-1 min-w-[140px]">
                          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                          <input type="text" placeholder="Name or phone…" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-4 py-2.5 text-xs rounded-xl glass-input transition-all" />
                        </div>
                        <div className="relative">
                          <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)}
                            className="px-4 py-2.5 text-xs rounded-xl glass-input transition-all min-w-[130px] cursor-pointer" />
                          {filterDate && <button onClick={() => setFilterDate("")} className="absolute -right-2 -top-2 w-5 h-5 bg-rose-500 hover:bg-rose-400 rounded-full text-white flex items-center justify-center transition-all shadow-lg"><X size={10} /></button>}
                        </div>
                        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                          className="px-4 py-2.5 text-xs rounded-xl glass-input transition-all cursor-pointer min-w-[120px]">
                          <option value="All" className="bg-slate-900 text-white">All Status</option>
                          {["Pending", "Confirmed", "Engineer Assigned", "On The Way", "Completed", "Cancelled"].map(s => <option key={s} value={s} className="bg-slate-900 text-white">{s}</option>)}
                        </select>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="bg-violet-500/5 border-b border-white/5">
                            {["Customer", "Service", "Schedule", "Status", ""].map(h => (
                              <th key={h} className="px-6 py-4 text-[10px] mono uppercase tracking-widest text-slate-400 font-normal">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {filteredBookings.map(b => {
                            // Dark mode specific status colors
                            const statusStyles: Record<string, string> = {
                              "Pending": "bg-amber-500/10 text-amber-400 border-amber-500/20",
                              "Confirmed": "bg-blue-500/10 text-blue-400 border-blue-500/20",
                              "Engineer Assigned": "bg-violet-500/10 text-violet-400 border-violet-500/20",
                              "On The Way": "bg-orange-500/10 text-orange-400 border-orange-500/20",
                              "Completed": "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
                              "Cancelled": "bg-rose-500/10 text-rose-400 border-rose-500/20",
                            };
                            const scClass = statusStyles[b.status] || "bg-slate-500/10 text-slate-400 border-slate-500/20";
                            
                            return (
                              <React.Fragment key={b.id}>
                                <tr className="group hover:bg-white/[0.02] transition-colors cursor-pointer">
                                  <td className="px-6 py-5">
                                    <div className="flex items-center gap-4">
                                      <div className="w-10 h-10 rounded-2xl flex items-center justify-center text-sm font-semibold text-violet-300 bg-violet-500/20 border border-violet-500/30 shadow-[0_0_15px_rgba(139,92,246,0.15)]">
                                        {b.full_name?.charAt(0)}
                                      </div>
                                      <div>
                                        <p className="text-sm font-medium text-slate-200">{b.full_name}</p>
                                        <p className="text-[10px] mono text-slate-500">{b.phone_number}</p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-6 py-5">
                                    <p className="text-xs text-slate-300 font-medium">{b.service_needed}</p>
                                    <span className="text-[9px] mono px-2 py-0.5 rounded-md bg-white/5 text-slate-400 border border-white/5 mt-1.5 inline-block">{b.device_type}</span>
                                  </td>
                                  <td className="px-6 py-5">
                                    {editingBookingId === b.id ? (
                                      <div className="flex flex-col gap-2">
                                        <input type="date" value={editDate} onChange={e => setEditDate(e.target.value)} className="text-xs rounded-lg px-2 py-1.5 glass-input" />
                                        <select value={editSlot} onChange={e => setEditSlot(e.target.value)} className="text-xs rounded-lg px-2 py-1.5 glass-input cursor-pointer">
                                          {TIME_SLOTS.filter(s => s !== "ALL").map(s => <option key={s} className="bg-slate-900">{s}</option>)}
                                        </select>
                                        <div className="flex gap-1.5">
                                          <button onClick={() => updateBookingDate(b.id)} className="flex-1 bg-violet-600 hover:bg-violet-500 text-white text-[9px] mono py-1.5 rounded-lg transition-all">Save</button>
                                          <button onClick={() => setEditingBookingId(null)} className="flex-1 bg-white/10 hover:bg-white/20 text-slate-300 text-[9px] mono py-1.5 rounded-lg transition-all">✕</button>
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-2">
                                        <div>
                                          <p className="text-xs text-slate-300">{b.preferred_date}</p>
                                          <p className="text-[10px] mono text-slate-500">{b.preferred_time_slot}</p>
                                        </div>
                                        <button onClick={() => { setEditingBookingId(b.id); setEditDate(b.preferred_date); setEditSlot(b.preferred_time_slot); }}
                                          className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-violet-400 transition-all">
                                          <Edit2 size={12} />
                                        </button>
                                      </div>
                                    )}
                                  </td>
                                  <td className="px-6 py-5">
                                    <select value={b.status} onChange={e => updateStatus(b.id, e.target.value)}
                                      className={`text-[9px] mono font-medium px-3 py-1.5 rounded-xl border cursor-pointer transition-all ${scClass}`}>
                                      {["Pending", "Confirmed", "Engineer Assigned", "On The Way", "Completed", "Cancelled"].map(s => <option key={s} className="bg-slate-900 text-white">{s}</option>)}
                                    </select>
                                  </td>
                                  <td className="px-6 py-5">
                                    <div className="flex items-center gap-1.5 justify-end">
                                      <button onClick={() => setExpandedBookingId(expandedBookingId === b.id ? null : b.id)}
                                        className={`p-2 rounded-xl transition-all ${expandedBookingId === b.id ? "bg-violet-500/20 text-violet-400" : "text-slate-500 hover:text-violet-400 hover:bg-violet-500/10"}`}>
                                        {expandedBookingId === b.id ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                                      </button>
                                      <button onClick={() => handleWhatsApp(b)} className="p-2 text-slate-500 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-xl transition-all">
                                        <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.414 0 .004 5.412 0 12.046c0 2.121.54 4.191 1.566 6.06L0 24l6.104-1.602a11.834 11.834 0 005.937 1.598h.005c6.635 0 12.045-5.411 12.049-12.047a11.82 11.82 0 00-3.483-8.43z" /></svg>
                                      </button>
                                      <button onClick={() => deleteBooking(b.id)} className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all">
                                        <Trash2 size={15} />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                                {expandedBookingId === b.id && (
                                  <tr className="bg-white/[0.02]">
                                    <td colSpan={5} className="px-6 py-6 border-t border-white/5">
                                      <div className="grid grid-cols-4 gap-4">
                                        {[
                                          { icon: Mail, label: "Email", value: b.email || "—", color: "#38bdf8" },
                                          { icon: MapPin, label: "Address", value: b.address || "—", color: "#fbbf24" },
                                          { icon: AlertCircle, label: "Issue", value: b.complaint_description || "—", color: "#a78bfa" },
                                          { icon: Clock, label: "Pickup", value: b.pickup_needed ? "Requested" : "Walk-in", color: "#34d399" },
                                        ].map(d => (
                                          <div key={d.label} className="rounded-2xl p-4 glass-panel border border-white/5">
                                            <div className="flex items-center gap-2 mb-3">
                                              <d.icon size={14} style={{ color: d.color }} />
                                              <span className="text-[9px] mono uppercase tracking-widest text-slate-400 font-medium">{d.label}</span>
                                            </div>
                                            <p className="text-xs text-slate-300 font-light leading-relaxed">{d.value}</p>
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
                              <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4 border border-white/5">
                                <Calendar size={24} className="text-slate-500" />
                              </div>
                              <p className="text-xs mono text-slate-400 uppercase tracking-widest">No records found</p>
                            </td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Slot Manager */}
                  <div className="space-y-6">
                    <div className="rounded-3xl glass-panel p-6 border border-white/5">
                      <div className="flex items-center gap-4 mb-6">
                        <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-violet-500/20 border border-violet-500/30">
                          <Clock size={18} className="text-violet-400" />
                        </div>
                        <div>
                          <h2 className="text-sm font-semibold text-slate-200">Block Slots</h2>
                          <p className="text-[10px] mono text-slate-400">Manage availability</p>
                        </div>
                      </div>
                      <form onSubmit={handleAddBlock} className="space-y-4">
                        <div>
                          <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Date</label>
                          <input type="date" required value={blockDate} onChange={e => setBlockDate(e.target.value)} min={today()}
                            className="w-full rounded-xl px-4 py-3 text-xs glass-input transition-all cursor-pointer" />
                        </div>
                        <div>
                          <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Select Slots</label>
                          <div className="grid grid-cols-2 gap-2">
                            {TIME_SLOTS.map(slot => (
                              <label key={slot} className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition-all duration-300 text-[10px] mono ${selectedSlots.includes(slot) ? "border-violet-500 bg-violet-500/20 text-violet-300 shadow-[0_0_10px_rgba(139,92,246,0.1)]" : "border-white/10 text-slate-400 hover:border-white/20 hover:bg-white/5"} ${selectedSlots.includes("ALL") && slot !== "ALL" ? "opacity-30 pointer-events-none" : ""}`}>
                                <input type="checkbox" className="hidden" checked={selectedSlots.includes(slot)}
                                  onChange={e => {
                                    if (slot === "ALL") setSelectedSlots(e.target.checked ? ["ALL"] : []);
                                    else setSelectedSlots(e.target.checked ? [...selectedSlots.filter(s => s !== "ALL"), slot] : selectedSlots.filter(s => s !== slot));
                                  }} />
                                <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${selectedSlots.includes(slot) ? "bg-violet-500 border-violet-500" : "border-white/20"}`}>
                                  {selectedSlots.includes(slot) && <Check size={10} className="text-white" />}
                                </div>
                                <span>{slot === "ALL" ? "Full Day" : slot}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Reason</label>
                          <input type="text" required value={blockReason} onChange={e => setBlockReason(e.target.value)} placeholder="e.g. Maintenance"
                            className="w-full rounded-xl px-4 py-3 text-xs glass-input transition-all" />
                        </div>
                        <div className="flex gap-2 pt-2">
                          <button type="submit" className={`flex-1 py-3 rounded-xl text-xs mono uppercase tracking-widest text-white transition-all duration-300 ${editingBlockDate ? "bg-amber-600 hover:bg-amber-500 shadow-lg shadow-amber-500/20" : "bg-violet-600 hover:bg-violet-500 shadow-lg shadow-violet-500/20"}`}>
                            {editingBlockDate ? "Update Block" : "Apply Block"}
                          </button>
                          {editingBlockDate && (
                            <button type="button" onClick={() => { setEditingBlockDate(null); setBlockDate(""); setSelectedSlots([]); setBlockReason(""); }}
                              className="flex-1 py-3 rounded-xl text-xs mono uppercase tracking-widest bg-white/5 hover:bg-white/10 text-slate-300 transition-all">
                              Cancel
                            </button>
                          )}
                        </div>
                      </form>
                    </div>

                    {/* Active Blocks */}
                    <div className="rounded-3xl glass-panel p-6 border border-white/5">
                      <h3 className="text-[10px] mono uppercase tracking-widest text-slate-400 mb-5 flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)] animate-pulse" /> Active Restrictions
                      </h3>
                      <div className="space-y-3">
                        {groupedBlocks.length === 0 && (
                          <div className="p-6 border border-white/5 rounded-2xl bg-white/[0.01] text-center">
                            <p className="text-[10px] mono text-slate-500">No active blocks</p>
                          </div>
                        )}
                        {groupedBlocks.map((g: any) => (
                          <div key={g.date} className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${editingBlockDate === g.date ? "border-violet-500/50 bg-violet-500/10" : "border-white/5 hover:bg-white/[0.02]"}`}>
                            <div>
                              <p className="text-sm font-medium text-slate-200">{g.date}</p>
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {g.slots.map((s: string) => <span key={s} className="text-[9px] mono bg-rose-500/10 border border-rose-500/20 text-rose-400 px-2 py-0.5 rounded-md">{s}</span>)}
                              </div>
                              <p className="text-[10px] mono text-slate-500 mt-2 font-light">{g.reason}</p>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-1.5 ml-3">
                              <button onClick={() => { setEditingBlockDate(g.date); setBlockDate(g.date); setSelectedSlots(g.slots); setBlockReason(g.reason); }}
                                className="p-2 text-slate-400 hover:text-violet-400 hover:bg-violet-500/10 rounded-xl transition-all">
                                <Edit2 size={14} />
                              </button>
                              <button onClick={() => deleteBlock(g.date)} className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all">
                                <Trash2 size={14} />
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
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  <div className="rounded-3xl p-6 glass-panel border border-emerald-500/20 bg-emerald-500/5 relative overflow-hidden group hover:-translate-y-1 transition-all duration-300">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-emerald-500/20 transition-all pointer-events-none" />
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-2 bg-emerald-500/20 rounded-xl">
                        <TrendingUp size={16} className="text-emerald-400" />
                      </div>
                      <p className="text-[10px] mono uppercase tracking-widest text-emerald-400 font-medium">Total Income</p>
                    </div>
                    <p className="text-3xl md:text-4xl font-light text-slate-100">{fmt(dsStats.income)}</p>
                  </div>
                  <div className="rounded-3xl p-6 glass-panel border border-rose-500/20 bg-rose-500/5 relative overflow-hidden group hover:-translate-y-1 transition-all duration-300">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-rose-500/20 transition-all pointer-events-none" />
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-2 bg-rose-500/20 rounded-xl">
                        <TrendingDown size={16} className="text-rose-400" />
                      </div>
                      <p className="text-[10px] mono uppercase tracking-widest text-rose-400 font-medium">Total Expense</p>
                    </div>
                    <p className="text-3xl md:text-4xl font-light text-slate-100">{fmt(dsStats.expense)}</p>
                  </div>
                  <div className={`rounded-3xl p-6 glass-panel relative overflow-hidden group hover:-translate-y-1 transition-all duration-300 ${dsStats.profit >= 0 ? "border border-violet-500/20 bg-violet-500/5" : "border border-amber-500/20 bg-amber-500/5"}`}>
                    <div className={`absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl -mr-10 -mt-10 transition-all pointer-events-none ${dsStats.profit >= 0 ? "bg-violet-500/10 group-hover:bg-violet-500/20" : "bg-amber-500/10 group-hover:bg-amber-500/20"}`} />
                    <div className="flex items-center gap-3 mb-4">
                      <div className={`p-2 rounded-xl ${dsStats.profit >= 0 ? "bg-violet-500/20" : "bg-amber-500/20"}`}>
                        <Wallet size={16} className={dsStats.profit >= 0 ? "text-violet-400" : "text-amber-400"} />
                      </div>
                      <p className={`text-[10px] mono uppercase tracking-widest font-medium ${dsStats.profit >= 0 ? "text-violet-400" : "text-amber-400"}`}>Net Profit</p>
                    </div>
                    <p className={`text-3xl md:text-4xl font-light ${dsStats.profit >= 0 ? "text-violet-300" : "text-amber-300"}`}>
                      {dsStats.profit < 0 ? "-" : "+"}{fmt(Math.abs(dsStats.profit))}
                    </p>
                  </div>
                </div>

                {/* Filters + Add */}
                <div className="rounded-3xl glass-panel p-5 mb-6 border border-white/5 bg-slate-900/30">
                  <div className="flex items-center gap-4 flex-wrap">
                    {/* Type Filter */}
                    <div className="flex items-center gap-1 p-1.5 rounded-2xl bg-white/5 border border-white/5">
                      {(["all", "income", "expense"] as const).map(t => (
                        <button key={t} onClick={() => setDsFilterType(t)}
                          className={`px-4 py-2 rounded-xl text-[10px] mono uppercase tracking-wider font-medium transition-all ${dsFilterType === t ? `bg-slate-800 shadow-md border border-white/10 ${t === "income" ? "text-emerald-400" : t === "expense" ? "text-rose-400" : "text-slate-200"}` : "text-slate-500 hover:text-slate-300 hover:bg-white/5"}`}>
                          {t}
                        </button>
                      ))}
                    </div>

                    <div className="relative">
                      <input type="month" value={dsFilterMonth} onChange={e => setDsFilterMonth(e.target.value)}
                        className="px-4 py-2.5 text-xs rounded-2xl glass-input transition-all cursor-pointer min-w-[130px]" />
                      {dsFilterMonth && <button onClick={() => setDsFilterMonth("")} className="absolute -right-2 -top-2 w-5 h-5 bg-rose-500 hover:bg-rose-400 rounded-full text-white flex items-center justify-center shadow-lg transition-all" title="Clear Filter (Show All Time)"><X size={10} /></button>}
                    </div>

                    <div className="relative flex-1 min-w-[160px]">
                      <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      <input type="text" placeholder="Search entries…" value={dsSearch} onChange={e => setDsSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 text-xs rounded-2xl glass-input transition-all" />
                    </div>

                    <button onClick={() => { setShowAddEntry(true); setEditEntryId(null); setNewEntry({ type: "income", date: today(), category: "Service Charge", amount: 0, description: "", quantity: 1 }); }}
                      className="flex items-center gap-2 px-5 py-3 rounded-2xl text-[10px] font-medium mono uppercase tracking-widest text-white transition-all duration-300 bg-violet-600 hover:bg-violet-500 shadow-lg shadow-violet-500/20 hover:shadow-violet-500/40 hover:-translate-y-0.5">
                      <Plus size={14} /> Add Entry
                    </button>
                  </div>
                </div>

                {/* Add/Edit Form */}
                <AnimatePresence>
                  {showAddEntry && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                      className="rounded-3xl glass-panel overflow-hidden mb-6 border border-white/5">
                      <div className="p-6 border-b border-white/5 bg-slate-900/30 flex items-center justify-between">
                        <h3 className="text-base font-semibold text-slate-100 flex items-center gap-3">
                          <span className={`w-1.5 h-5 rounded-full shadow-sm ${editEntryId ? "bg-amber-400 shadow-amber-500/40" : "bg-emerald-400 shadow-emerald-500/40"}`} />
                          {editEntryId ? "Edit Entry" : "New Entry"}
                        </h3>
                        <button onClick={() => { setShowAddEntry(false); setEditEntryId(null); }} className="p-2 text-slate-400 hover:text-slate-200 hover:bg-white/5 rounded-xl transition-all"><X size={16} /></button>
                      </div>
                      <div className="p-6">
                        <div className="flex flex-col gap-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div>
                              <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Type</label>
                              <div className="flex gap-2">
                                {(["income", "expense"] as const).map(t => (
                                  <button key={t} type="button" onClick={() => setNewEntry(p => ({ ...p, type: t, category: t === "income" ? "Service Charge" : "Parts Purchase" }))}
                                    className={`flex-1 py-2.5 rounded-xl text-[10px] mono uppercase tracking-wider border font-medium transition-all duration-300 ${newEntry.type === t
                                      ? t === "income"
                                        ? "bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-500/20"
                                        : "bg-rose-500 border-rose-500 text-white shadow-lg shadow-rose-500/20"
                                      : "border-white/10 text-slate-500 hover:border-white/20 hover:text-slate-300 hover:bg-white/5"}`}>
                                    {t}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div>
                              <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Date</label>
                              <input type="date" value={newEntry.date} onChange={e => setNewEntry(p => ({ ...p, date: e.target.value }))}
                                className="w-full rounded-xl px-3 py-2.5 text-xs glass-input transition-all cursor-pointer" />
                            </div>
                            <div>
                              <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Category</label>
                              <select value={newEntry.category} onChange={e => setNewEntry(p => ({ ...p, category: e.target.value }))}
                                className="w-full rounded-xl px-3 py-2.5 text-xs glass-input transition-all cursor-pointer">
                                {(newEntry.type === "income" ? INCOME_CATS : EXPENSE_CATS).map(c => <option key={c} className="bg-slate-900 text-white">{c}</option>)}
                              </select>
                            </div>
                            <div>
                              <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Description</label>
                              <input type="text" value={newEntry.description} onChange={e => setNewEntry(p => ({ ...p, description: e.target.value }))} placeholder="Notes (optional)"
                                className="w-full rounded-xl px-3 py-2.5 text-xs glass-input transition-all placeholder:text-slate-600" />
                            </div>
                          </div>

                          {newEntry.type === "income" ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                              <div>
                                <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Qty</label>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  pattern="[0-9]*"
                                  value={newEntry.quantity ?? ""}
                                  onChange={e => {
                                    const raw = e.target.value.replace(/[^0-9]/g, "");
                                    if (raw === "") {
                                      setNewEntry(p => ({ ...p, quantity: undefined }));
                                      return;
                                    }
                                    const qty = Math.max(1, parseInt(raw, 10));
                                    const br = newEntry.buying_rate || 0;
                                    const sr = newEntry.selling_rate || 0;
                                    setNewEntry(p => ({ ...p, quantity: qty, amount: sr > 0 ? Math.max(0, (sr - br) * qty) : 0 }));
                                  }}
                                  onBlur={e => {
                                    const raw = e.target.value;
                                    const qty = raw === "" || parseInt(raw, 10) < 1 ? 1 : parseInt(raw, 10);
                                    const br = newEntry.buying_rate || 0;
                                    const sr = newEntry.selling_rate || 0;
                                    setNewEntry(p => ({ ...p, quantity: qty, amount: sr > 0 ? Math.max(0, (sr - br) * qty) : 0 }));
                                  }}
                                  placeholder="1"
                                  className="w-full rounded-xl px-3 py-2.5 text-xs glass-input transition-all"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Buy (₹)/unit</label>
                                <input type="number" min="0" value={newEntry.buying_rate || ""}
                                  onChange={e => {
                                    const br = Number(e.target.value);
                                    const sr = newEntry.selling_rate || 0;
                                    const qty = newEntry.quantity || 1;
                                    setNewEntry(p => ({ ...p, buying_rate: br, amount: sr > 0 ? Math.max(0, (sr - br) * qty) : 0 }));
                                  }} placeholder="0"
                                  className="w-full rounded-xl px-3 py-2.5 text-xs glass-input transition-all" />
                              </div>
                              <div>
                                <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Sell (₹)/unit</label>
                                <input type="number" min="0" value={newEntry.selling_rate || ""}
                                  onChange={e => {
                                    const sr = Number(e.target.value);
                                    const br = newEntry.buying_rate || 0;
                                    const qty = newEntry.quantity || 1;
                                    setNewEntry(p => ({ ...p, selling_rate: sr, amount: sr > 0 ? Math.max(0, (sr - br) * qty) : sr * qty }));
                                  }} placeholder="0"
                                  className="w-full rounded-xl px-3 py-2.5 text-xs glass-input transition-all" />
                              </div>
                              <div>
                                <label className="text-[10px] mono uppercase tracking-widest text-emerald-400 font-semibold block mb-2">Total Profit</label>
                                <div className="flex gap-2">
                                  <input type="number" min="0" value={newEntry.amount === 0 ? "" : newEntry.amount}
                                    onChange={e => setNewEntry(p => ({ ...p, amount: Number(e.target.value), buying_rate: 0, selling_rate: 0 }))} placeholder="0"
                                    className="flex-1 min-w-[70px] rounded-xl px-3 py-2.5 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 focus:border-emerald-500/60 focus:outline-none transition-all placeholder:text-emerald-900" />
                                  <button onClick={saveDayEntry}
                                    className="px-4 py-2 rounded-xl text-xs mono uppercase tracking-widest text-white bg-emerald-600 hover:bg-emerald-500 transition-all shadow-lg shadow-emerald-500/20 whitespace-nowrap font-medium">
                                    {editEntryId ? "Save" : "Add"}
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                              <div className="md:col-span-1 lg:col-start-3">
                                <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Amount (₹)</label>
                                <div className="flex gap-2">
                                  <input type="number" min="0" value={newEntry.amount === 0 ? "" : newEntry.amount} onChange={e => setNewEntry(p => ({ ...p, amount: Number(e.target.value) }))} placeholder="0"
                                    className="flex-1 rounded-xl px-3 py-2.5 text-xs glass-input transition-all placeholder:text-slate-600" />
                                  <button onClick={saveDayEntry}
                                    className="px-5 py-2 rounded-xl text-xs mono uppercase tracking-widest text-white bg-violet-600 hover:bg-violet-500 transition-all shadow-lg shadow-violet-500/20 whitespace-nowrap font-medium">
                                    {editEntryId ? "Save" : "Add"}
                                  </button>
                                </div>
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
                    className="mb-6 p-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-4 glass-panel border-amber-500/20 bg-amber-500/5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-400">
                        <AlertTriangle size={20} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-amber-100">6-Month Cleanup Due</h4>
                        <p className="text-xs text-amber-500/70">Data from {batchCleanup.start} to {batchCleanup.end} ({batchCleanup.count} entries) is ready for archival.</p>
                      </div>
                    </div>
                    <button 
                      onClick={handleBatchCleanup}
                      disabled={isProcessingCleanup}
                      className="flex items-center gap-2 px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs mono uppercase tracking-widest transition-all shadow-md shadow-amber-900/20 disabled:opacity-50">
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
                <div className="rounded-3xl glass-panel overflow-hidden border border-white/5">
                  <div className="flex items-center justify-between px-6 py-5 border-b border-white/5 bg-gradient-to-r from-violet-500/10 via-transparent to-transparent">
                    <h2 className="font-semibold text-slate-100 text-lg flex items-center gap-3">
                      <span className="w-1.5 h-6 bg-violet-500 rounded-full shadow-[0_0_10px_rgba(139,92,246,0.6)]" />
                      Financial Entries
                    </h2>
                    <span className="text-[10px] mono text-violet-300/70 bg-violet-500/10 px-3 py-1 rounded-full border border-violet-500/20">{filteredEntries.length} entries</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left whitespace-nowrap md:whitespace-normal">
                    <thead>
                      <tr className="bg-violet-500/5 border-b border-white/5">
                        {["Date", "Type", "Category", "Description", "Buy/Sell Rate", "Amount", ""].map(h => (
                          <th key={h} className="px-6 py-4 text-[10px] mono uppercase tracking-widest text-slate-400 font-normal">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredEntries.map(e => (
                        <tr key={e.id} className="entry-row hover:bg-white/[0.02] transition-colors group cursor-pointer">
                          <td className="px-6 py-5 text-xs mono text-slate-400">{e.date}</td>
                          <td className="px-6 py-5">
                            <span className={`text-[9px] mono uppercase tracking-widest px-3 py-1 rounded-md font-medium border ${e.type === "income" ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-rose-500/10 border-rose-500/20 text-rose-400"}`}>
                              {e.type}
                            </span>
                          </td>
                          <td className="px-6 py-5 text-sm font-medium text-slate-200">{e.category}</td>
                          <td className="px-6 py-5 text-xs text-slate-400">{e.description || <span className="text-slate-600">—</span>}</td>
                          <td className="px-6 py-5">
                            {e.type === "income" && (e.buying_rate || e.selling_rate) ? (
                      <div className="flex flex-col gap-1 text-xs mono">
                                <span className="text-slate-400">Buy: <span className="text-slate-300">{e.buying_rate ? fmt(e.buying_rate) : "—"}</span></span>
                                <span className="text-slate-400">Sell: <span className="text-slate-300">{e.selling_rate ? fmt(e.selling_rate) : "—"}</span></span>
                              </div>
                            ) : <span className="text-slate-600">—</span>}
                          </td>
                          <td className="px-6 py-5">
                            <span className={`text-base font-medium ${e.type === "income" ? "text-emerald-400" : "text-rose-400"}`}>
                              {e.type === "income" ? "+" : "-"}{fmt(e.amount)}
                            </span>
                          </td>
                          <td className="px-6 py-5">
                            <div className="entry-actions flex items-center gap-1.5 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => startEditEntry(e)} className="p-2 text-slate-400 hover:text-violet-400 hover:bg-violet-500/10 rounded-xl transition-all"><Edit2 size={14} /></button>
                              <button onClick={() => deleteDayEntry(e.id)} className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all"><Trash2 size={14} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredEntries.length === 0 && (
                        <tr><td colSpan={7} className="py-16 text-center">
                          <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4 border border-white/5">
                            <FileText size={24} className="text-slate-500" />
                          </div>
                          <p className="text-xs mono text-slate-400 uppercase tracking-widest">No entries found</p>
                          <button onClick={() => setShowAddEntry(true)} className="mt-4 text-[10px] mono text-violet-400 uppercase tracking-widest hover:text-violet-300 transition-colors">Add your first entry</button>
                        </td></tr>
                      )}
                    </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ════════════════ SECURITY TAB ════════════════ */}
            {activeTab === "security" && isMaster && (
              <motion.div key="security" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-6">
                    {/* Change Password */}
                    <div className="rounded-3xl glass-panel p-6 border border-white/5">
                      <h3 className="text-base font-semibold text-slate-100 mb-6 flex items-center gap-3">
                        <span className="w-1.5 h-5 bg-violet-500 rounded-full shadow-[0_0_10px_rgba(139,92,246,0.6)]" />
                        Update My Password
                      </h3>
                      <form onSubmit={handleChangeOwnPassword} className="space-y-4">
                        <input type="password" required minLength={6} value={newAdminPassword} onChange={e => setNewAdminPassword(e.target.value)} placeholder="New password (min 6 chars)"
                          className="w-full rounded-2xl px-4 py-3.5 text-sm glass-input transition-all placeholder:text-slate-600" />
                        <button type="submit" className="w-full py-3.5 bg-violet-600 hover:bg-violet-500 text-white text-xs mono uppercase tracking-widest rounded-2xl transition-all duration-300 shadow-lg shadow-violet-500/20 font-medium">
                          Save Password
                        </button>
                      </form>
                    </div>

                    {/* Create Admin */}
                    <div className="rounded-3xl glass-panel p-6 border border-white/5">
                      <h3 className="text-base font-semibold text-slate-100 mb-6 flex items-center gap-3">
                        <span className="w-1.5 h-5 bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(52,211,153,0.5)]" />
                        Create Sub-Admin
                      </h3>
                      <form onSubmit={handleAddAdmin} className="space-y-4">
                        <input type="email" required value={newAdminEmail} onChange={e => setNewAdminEmail(e.target.value)} placeholder="Email address"
                          className="w-full rounded-2xl px-4 py-3.5 text-sm glass-input transition-all placeholder:text-slate-600" />
                        <div className="relative">
                          <input type={showNewPassword ? "text" : "password"} required minLength={6} value={newAdminPassword} onChange={e => setNewAdminPassword(e.target.value)} placeholder="Password"
                            className="w-full rounded-2xl px-4 py-3.5 pr-12 text-sm glass-input transition-all placeholder:text-slate-600" />
                          <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-all">
                            {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                        {newAdminError && <p className="text-xs text-rose-400 mono bg-rose-500/10 border border-rose-500/20 px-4 py-2.5 rounded-xl">{newAdminError}</p>}
                        {newAdminSuccess && <p className="text-xs text-emerald-400 mono bg-emerald-500/10 border border-emerald-500/20 px-4 py-2.5 rounded-xl">{newAdminSuccess}</p>}
                        <button type="submit" disabled={newAdminLoading}
                          className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs mono uppercase tracking-widest rounded-2xl transition-all duration-300 shadow-lg shadow-emerald-500/20 disabled:opacity-40 font-medium">
                          {newAdminLoading ? "Creating..." : "Authorize Admin"}
                        </button>
                      </form>
                    </div>
                  </div>

                  {/* Admin List */}
                  <div className="rounded-3xl glass-panel overflow-hidden border border-white/5">
                    <div className="p-6 border-b border-white/5 bg-gradient-to-r from-violet-500/10 via-transparent to-transparent flex items-center gap-3">
                      <div className="p-2 bg-violet-500/20 rounded-xl border border-violet-500/30">
                        <Users size={16} className="text-violet-400" />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-slate-100">Authorized Personnel</h3>
                        <p className="text-[10px] mono text-slate-400">{adminsList.length} accounts registered</p>
                      </div>
                    </div>
                    {loadingAdmins ? (
                      <div className="p-12 text-center">
                        <div className="w-8 h-8 border-2 border-violet-500/20 border-t-violet-500 rounded-full animate-spin mx-auto mb-4" />
                        <p className="text-[10px] mono text-slate-400 uppercase tracking-widest">Loading personnel...</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-white/5">
                        {adminsList.map(admin => {
                          const isMe = session?.user?.id === admin.id;
                          const isDeactivated = admin.banned_until != null;
                          return (
                            <div key={admin.id} className={`px-6 py-5 flex items-center justify-between transition-colors ${isDeactivated ? "bg-rose-500/5" : "hover:bg-white/[0.02]"}`}>
                              <div className="flex items-center gap-4">
                                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-sm font-semibold ${isDeactivated ? "bg-rose-500/20 text-rose-400 border border-rose-500/30" : "bg-violet-500/20 text-violet-300 border border-violet-500/30"}`}>
                                  {admin.email?.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2 mb-1">
                                    <p className="text-sm font-medium text-slate-200">{admin.email}</p>
                                    {isMe && <span className="text-[8px] mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-md uppercase tracking-wider">You</span>}
                                    {isDeactivated && <span className="text-[8px] mono bg-rose-500/15 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-md uppercase tracking-wider">Revoked</span>}
                                  </div>
                                  <p className="text-[10px] mono text-slate-500">Since {new Date(admin.created_at).toLocaleDateString()}</p>
                                </div>
                              </div>
                              {!isMe && (
                                <div className="flex gap-2">
                                  <button onClick={() => handleDeactivateAdmin(admin.id, isDeactivated)}
                                    className={`text-[9px] mono px-3 py-2 rounded-xl uppercase tracking-widest font-medium transition-all border ${isDeactivated ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20" : "bg-amber-500/10 text-amber-400 border-amber-500/20 hover:bg-amber-500/20"}`}>
                                    {isDeactivated ? "Restore" : "Revoke"}
                                  </button>
                                  <button onClick={() => handleDeleteAdmin(admin.id)} className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all">
                                    <Trash2 size={15} />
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

      {/* ── Logout Confirmation Modal ── */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-4"
            style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)" }}
            onClick={e => { if (e.target === e.currentTarget) setShowLogoutConfirm(false); }}>
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 10 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="glass-panel rounded-3xl p-8 max-w-sm w-full shadow-2xl"
              style={{ border: "1px solid rgba(251,113,133,0.2)", boxShadow: "0 25px 60px rgba(0,0,0,0.4)" }}>
              {/* Icon */}
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6"
                style={{ background: "rgba(244,63,94,0.15)", border: "1px solid rgba(244,63,94,0.3)" }}>
                <LogOut size={26} style={{ color: "#fb7185" }} />
              </div>

              {/* Text */}
              <h2 className="text-xl font-semibold text-slate-100 text-center mb-2">Sign Out?</h2>
              <p className="text-sm text-slate-400 text-center mb-8 leading-relaxed">
                You will be signed out of the admin console. Any unsaved changes will be lost.
              </p>

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() => setShowLogoutConfirm(false)}
                  className="flex-1 py-3.5 rounded-2xl text-sm font-medium text-slate-300 transition-all duration-300 hover:text-slate-100"
                  style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
                  Cancel
                </button>
                <button
                  onClick={() => { supabase.auth.signOut(); setShowLogoutConfirm(false); }}
                  className="flex-1 py-3.5 rounded-2xl text-sm font-semibold text-white transition-all duration-300"
                  style={{ background: "linear-gradient(135deg, #e11d48, #be123c)", boxShadow: "0 8px 24px rgba(225,29,72,0.35)" }}>
                  Sign Out
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
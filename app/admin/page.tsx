"use client";

import React, { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase";
import {
  LogOut, Calendar, Clock, Trash2, LayoutDashboard, CheckCircle,
  AlertCircle, Users, ShieldCheck, Eye, EyeOff, Search, ChevronDown,
  ChevronUp, Mail, MapPin, X, Edit2, Check, IndianRupee, TrendingUp,
  TrendingDown, FileText, Filter, Plus, Wallet, BarChart3, ChevronRight,
  Download, AlertTriangle, Sun, Moon, Package, Box, Minus
} from "lucide-react";
import * as XLSX from "xlsx";

// ── Types ─────────────────────────────────────────────────────────────────────
type Tab = "dashboard" | "daysheet" | "inventory" | "security";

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
  stock_item_id?: string;
};

type InventoryItem = {
  id: string;
  name: string;
  quantity: number;
  price: number;
  cost_price?: number;
  category?: string;
  created_at?: string;
};

// ── Constants ─────────────────────────────────────────────────────────────────
const TIME_SLOTS = ["ALL", "10:00 AM", "11:00 AM", "12:00 PM", "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM"];
const INCOME_CATS = ["Service Charge", "Repair Fee", "Parts Sale", "Consultation", "Other Income"];
const EXPENSE_CATS = ["Parts Purchase", "Tools", "Transport", "Rent", "Salaries", "Utilities", "Marketing", "Other Expense"];
const INVENTORY_CATEGORIES = ["All", "RAM", "Storage (SSD/HDD)", "Adapters & Chargers", "Displays / Screens", "Keyboards & Mice", "Cables & Connectors", "Motherboards & CPUs", "General Parts", "Other"];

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
  const [dsFromDate, setDsFromDate] = useState("");
  const [dsToDate, setDsToDate] = useState("");
  const [dsSearch, setDsSearch] = useState("");
  const [dsFilterType, setDsFilterType] = useState<"all" | "income" | "expense">("all");
  const [showAddEntry, setShowAddEntry] = useState(false);
  const [newEntry, setNewEntry] = useState<Partial<DayEntry> & { buying_rate?: number; selling_rate?: number; quantity?: number; entryMode?: "stock" | "manual"; stock_item_id?: string }>({
    type: "income",
    date: today(),
    category: "Service Charge",
    amount: 0,
    description: "",
    quantity: 1,
    entryMode: "manual",
    stock_item_id: ""
  });
  const [editEntryId, setEditEntryId] = useState<string | null>(null);

  // Daysheet Searchable Stock Selector
  const [stockSearchTerm, setStockSearchTerm] = useState("");
  const [stockDropdownOpen, setStockDropdownOpen] = useState(false);

  // Inventory / Stock State
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [invSearch, setInvSearch] = useState("");
  const [invCategoryFilter, setInvCategoryFilter] = useState("All");
  const [invStockFilter, setInvStockFilter] = useState<"all" | "low" | "out">("all");
  const [showAddInv, setShowAddInv] = useState(false);
  const [editInvId, setEditInvId] = useState<string | null>(null);
  const [newInvItem, setNewInvItem] = useState<Partial<InventoryItem>>({
    name: "",
    quantity: 1,
    price: undefined,
    cost_price: undefined,
    category: "General Parts"
  });

  // Custom Category State
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategoryInput, setCustomCategoryInput] = useState("");

  // Daily Low Stock Alert Banner (Shown ONCE per day when stock <= 1)
  const [showDailyLowStockAlert, setShowDailyLowStockAlert] = useState(false);

  // UI state
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [paymentDue, setPaymentDue] = useState<{ active: boolean; amount: number } | null>(null);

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
  const applyVerifiedSession = async (s: any) => {
    setSession(s);
    if (!s) {
      setPaymentDue(null);
      setLoadingAuth(false);
      return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    const due = user?.email !== "admin@pcfix.com" ? user?.app_metadata?.payment_due : null;
    if (due?.active && Number(due.amount) > 0) {
      setPaymentDue({ active: true, amount: Number(due.amount) });
      setLoadingAuth(false);
      return;
    }
    setPaymentDue(null);
    setLoadingAuth(false);
    fetchData();
    fetchDaysheet();
    fetchInventory();
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      applyVerifiedSession(session);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => {
      applyVerifiedSession(s);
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
  };

  // ── Fetch Inventory & Daily Low Stock Check ─────────────────────────────────
  const fetchInventory = async () => {
    let items: InventoryItem[] = [];
    try {
      const { data, error } = await supabase.from("inventory").select("*").order("name", { ascending: true });
      if (error) {
        console.warn("Supabase inventory error, fallback to local:", error);
        const local = localStorage.getItem("pcfix_inventory");
        if (local) items = JSON.parse(local);
      } else {
        items = data || [];
        localStorage.setItem("pcfix_inventory", JSON.stringify(items));
      }
    } catch (e) {
      const local = localStorage.getItem("pcfix_inventory");
      if (local) items = JSON.parse(local);
    }

    setInventory(items);

    // Check Daily Low Stock Warning (Items with quantity <= 1)
    const lowItems = items.filter(i => i.quantity <= 1);
    if (lowItems.length > 0) {
      const lastWarned = localStorage.getItem("pcfix_low_stock_warned_date");
      const todayStr = today();
      if (lastWarned !== todayStr) {
        setShowDailyLowStockAlert(true);
      }
    }
  };

  const dismissDailyLowStockAlert = () => {
    setShowDailyLowStockAlert(false);
    localStorage.setItem("pcfix_low_stock_warned_date", today());
  };

  const handleExportExcel = () => {
    if (filteredEntries.length === 0) return;
    const rows = [...filteredEntries].reverse().map(e => ({
      Date: e.date,
      Type: e.type.toUpperCase(),
      Category: e.category,
      Description: e.description,
      "Buy Rate": e.buying_rate || 0,
      "Sell Rate": e.selling_rate || 0,
      Quantity: e.quantity || 1,
      Amount: e.amount,
      "Created At": new Date(e.created_at).toLocaleString()
    }));
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Daysheet");
    const label = dsFromDate && dsToDate
      ? `${dsFromDate}_to_${dsToDate}`
      : dsFromDate
        ? `from_${dsFromDate}`
        : dsToDate
          ? `to_${dsToDate}`
          : dsFilterMonth || "All";
    XLSX.writeFile(workbook, `Daysheet_${label}.xlsx`);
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

  const handlePaymentLock = async (id: string, isLocked: boolean) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    let payload: any = { id, payment_due: null };
    if (!isLocked) {
      const input = prompt("Enter payment due amount (₹):");
      if (input === null) return;
      const amount = Number(input.trim());
      if (!Number.isFinite(amount) || amount <= 0) return alert("Enter a valid positive amount.");
      payload = { id, payment_due: { active: true, amount } };
    } else if (!confirm("Clear payment warning and unlock this user?")) {
      return;
    }
    const res = await fetch("/api/admin/users", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) return alert(data.error || "Failed to update payment lock.");
    fetchAdmins(session.access_token);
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

        // Deduct quantity from inventory stock if entry is from stock dropdown
        if (newEntry.type === "income" && (newEntry.entryMode === "stock" || newEntry.stock_item_id)) {
          const itemToDeduct = inventory.find(i => i.id === newEntry.stock_item_id || i.name.toLowerCase() === (newEntry.description || "").toLowerCase());
          if (itemToDeduct) {
            const deductQty = newEntry.quantity || 1;
            const updatedQty = Math.max(0, itemToDeduct.quantity - deductQty);
            
            try {
              await supabase.from("inventory").update({ quantity: updatedQty }).eq("id", itemToDeduct.id);
            } catch (err) {
              console.warn("Stock update error:", err);
            }
            
            setInventory(prev => {
              const next = prev.map(i => i.id === itemToDeduct.id ? { ...i, quantity: updatedQty } : i);
              localStorage.setItem("pcfix_inventory", JSON.stringify(next));
              return next;
            });
          }
        }
      }
      setNewEntry({ type: "income", date: today(), category: "Service Charge", amount: 0, description: "", quantity: 1, entryMode: "manual", stock_item_id: "" });
      setStockSearchTerm("");
      setStockDropdownOpen(false);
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
    setNewEntry({ type: e.type, date: e.date, category: e.category, description: e.description, amount: e.amount, buying_rate: e.buying_rate, selling_rate: e.selling_rate, quantity: e.quantity || 1, entryMode: "manual" });
    setShowAddEntry(true);
  };

  // ── Inventory Actions ────────────────────────────────────────────────────────
  const saveInventoryItem = async () => {
    if (!newInvItem.name || newInvItem.price === undefined || newInvItem.quantity === undefined) {
      alert("Please fill in item name, quantity, and selling price.");
      return;
    }

    const finalCategory = isCustomCategory
      ? (customCategoryInput.trim() || "Other")
      : (newInvItem.category || "General Parts");

    const payload = {
      name: newInvItem.name.trim(),
      quantity: Number(newInvItem.quantity),
      price: Number(newInvItem.price),
      cost_price: Number(newInvItem.cost_price || 0),
      category: finalCategory
    };

    try {
      if (editInvId) {
        const { error } = await supabase.from("inventory").update(payload).eq("id", editInvId);
        if (error) {
          setInventory(prev => {
            const next = prev.map(i => i.id === editInvId ? { ...i, ...payload } : i);
            localStorage.setItem("pcfix_inventory", JSON.stringify(next));
            return next;
          });
        }
      } else {
        const { data, error } = await supabase.from("inventory").insert([payload]).select();
        if (error || !data || data.length === 0) {
          const newItem: InventoryItem = { id: "inv_" + Date.now(), ...payload };
          setInventory(prev => {
            const next = [...prev, newItem];
            localStorage.setItem("pcfix_inventory", JSON.stringify(next));
            return next;
          });
        }
      }
      setNewInvItem({ name: "", quantity: 1, price: undefined, cost_price: undefined, category: "General Parts" });
      setIsCustomCategory(false);
      setCustomCategoryInput("");
      setShowAddInv(false);
      setEditInvId(null);
      fetchInventory();
    } catch (e: any) {
      console.error("Inventory save error:", e);
    }
  };

  const startEditInventory = (item: InventoryItem) => {
    setEditInvId(item.id);
    const isStandardCat = INVENTORY_CATEGORIES.includes(item.category || "");
    if (isStandardCat && item.category !== "Other") {
      setIsCustomCategory(false);
      setCustomCategoryInput("");
      setNewInvItem({
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        cost_price: item.cost_price || undefined,
        category: item.category || "General Parts"
      });
    } else {
      setIsCustomCategory(true);
      setCustomCategoryInput(item.category || "");
      setNewInvItem({
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        cost_price: item.cost_price || undefined,
        category: "Other"
      });
    }
    setShowAddInv(true);
  };

  const deleteInventoryItem = async (id: string) => {
    if (!confirm("Delete this product from inventory?")) return;
    try {
      await supabase.from("inventory").delete().eq("id", id);
    } catch (e) {
      console.error(e);
    }
    setInventory(prev => {
      const next = prev.filter(i => i.id !== id);
      localStorage.setItem("pcfix_inventory", JSON.stringify(next));
      return next;
    });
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
    if (dsFromDate || dsToDate) {
      if (dsFromDate) entries = entries.filter(e => e.date >= dsFromDate);
      if (dsToDate) entries = entries.filter(e => e.date <= dsToDate);
    } else if (dsFilterMonth) {
      entries = entries.filter(e => e.date.startsWith(dsFilterMonth));
    }
    if (dsFilterType !== "all") entries = entries.filter(e => e.type === dsFilterType);
    if (dsSearch) entries = entries.filter(e => e.description.toLowerCase().includes(dsSearch.toLowerCase()) || e.category.toLowerCase().includes(dsSearch.toLowerCase()));
    return entries;
  }, [dayEntries, dsFromDate, dsToDate, dsFilterMonth, dsFilterType, dsSearch]);

  const dsStats = useMemo(() => {
    const income = filteredEntries.filter(e => e.type === "income").reduce((s, e) => s + e.amount, 0);
    const expense = filteredEntries.filter(e => e.type === "expense").reduce((s, e) => s + e.amount, 0);
    return { income, expense, profit: income - expense };
  }, [filteredEntries]);

  const invStats = useMemo(() => {
    const totalProducts = inventory.length;
    const totalUnits = inventory.reduce((s, i) => s + (i.quantity || 0), 0);
    const lowStockCount = inventory.filter(i => i.quantity <= 2).length;
    const totalValuation = inventory.reduce((s, i) => s + ((i.quantity || 0) * (i.price || 0)), 0);
    return { totalProducts, totalUnits, lowStockCount, totalValuation };
  }, [inventory]);

  const filteredInventory = useMemo(() => {
    return inventory.filter(item => {
      const matchCategory = invCategoryFilter === "All" || item.category === invCategoryFilter;
      const matchSearch = !invSearch || item.name.toLowerCase().includes(invSearch.toLowerCase());
      const matchStock = invStockFilter === "all"
        ? true
        : invStockFilter === "low"
          ? item.quantity > 0 && item.quantity <= 2
          : item.quantity === 0;
      return matchCategory && matchSearch && matchStock;
    });
  }, [inventory, invCategoryFilter, invSearch, invStockFilter]);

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

  // ── PAYMENT LOCK SCREEN ──────────────────────────────────────────────────────
  const isMaster = session?.user?.email === "admin@pcfix.com";

  if (!isMaster && paymentDue?.active) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-6 text-slate-200">
        <div className="w-full max-w-md rounded-3xl border border-amber-500/20 bg-slate-900/70 backdrop-blur-xl p-8 text-center shadow-2xl">
          <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <AlertTriangle size={28} />
          </div>
          <h1 className="text-xl font-bold text-slate-100 mb-2">Payment Pending</h1>
          <p className="text-sm text-slate-400 mb-6">
            Access to the admin panel is temporarily locked until the pending payment is completed.
          </p>
          <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 py-4 px-5 mb-6">
            <p className="text-[10px] uppercase tracking-widest text-amber-300/80 mb-1">Amount Due</p>
            <p className="text-3xl font-bold text-amber-300">{fmt(paymentDue.amount)}</p>
          </div>
          <p className="text-xs text-slate-500 mb-6">
            Contact the administrator to complete payment and restore access.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => applyVerifiedSession(session)}
              className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium uppercase tracking-wider transition-all"
            >
              Check Status
            </button>
            <button
              onClick={() => supabase.auth.signOut()}
              className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-medium uppercase tracking-wider transition-all"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── MAIN DASHBOARD ────────────────────────────────────────────────────────────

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
            { id: "inventory", icon: Package, label: "Stock" },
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
              {activeTab === "dashboard" ? "Dashboard Overview" : activeTab === "daysheet" ? "Finance Daysheet" : activeTab === "inventory" ? "Stock & Inventory" : "Security Protocol"}
            </h1>
            <p className="text-xs text-slate-400 mono mt-1 font-light">
              {activeTab === "dashboard" ? `Tracking ${stats.total} total operations` : activeTab === "daysheet" ? "Real-time revenue & expense monitor" : activeTab === "inventory" ? "Track products, stock counts, & prices" : "Master access control & auditing"}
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

          {/* 🚨 Daily Low Stock Warning Banner (Shown ONCE per day when stock <= 1) */}
          <AnimatePresence>
            {showDailyLowStockAlert && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="mb-6 p-4 rounded-2xl border flex items-center justify-between gap-4 glass-panel border-amber-500/30 bg-amber-500/10 shadow-lg shadow-amber-500/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-400 flex-shrink-0">
                    <AlertTriangle size={20} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-amber-100 flex items-center gap-2">
                      Daily Low Stock Alert 🚨
                      <span className="text-[10px] mono bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded border border-amber-500/30">Action Required</span>
                    </h4>
                    <p className="text-xs text-amber-200/80 mt-0.5">
                      {inventory.filter(i => i.quantity <= 1).map(i => `${i.name} (${i.quantity === 0 ? "Out of stock" : "Only 1 left"})`).join(", ")}
                    </p>
                  </div>
                </div>
                <button
                  onClick={dismissDailyLowStockAlert}
                  className="px-4 py-2 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 rounded-xl text-xs mono uppercase tracking-wider transition-all whitespace-nowrap"
                >
                  Got it ✕
                </button>
              </motion.div>
            )}
          </AnimatePresence>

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
                    <div className="p-6 border-b border-white/5 bg-gradient-to-r from-violet-500/10 via-transparent to-transparent flex items-center justify-between">
                      <h2 className="font-semibold text-slate-100 text-lg flex items-center gap-3">
                        <span className="w-1.5 h-6 bg-violet-500 rounded-full shadow-[0_0_10px_rgba(139,92,246,0.6)]" />
                        Service Queue
                      </h2>
                      <span className="text-[10px] mono text-slate-400 bg-white/5 px-3 py-1 rounded-full">{filteredBookings.length} records</span>
                    </div>

                    {/* Filters */}
                    <div className="p-4 border-b border-white/5 bg-slate-900/30 flex flex-wrap gap-3 items-center">
                      <div className="relative flex-1 min-w-[140px]">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input type="text" placeholder="Search name/phone..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 text-xs rounded-xl glass-input transition-all" />
                      </div>
                      <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                        className="px-3 py-2 text-xs rounded-xl glass-input transition-all cursor-pointer">
                        <option value="All" className="bg-slate-900">All Status</option>
                        {Object.keys(STATUS_COLORS).map(s => <option key={s} value={s} className="bg-slate-900">{s}</option>)}
                      </select>
                      <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)}
                        className="px-3 py-2 text-xs rounded-xl glass-input transition-all cursor-pointer" />
                      {filterDate && <button onClick={() => setFilterDate("")} className="text-slate-400 hover:text-white text-xs mono">Clear Date</button>}
                    </div>

                    <div className="divide-y divide-white/5 max-h-[600px] overflow-y-auto">
                      {filteredBookings.map(b => {
                        const sc = STATUS_COLORS[b.status] || STATUS_COLORS["Pending"];
                        const isExpanded = expandedBookingId === b.id;
                        return (
                          <div key={b.id} className="p-4 md:p-5 hover:bg-white/[0.02] transition-colors">
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1 cursor-pointer" onClick={() => setExpandedBookingId(isExpanded ? null : b.id)}>
                                <div className="flex items-center gap-2 flex-wrap mb-1">
                                  <span className="font-medium text-slate-200 text-sm">{b.full_name}</span>
                                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-medium ${sc.bg} ${sc.text}`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                                    {b.status}
                                  </span>
                                </div>
                                <p className="text-xs text-violet-400 font-medium">{b.service_needed}</p>
                                <div className="flex items-center gap-4 mt-2 text-[11px] text-slate-400 mono font-light flex-wrap">
                                  <span className="flex items-center gap-1"><Calendar size={12} />{b.preferred_date}</span>
                                  <span className="flex items-center gap-1"><Clock size={12} />{b.preferred_time_slot}</span>
                                  <span>{b.phone_number}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <button onClick={() => handleWhatsApp(b)} className="p-2 text-emerald-400 hover:bg-emerald-500/10 rounded-xl transition-all" title="WhatsApp">
                                  <Mail size={16} />
                                </button>
                                <button onClick={() => deleteBooking(b.id)} className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all" title="Delete">
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </div>

                            {/* Expanded details & Status picker */}
                            {isExpanded && (
                              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-4 pt-4 border-t border-white/5 space-y-3">
                                {b.notes && <p className="text-xs text-slate-400 bg-white/5 p-3 rounded-xl"><strong className="text-slate-300">Notes:</strong> {b.notes}</p>}
                                <div className="flex items-center gap-2 flex-wrap pt-2">
                                  <span className="text-[10px] mono uppercase text-slate-400 mr-2">Update Status:</span>
                                  {Object.keys(STATUS_COLORS).map(st => (
                                    <button key={st} onClick={() => updateStatus(b.id, st)}
                                      className={`px-3 py-1 rounded-xl text-[10px] mono transition-all ${b.status === st ? "bg-violet-600 text-white font-medium shadow-md shadow-violet-500/20" : "bg-white/5 text-slate-400 hover:text-slate-200 hover:bg-white/10"}`}>
                                      {st}
                                    </button>
                                  ))}
                                </div>
                              </motion.div>
                            )}
                          </div>
                        );
                      })}
                      {filteredBookings.length === 0 && (
                        <div className="p-12 text-center text-slate-500 text-xs mono">No matching bookings found</div>
                      )}
                    </div>
                  </div>

                  {/* Restrict Slots Panel */}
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
                      <input type="month" value={dsFilterMonth} onChange={e => { setDsFilterMonth(e.target.value); if (e.target.value) { setDsFromDate(""); setDsToDate(""); } }}
                        className="px-4 py-2.5 text-xs rounded-2xl glass-input transition-all cursor-pointer min-w-[130px]" />
                      {dsFilterMonth && <button onClick={() => setDsFilterMonth("")} className="absolute -right-2 -top-2 w-5 h-5 bg-rose-500 hover:bg-rose-400 rounded-full text-white flex items-center justify-center shadow-lg transition-all" title="Clear Month Filter"><X size={10} /></button>}
                    </div>

                    <div className="relative flex items-center gap-2">
                      <input type="date" aria-label="From date" title="From Date" value={dsFromDate} max={dsToDate || undefined}
                        onChange={e => { setDsFromDate(e.target.value); if (e.target.value) setDsFilterMonth(""); }}
                        className="px-3 py-2.5 text-xs rounded-2xl glass-input transition-all cursor-pointer min-w-[125px]" />
                      <span className="text-[10px] mono uppercase text-slate-500">to</span>
                      <input type="date" aria-label="To date" title="To Date" value={dsToDate} min={dsFromDate || undefined}
                        onChange={e => { setDsToDate(e.target.value); if (e.target.value) setDsFilterMonth(""); }}
                        className="px-3 py-2.5 text-xs rounded-2xl glass-input transition-all cursor-pointer min-w-[125px]" />
                      {(dsFromDate || dsToDate) && <button onClick={() => { setDsFromDate(""); setDsToDate(""); }} className="w-5 h-5 bg-rose-500 hover:bg-rose-400 rounded-full text-white flex items-center justify-center shadow-lg transition-all flex-shrink-0" title="Clear Date Range"><X size={10} /></button>}
                    </div>

                    <div className="relative flex-1 min-w-[160px]">
                      <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      <input type="text" placeholder="Search entries…" value={dsSearch} onChange={e => setDsSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 text-xs rounded-2xl glass-input transition-all" />
                    </div>

                    <button onClick={handleExportExcel} disabled={filteredEntries.length === 0}
                      className="flex items-center gap-2 px-5 py-3 rounded-2xl text-[10px] font-medium mono uppercase tracking-widest text-white transition-all duration-300 bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/40 hover:-translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0">
                      <Download size={14} /> Export Excel
                    </button>

                    <button onClick={() => { setShowAddEntry(true); setEditEntryId(null); setNewEntry({ type: "income", date: today(), category: "Service Charge", amount: 0, description: "", quantity: 1, entryMode: "manual", stock_item_id: "" }); setStockSearchTerm(""); setStockDropdownOpen(false); }}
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

                          {/* Item Source Mode (Stock Dropdown vs Custom Manual Entry) */}
                          {newEntry.type === "income" && !editEntryId && (
                            <div className="p-3 rounded-2xl bg-white/5 border border-white/5 flex flex-col sm:flex-row items-center gap-3">
                              <span className="text-[10px] mono uppercase tracking-widest text-slate-400 font-medium">Select Source:</span>
                              <div className="flex gap-2 w-full sm:w-auto flex-1">
                                <button
                                  type="button"
                                  onClick={() => setNewEntry(p => ({ ...p, entryMode: "manual", stock_item_id: "", description: "" }))}
                                  className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-[10px] mono uppercase tracking-wider border font-medium transition-all ${newEntry.entryMode !== "stock" ? "bg-violet-600 border-violet-600 text-white shadow-md" : "border-white/10 text-slate-400 hover:bg-white/5"}`}
                                >
                                  ✍️ Custom Service / Manual
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setNewEntry(p => ({ ...p, entryMode: "stock", category: "Parts Sale" }))}
                                  className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-[10px] mono uppercase tracking-wider border font-medium transition-all ${newEntry.entryMode === "stock" ? "bg-emerald-600 border-emerald-600 text-white shadow-md" : "border-white/10 text-slate-400 hover:bg-white/5"}`}
                                >
                                  📦 Select From Stock Dropdown
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Searchable Stock Product Selector Field */}
                          {newEntry.type === "income" && newEntry.entryMode === "stock" && (
                            <div className="p-4 rounded-2xl glass-panel border border-emerald-500/20 bg-emerald-500/5 relative">
                              <label className="text-[10px] mono uppercase tracking-widest text-emerald-400 font-semibold block mb-2">Search & Choose Stock Product</label>
                              
                              <div className="relative">
                                <div className="relative">
                                  <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-400/70 pointer-events-none" />
                                  <input
                                    type="text"
                                    placeholder="Type product name to search (e.g. RAM, Charger)..."
                                    value={stockSearchTerm}
                                    onChange={e => {
                                      setStockSearchTerm(e.target.value);
                                      setStockDropdownOpen(true);
                                    }}
                                    onFocus={() => setStockDropdownOpen(true)}
                                    className="w-full pl-9 pr-8 py-3 text-xs glass-input rounded-xl focus:border-emerald-500/50"
                                  />
                                  {stockSearchTerm && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setStockSearchTerm("");
                                        setNewEntry(p => ({ ...p, stock_item_id: "", description: "" }));
                                      }}
                                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs"
                                    >
                                      ✕
                                    </button>
                                  )}
                                </div>

                                {/* Floating Searchable Dropdown Results */}
                                {stockDropdownOpen && (
                                  <div className="absolute top-full left-0 w-full mt-2 z-50 rounded-2xl glass-panel border border-white/10 bg-slate-900/95 shadow-2xl max-h-60 overflow-y-auto divide-y divide-white/5">
                                    {inventory
                                      .filter(item => !stockSearchTerm || item.name.toLowerCase().includes(stockSearchTerm.toLowerCase()) || (item.category && item.category.toLowerCase().includes(stockSearchTerm.toLowerCase())))
                                      .map(item => (
                                        <div
                                          key={item.id}
                                          onClick={() => {
                                            if (item.quantity <= 0) return;
                                            const qty = newEntry.quantity || 1;
                                            const br = item.cost_price || 0;
                                            const sr = item.price || 0;
                                            const amt = sr > 0 ? Math.max(0, (sr - br) * qty) : 0;
                                            setNewEntry(p => ({
                                              ...p,
                                              stock_item_id: item.id,
                                              description: item.name,
                                              category: "Parts Sale",
                                              buying_rate: br,
                                              selling_rate: sr,
                                              amount: amt
                                            }));
                                            setStockSearchTerm(item.name);
                                            setStockDropdownOpen(false);
                                          }}
                                          className={`p-3 text-xs flex items-center justify-between transition-colors cursor-pointer ${item.quantity <= 0 ? "opacity-40 cursor-not-allowed bg-rose-500/5" : "hover:bg-violet-500/10 text-slate-200"}`}
                                        >
                                          <div>
                                            <span className="font-semibold block text-slate-100">{item.name}</span>
                                            <span className="text-[10px] mono text-slate-400">{item.category || "General"}</span>
                                          </div>
                                          <div className="text-right mono">
                                            <span className="text-emerald-400 font-bold block">{fmt(item.price)}</span>
                                            <span className={`text-[10px] ${item.quantity <= 0 ? "text-rose-400 font-bold" : item.quantity === 1 ? "text-amber-400 font-bold" : "text-slate-400"}`}>
                                              {item.quantity <= 0 ? "OUT OF STOCK" : `Stock: ${item.quantity}`}
                                            </span>
                                          </div>
                                        </div>
                                      ))}
                                    {inventory.filter(item => !stockSearchTerm || item.name.toLowerCase().includes(stockSearchTerm.toLowerCase())).length === 0 && (
                                      <div className="p-4 text-center text-xs mono text-slate-500">No matching stock products found</div>
                                    )}
                                  </div>
                                )}
                              </div>

                              {newEntry.stock_item_id && (() => {
                                const item = inventory.find(i => i.id === newEntry.stock_item_id);
                                if (!item) return null;
                                const isExceeded = (newEntry.quantity || 1) > item.quantity;
                                return (
                                  <div className="mt-3 p-2.5 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between text-xs mono flex-wrap gap-2">
                                    <span className="text-slate-300">Selected Product: <strong className="text-emerald-400">{item.name}</strong> (Available: <span className="text-white">{item.quantity} units</span>)</span>
                                    {isExceeded && (
                                      <span className="text-rose-400 bg-rose-500/10 px-2.5 py-1 rounded border border-rose-500/20 text-[10px] font-semibold">
                                        ⚠️ Warning: Quantity exceeds available stock ({item.quantity})!
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                          )}

                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div>
                              <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Type</label>
                              <div className="flex gap-2">
                                {(["income", "expense"] as const).map(t => (
                                  <button key={t} type="button" onClick={() => setNewEntry(p => ({ ...p, type: t, category: t === "income" ? "Service Charge" : "Parts Purchase", entryMode: "manual", stock_item_id: "" }))}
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
                              <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Description / Item</label>
                              <input type="text" value={newEntry.description} onChange={e => setNewEntry(p => ({ ...p, description: e.target.value }))} placeholder="Item name or service notes"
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
                                <label className="text-[10px] mono uppercase tracking-widest text-emerald-400 font-semibold block mb-2">Total Profit (₹)</label>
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

            {/* ════════════════ INVENTORY / STOCK TAB ════════════════ */}
            {activeTab === "inventory" && (
              <motion.div key="inventory" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                {/* Stats Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 mb-8">
                  <div className="rounded-3xl p-5 md:p-6 glass-panel relative overflow-hidden group hover:-translate-y-1 transition-all duration-300 shadow-lg shadow-violet-500/10 border border-violet-500/20">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-violet-500/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
                    <p className="text-[10px] md:text-[11px] mono uppercase tracking-widest mb-2 font-medium text-violet-400">Total Products</p>
                    <p className="text-3xl md:text-5xl font-light text-slate-100">{invStats.totalProducts}</p>
                  </div>
                  <div className="rounded-3xl p-5 md:p-6 glass-panel relative overflow-hidden group hover:-translate-y-1 transition-all duration-300 shadow-lg shadow-emerald-500/10 border border-emerald-500/20">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
                    <p className="text-[10px] md:text-[11px] mono uppercase tracking-widest mb-2 font-medium text-emerald-400">In-Stock Units</p>
                    <p className="text-3xl md:text-5xl font-light text-slate-100">{invStats.totalUnits}</p>
                  </div>
                  <div className="rounded-3xl p-5 md:p-6 glass-panel relative overflow-hidden group hover:-translate-y-1 transition-all duration-300 shadow-lg shadow-amber-500/10 border border-amber-500/20">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
                    <p className="text-[10px] md:text-[11px] mono uppercase tracking-widest mb-2 font-medium text-amber-400">Low Stock Alert</p>
                    <p className="text-3xl md:text-5xl font-light text-slate-100">{invStats.lowStockCount}</p>
                  </div>
                  <div className="rounded-3xl p-5 md:p-6 glass-panel relative overflow-hidden group hover:-translate-y-1 transition-all duration-300 shadow-lg shadow-sky-500/10 border border-sky-500/20">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
                    <p className="text-[10px] md:text-[11px] mono uppercase tracking-widest mb-2 font-medium text-sky-400">Stock Valuation</p>
                    <p className="text-2xl md:text-3xl font-light text-slate-100 mt-2">{fmt(invStats.totalValuation)}</p>
                  </div>
                </div>

                {/* Filter & Actions Bar */}
                <div className="rounded-3xl glass-panel p-5 mb-6 border border-white/5 bg-slate-900/30">
                  <div className="flex items-center gap-4 flex-wrap">
                    {/* Stock Status Pills */}
                    <div className="flex items-center gap-1 p-1.5 rounded-2xl bg-white/5 border border-white/5">
                      {(["all", "low", "out"] as const).map(s => (
                        <button key={s} onClick={() => setInvStockFilter(s)}
                          className={`px-4 py-2 rounded-xl text-[10px] mono uppercase tracking-wider font-medium transition-all ${invStockFilter === s ? "bg-slate-800 shadow-md border border-white/10 text-violet-400" : "text-slate-500 hover:text-slate-300 hover:bg-white/5"}`}>
                          {s === "all" ? "All Items" : s === "low" ? "Low Stock (≤2)" : "Out of Stock"}
                        </button>
                      ))}
                    </div>

                    {/* Category Filter */}
                    <select value={invCategoryFilter} onChange={e => setInvCategoryFilter(e.target.value)}
                      className="px-4 py-2.5 text-xs rounded-2xl glass-input transition-all cursor-pointer min-w-[150px]">
                      {INVENTORY_CATEGORIES.map(c => <option key={c} value={c} className="bg-slate-900 text-white">{c}</option>)}
                    </select>

                    {/* Search */}
                    <div className="relative flex-1 min-w-[160px]">
                      <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      <input type="text" placeholder="Search product name..." value={invSearch} onChange={e => setInvSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 text-xs rounded-2xl glass-input transition-all" />
                    </div>

                    <button onClick={() => { setShowAddInv(true); setEditInvId(null); setIsCustomCategory(false); setCustomCategoryInput(""); setNewInvItem({ name: "", quantity: 1, price: undefined, cost_price: undefined, category: "General Parts" }); }}
                      className="flex items-center gap-2 px-5 py-3 rounded-2xl text-[10px] font-medium mono uppercase tracking-widest text-white transition-all duration-300 bg-violet-600 hover:bg-violet-500 shadow-lg shadow-violet-500/20 hover:shadow-violet-500/40 hover:-translate-y-0.5">
                      <Plus size={14} /> Add Product
                    </button>
                  </div>
                </div>

                {/* Add/Edit Product Modal Form */}
                <AnimatePresence>
                  {showAddInv && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                      className="rounded-3xl glass-panel overflow-hidden mb-6 border border-white/5">
                      <div className="p-6 border-b border-white/5 bg-slate-900/30 flex items-center justify-between">
                        <h3 className="text-base font-semibold text-slate-100 flex items-center gap-3">
                          <span className={`w-1.5 h-5 rounded-full shadow-sm ${editInvId ? "bg-amber-400 shadow-amber-500/40" : "bg-violet-400 shadow-violet-500/40"}`} />
                          {editInvId ? "Edit Product" : "New Inventory Product"}
                        </h3>
                        <button onClick={() => { setShowAddInv(false); setEditInvId(null); }} className="p-2 text-slate-400 hover:text-slate-200 hover:bg-white/5 rounded-xl transition-all"><X size={16} /></button>
                      </div>
                      <div className="p-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                          <div className="lg:col-span-2">
                            <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Item Name *</label>
                            <input type="text" required value={newInvItem.name} onChange={e => setNewInvItem(p => ({ ...p, name: e.target.value }))} placeholder="e.g. 8GB DDR4 RAM 3200MHz"
                              className="w-full rounded-xl px-4 py-2.5 text-xs glass-input transition-all" />
                          </div>
                          <div>
                            <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Category</label>
                            <select
                              value={isCustomCategory ? "Other" : (newInvItem.category || "General Parts")}
                              onChange={e => {
                                const val = e.target.value;
                                if (val === "Other") {
                                  setIsCustomCategory(true);
                                  setNewInvItem(p => ({ ...p, category: "Other" }));
                                } else {
                                  setIsCustomCategory(false);
                                  setNewInvItem(p => ({ ...p, category: val }));
                                }
                              }}
                              className="w-full rounded-xl px-4 py-2.5 text-xs glass-input transition-all cursor-pointer">
                              {INVENTORY_CATEGORIES.filter(c => c !== "All").map(c => <option key={c} value={c} className="bg-slate-900 text-white">{c}</option>)}
                            </select>
                            {isCustomCategory && (
                              <input
                                type="text"
                                placeholder="Type custom category name..."
                                value={customCategoryInput}
                                onChange={e => setCustomCategoryInput(e.target.value)}
                                className="w-full rounded-xl px-4 py-2.5 text-xs glass-input transition-all mt-2 placeholder:text-slate-600 border-violet-500/40"
                              />
                            )}
                          </div>
                          <div>
                            <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Stock Quantity *</label>
                            <input
                              type="number"
                              min="0"
                              required
                              value={newInvItem.quantity === undefined ? "" : newInvItem.quantity}
                              onChange={e => {
                                const val = e.target.value;
                                setNewInvItem(p => ({ ...p, quantity: val === "" ? undefined : Number(val) }));
                              }}
                              placeholder="1"
                              className="w-full rounded-xl px-4 py-2.5 text-xs glass-input transition-all"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Selling Price (₹) *</label>
                            <input
                              type="number"
                              min="0"
                              required
                              value={newInvItem.price === undefined ? "" : newInvItem.price}
                              onChange={e => {
                                const val = e.target.value;
                                setNewInvItem(p => ({ ...p, price: val === "" ? undefined : Number(val) }));
                              }}
                              placeholder="1500"
                              className="w-full rounded-xl px-4 py-2.5 text-xs glass-input transition-all"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Cost/Buying Price (₹)</label>
                            <input
                              type="number"
                              min="0"
                              value={newInvItem.cost_price === undefined ? "" : newInvItem.cost_price}
                              onChange={e => {
                                const val = e.target.value;
                                setNewInvItem(p => ({ ...p, cost_price: val === "" ? undefined : Number(val) }));
                              }}
                              placeholder="1000"
                              className="w-full rounded-xl px-4 py-2.5 text-xs glass-input transition-all"
                            />
                          </div>
                          <div className="lg:col-span-5 flex items-center justify-end gap-3 pt-2">
                            <button type="button" onClick={() => { setShowAddInv(false); setEditInvId(null); }} className="px-5 py-2.5 rounded-xl text-xs mono uppercase tracking-widest text-slate-400 hover:text-white bg-white/5 transition-all">
                              Cancel
                            </button>
                            <button type="button" onClick={saveInventoryItem} className="px-6 py-2.5 rounded-xl text-xs mono uppercase tracking-widest text-white bg-violet-600 hover:bg-violet-500 shadow-lg shadow-violet-500/20 font-medium transition-all">
                              {editInvId ? "Save Changes" : "Add to Stock"}
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Mobile Grid Cards / Laptop Table View */}
                <div className="rounded-3xl glass-panel overflow-hidden border border-white/5">
                  <div className="flex items-center justify-between px-6 py-5 border-b border-white/5 bg-gradient-to-r from-violet-500/10 via-transparent to-transparent">
                    <h2 className="font-semibold text-slate-100 text-lg flex items-center gap-3">
                      <span className="w-1.5 h-6 bg-violet-500 rounded-full shadow-[0_0_10px_rgba(139,92,246,0.6)]" />
                      Product Inventory
                    </h2>
                    <span className="text-[10px] mono text-violet-300/70 bg-violet-500/10 px-3 py-1 rounded-full border border-violet-500/20">{filteredInventory.length} items</span>
                  </div>

                  {/* Responsive Cards for Phone */}
                  <div className="block lg:hidden divide-y divide-white/5">
                    {filteredInventory.map(item => {
                      const isLow = item.quantity > 0 && item.quantity <= 2;
                      const isOut = item.quantity === 0;
                      return (
                        <div key={item.id} className="p-5 space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <span className="text-[9px] mono uppercase tracking-widest px-2.5 py-0.5 rounded-md bg-white/5 text-slate-400 border border-white/10">{item.category || "General"}</span>
                              <h3 className="text-base font-semibold text-slate-100 mt-1">{item.name}</h3>
                            </div>
                            <span className={`text-[10px] mono uppercase font-semibold px-3 py-1 rounded-full border ${isOut ? "bg-rose-500/10 border-rose-500/30 text-rose-400" : isLow ? "bg-amber-500/10 border-amber-500/30 text-amber-400" : "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"}`}>
                              {isOut ? "OUT OF STOCK" : isLow ? `LOW: ${item.quantity} LEFT` : `${item.quantity} IN STOCK`}
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-3 pt-2 text-xs mono bg-slate-900/30 p-3 rounded-2xl border border-white/5">
                            <div>
                              <span className="text-slate-500 text-[10px] block">Selling Price</span>
                              <span className="text-emerald-400 font-semibold text-sm">{fmt(item.price)}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 text-[10px] block">Buying / Cost</span>
                              <span className="text-slate-300 font-semibold text-sm">{item.cost_price ? fmt(item.cost_price) : "—"}</span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-2">
                            <div className="text-xs mono text-slate-400">
                              Stock Qty: <strong className="text-white">{item.quantity} units</strong>
                            </div>

                            <div className="flex items-center gap-2">
                              <button onClick={() => startEditInventory(item)} className="flex items-center gap-1 px-3 py-1.5 bg-violet-600/20 text-violet-300 hover:bg-violet-600/30 border border-violet-500/30 rounded-xl text-xs transition-all font-medium">
                                <Edit2 size={13} /> Edit Product
                              </button>
                              <button onClick={() => deleteInventoryItem(item.id)} className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all" title="Delete">
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {filteredInventory.length === 0 && (
                      <div className="p-12 text-center text-slate-500 text-xs mono">No items in stock matching filter</div>
                    )}
                  </div>

                  {/* Laptop / Desktop Table View */}
                  <div className="hidden lg:block overflow-x-auto">
                    <table className="w-full text-left whitespace-nowrap">
                      <thead>
                        <tr className="bg-violet-500/5 border-b border-white/5">
                          {["Product Name", "Category", "Stock Status", "Stock Quantity", "Cost Price", "Selling Price", "Total Stock Value", "Actions"].map(h => (
                            <th key={h} className="px-6 py-4 text-[10px] mono uppercase tracking-widest text-slate-400 font-normal">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {filteredInventory.map(item => {
                          const isLow = item.quantity > 0 && item.quantity <= 2;
                          const isOut = item.quantity === 0;
                          return (
                            <tr key={item.id} className="hover:bg-white/[0.02] transition-colors group">
                              <td className="px-6 py-5">
                                <span className="text-sm font-semibold text-slate-200 block">{item.name}</span>
                              </td>
                              <td className="px-6 py-5">
                                <span className="text-[10px] mono uppercase tracking-widest px-3 py-1 rounded-md bg-white/5 text-slate-300 border border-white/10">{item.category || "General"}</span>
                              </td>
                              <td className="px-6 py-5">
                                <span className={`text-[10px] mono uppercase font-semibold px-3 py-1 rounded-full border ${isOut ? "bg-rose-500/10 border-rose-500/30 text-rose-400" : isLow ? "bg-amber-500/10 border-amber-500/30 text-amber-400" : "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"}`}>
                                  {isOut ? "OUT OF STOCK" : isLow ? `LOW STOCK` : `AVAILABLE`}
                                </span>
                              </td>
                              <td className="px-6 py-5 text-sm mono font-semibold text-slate-100">
                                {item.quantity} units
                              </td>
                              <td className="px-6 py-5 text-xs mono text-slate-400">
                                {item.cost_price ? fmt(item.cost_price) : "—"}
                              </td>
                              <td className="px-6 py-5 text-sm mono font-semibold text-emerald-400">
                                {fmt(item.price)}
                              </td>
                              <td className="px-6 py-5 text-xs mono text-slate-300">
                                {fmt(item.quantity * item.price)}
                              </td>
                              <td className="px-6 py-5">
                                <div className="flex items-center gap-2 justify-end">
                                  <button onClick={() => startEditInventory(item)} className="flex items-center gap-1 px-3 py-1.5 bg-violet-600/20 text-violet-300 hover:bg-violet-600/30 border border-violet-500/30 rounded-xl text-xs transition-all font-medium">
                                    <Edit2 size={13} /> Edit
                                  </button>
                                  <button onClick={() => deleteInventoryItem(item.id)} className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all" title="Delete">
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        {filteredInventory.length === 0 && (
                          <tr><td colSpan={8} className="py-16 text-center">
                            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4 border border-white/5">
                              <Package size={24} className="text-slate-500" />
                            </div>
                            <p className="text-xs mono text-slate-400 uppercase tracking-widest">No products found</p>
                            <button onClick={() => setShowAddInv(true)} className="mt-4 text-[10px] mono text-violet-400 uppercase tracking-widest hover:text-violet-300 transition-colors">Add your first product</button>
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

                    {/* Create New Admin */}
                    <div className="rounded-3xl glass-panel p-6 border border-white/5">
                      <h3 className="text-base font-semibold text-slate-100 mb-6 flex items-center gap-3">
                        <span className="w-1.5 h-5 bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.6)]" />
                        Create Admin Account
                      </h3>
                      <form onSubmit={handleAddAdmin} className="space-y-4">
                        <div>
                          <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">New Admin Email</label>
                          <input type="email" required value={newAdminEmail} onChange={e => setNewAdminEmail(e.target.value)} placeholder="admin2@pcfix.com"
                            className="w-full rounded-2xl px-4 py-3.5 text-sm glass-input transition-all placeholder:text-slate-600" />
                        </div>
                        <div>
                          <label className="text-[10px] mono uppercase tracking-widest text-slate-400 block mb-2">Initial Password</label>
                          <div className="relative">
                            <input type={showNewPassword ? "text" : "password"} required minLength={6} value={newAdminPassword} onChange={e => setNewAdminPassword(e.target.value)} placeholder="••••••••"
                              className="w-full rounded-2xl px-4 py-3.5 text-sm glass-input transition-all placeholder:text-slate-600 pr-12" />
                            <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200">
                              {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                          </div>
                        </div>
                        {newAdminError && <p className="text-xs text-rose-400 mono">{newAdminError}</p>}
                        {newAdminSuccess && <p className="text-xs text-emerald-400 mono">{newAdminSuccess}</p>}
                        <button type="submit" disabled={newAdminLoading} className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs mono uppercase tracking-widest rounded-2xl transition-all duration-300 shadow-lg shadow-emerald-500/20 font-medium disabled:opacity-50">
                          {newAdminLoading ? "Creating..." : "Create Account"}
                        </button>
                      </form>
                    </div>
                  </div>

                  {/* Admin User Management */}
                  <div className="rounded-3xl glass-panel p-6 border border-white/5 h-fit">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-base font-semibold text-slate-100 flex items-center gap-3">
                        <span className="w-1.5 h-5 bg-sky-500 rounded-full shadow-[0_0_10px_rgba(14,165,233,0.6)]" />
                        Admin Privileges
                      </h3>
                      <span className="text-[10px] mono text-slate-400 bg-white/5 px-3 py-1 rounded-full">{adminsList.length} Accounts</span>
                    </div>

                    {loadingAdmins ? (
                      <div className="p-8 text-center text-xs mono text-slate-500">Loading admins list...</div>
                    ) : (
                      <div className="space-y-3">
                        {adminsList.map(a => (
                          <div key={a.id} className="flex items-center justify-between p-4 rounded-2xl border border-white/5 bg-slate-900/30 hover:bg-white/[0.02] transition-all">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400 font-semibold text-xs flex-shrink-0">
                                {a.email.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-slate-200 truncate">{a.email}</p>
                                <span className="text-[9px] mono text-slate-500">{new Date(a.created_at).toLocaleDateString()}</span>
                              </div>
                            </div>
                            {a.email !== "admin@pcfix.com" && (
                              <div className="flex items-center gap-2 flex-wrap justify-end">
                                <button onClick={() => handlePaymentLock(a.id, !!a.app_metadata?.payment_due?.active)}
                                  className={`px-3 py-1.5 rounded-xl text-[10px] mono uppercase font-medium transition-all ${a.app_metadata?.payment_due?.active ? "bg-rose-500/15 text-rose-400 border border-rose-500/30 hover:bg-rose-500/25" : "bg-sky-500/10 text-sky-400 border border-sky-500/20 hover:bg-sky-500/20"}`}>
                                  {a.app_metadata?.payment_due?.active ? `Clear ₹${a.app_metadata.payment_due.amount}` : "Payment Lock"}
                                </button>
                                <button onClick={() => handleDeactivateAdmin(a.id, a.user_metadata?.banned)}
                                  className={`px-3 py-1.5 rounded-xl text-[10px] mono uppercase font-medium transition-all ${a.user_metadata?.banned ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-amber-500/10 text-amber-400 border border-amber-500/20"}`}>
                                  {a.user_metadata?.banned ? "Activate" : "Deactivate"}
                                </button>
                                <button onClick={() => handleDeleteAdmin(a.id)} className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all">
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </main>

      {/* ── Sign Out Confirm Modal ── */}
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
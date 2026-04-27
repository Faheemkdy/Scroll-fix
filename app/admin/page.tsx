"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { LogOut, Calendar, Clock, Trash2, LayoutDashboard, CheckCircle, AlertCircle, Users, UserPlus, ShieldCheck, Eye, EyeOff, Search, ChevronDown, ChevronUp, Mail, MapPin, X, Edit2, Check, MessageSquare } from "lucide-react";

export default function AdminPage() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);

  // Recovery State
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryStep, setRecoveryStep] = useState(1); // 1: Email, 2: OTP/NewPass
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveryOTP, setRecoveryOTP] = useState("");
  const [recoveryNewPassword, setRecoveryNewPassword] = useState("");
  const [recoveryError, setRecoveryError] = useState("");
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [recoverySuccess, setRecoverySuccess] = useState(false);

  // UI State
  const [showSecurity, setShowSecurity] = useState(false);

  const [bookings, setBookings] = useState<any[]>([]);
  const [timeBlocks, setTimeBlocks] = useState<any[]>([]);
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterDate, setFilterDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedBookingId, setExpandedBookingId] = useState<string | null>(null);
  
  const [blockDate, setBlockDate] = useState("");
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [blockReason, setBlockReason] = useState("");

  // Add Admin states
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [newAdminLoading, setNewAdminLoading] = useState(false);
  const [newAdminSuccess, setNewAdminSuccess] = useState("");
  const [newAdminError, setNewAdminError] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [adminsList, setAdminsList] = useState<any[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [editingBookingId, setEditingBookingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editSlot, setEditSlot] = useState("");
  const [editingBlockDate, setEditingBlockDate] = useState<string | null>(null);
  const [editBlockDate, setEditBlockDate] = useState("");
  const [editBlockSlot, setEditBlockSlot] = useState("");
  const [editBlockReason, setEditBlockReason] = useState("");

  const TIME_SLOTS = ["ALL", "10:00 AM", "11:00 AM", "12:00 PM", "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM"];

  useEffect(() => {
    setFilterDate("");

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
      if (session) {
        fetchData();
        fetchAdmins(session.access_token);
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        fetchData();
        fetchAdmins(session.access_token);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const fetchData = async () => {
    // Basic data fetch for all admins
    const today = new Date().toISOString().split('T')[0];
    const { data: bData } = await supabase.from("bookings").select("*").order("created_at", { ascending: false });
    const { data: tData } = await supabase.from("time_blocks")
      .select("*")
      .gte("blocked_date", today) // Only show today and future blocks
      .order("blocked_date", { ascending: true });
    
    setBookings(bData || []);
    setTimeBlocks(tData || []);

    // Only fetch admin list if master admin
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user?.email === 'admin@pcfix.com') {
      fetchAdmins(session.access_token);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) alert(error.message);
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const fetchAdmins = async (token: string) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user?.email !== 'admin@pcfix.com') return;

    setLoadingAdmins(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/admin-users?action=list`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.users) setAdminsList(data.users);
    } catch (e) {
      console.error("Security fetch error:", e);
    } finally {
      setLoadingAdmins(false);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    await supabase.from("bookings").update({ status }).eq("id", id);
    
    const booking = bookings.find(b => b.id === id);
    if (booking) {
      fetch('/api/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'STATUS_UPDATE',
          booking: booking,
          status: status
        })
      }).catch(err => console.error("Failed to send status update email:", err));
    }

    fetchData();
  };

  const handleWhatsApp = (booking: any) => {
    const phone = booking.phone_number.replace(/\D/g, '');
    const name = booking.full_name;
    const service = booking.service_needed;
    const status = booking.status;
    const date = booking.preferred_date;
    const time = booking.preferred_time_slot;
    const token = booking.feedback_token;
    
    // Use the current window location to build the review URL
    const reviewUrl = `${window.location.origin}/review/${token}`;

    let message = `Hi ${name}, this is PCFIX IT Solutions regarding your booking for ${service}. `;

    if (status === 'Pending') {
      message += "We have received your request and will contact you shortly to confirm.";
    } else if (status === 'Confirmed') {
      message += `Your booking is confirmed for ${date} at ${time}.`;
    } else if (status === 'Engineer Assigned') {
      message += "Our engineer has been assigned and will be arriving as scheduled.";
    } else if (status === 'On The Way') {
      message += "Our technician is currently on the way to your location.";
    } else if (status === 'Completed') {
      message += `Your service is successfully completed! We would love to hear your feedback. Please rate us here: ${reviewUrl}`;
    } else if (status === 'Cancelled') {
      message += "Your booking has been cancelled. If you have any questions, feel free to contact us.";
    }

    const whatsappUrl = `https://wa.me/91${phone}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  const updateBookingDate = async (id: string) => {
    if (!editDate) return;
    await supabase.from("bookings").update({ 
      preferred_date: editDate,
      preferred_time_slot: editSlot || bookings.find(b => b.id === id)?.preferred_time_slot 
    }).eq("id", id);
    setEditingBookingId(null);
    fetchData();
  };

  const deleteBooking = async (id: string) => {
    if (confirm("Are you sure you want to delete this booking?")) {
      await supabase.from("bookings").delete().eq("id", id);
      fetchData();
    }
  };

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSlots.length === 0) {
      alert("Please select at least one slot.");
      return;
    }

    if (editingBlockDate) {
      // 1. Remove ALL old blocks for that date
      await supabase.from("time_blocks").delete().eq("blocked_date", editingBlockDate);
      
      // 2. Insert all new selected slots
      const blocksToInsert = selectedSlots.map(slot => ({
        blocked_date: blockDate,
        blocked_time_slot: slot,
        reason: blockReason || "Admin Blocked"
      }));

      const { error } = await supabase.from("time_blocks").insert(blocksToInsert);

      if (error) alert(error.message);
      else {
        setEditingBlockDate(null);
        setBlockDate(""); 
        setSelectedSlots([]); 
        setBlockReason("");
        fetchData();
      }
    } else {
      // Insert new blocks
      const blocksToInsert = selectedSlots.map(slot => ({
        blocked_date: blockDate,
        blocked_time_slot: slot,
        reason: blockReason || "Admin Blocked"
      }));

      const { error } = await supabase.from("time_blocks").insert(blocksToInsert);
      
      if (error) alert(error.message);
      else {
        setBlockDate(""); 
        setSelectedSlots([]); 
        setBlockReason("");
        fetchData();
      }
    }
  };

  const deleteBlock = async (date: string) => {
    if (confirm("Are you sure you want to remove all restrictions for this date?")) {
      await supabase.from("time_blocks").delete().eq("blocked_date", date);
      fetchData();
    }
  };

  const updateBlock = async (id: string) => {
    await supabase.from("time_blocks").update({
      blocked_date: editBlockDate,
      blocked_time_slot: editBlockSlot,
      reason: editBlockReason
    }).eq("id", id);
    setEditingBlockDate(null);
    fetchData();
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewAdminLoading(true);
    setNewAdminError("");
    setNewAdminSuccess("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/create-admin`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({ email: newAdminEmail, password: newAdminPassword }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setNewAdminError(json.error || "Failed to create admin");
      } else {
        setNewAdminSuccess(`✓ Admin created: ${json.user?.email}`);
        setNewAdminEmail("");
        setNewAdminPassword("");
        fetchAdmins(session?.access_token || "");
      }
    } catch {
      setNewAdminError("Network error. Please try again.");
    } finally {
      setNewAdminLoading(false);
    }
  };

  const handleDeleteAdmin = async (adminId: string) => {
    if (!confirm("Are you sure you want to delete this admin account?")) return;
    const { data: { session } } = await supabase.auth.getSession();
    await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/admin-users`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${session?.access_token}` },
      body: JSON.stringify({ id: adminId })
    });
    fetchAdmins(session?.access_token || "");
  };

  const handleDeactivateAdmin = async (adminId: string, isDeactivated: boolean) => {
    if (!confirm(`Are you sure you want to ${isDeactivated ? 'activate' : 'deactivate'} this admin?`)) return;
    const { data: { session } } = await supabase.auth.getSession();
    await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/admin-users?action=deactivate`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${session?.access_token}` },
      body: JSON.stringify({ id: adminId, deactivate: !isDeactivated })
    });
    fetchAdmins(session?.access_token || "");
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newAdminPassword.length < 6) return alert("Password must be at least 6 characters");
    
    const { data: { session } } = await supabase.auth.getSession();
    const userEmail = session?.user?.email;

    const { error } = await supabase.auth.updateUser({ password: newAdminPassword });
    if (error) alert("Error changing password: " + error.message);
    else {
      // Trigger security notification
      try {
        await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/notify-security`, {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session?.access_token}`
          },
          body: JSON.stringify({ 
            type: "PASSWORD_CHANGE",
            email: userEmail,
            timestamp: new Date().toISOString()
          })
        });
      } catch (err) {
        console.warn("Notification trigger failed, but password was updated.");
      }

      alert("Password updated successfully!");
      setNewAdminPassword("");
    }
  };

  const handleSendRecoveryOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryLoading(true);
    setRecoveryError("");
    const { error } = await supabase.auth.resetPasswordForEmail(recoveryEmail);
    if (error) setRecoveryError(error.message);
    else setRecoveryStep(2);
    setRecoveryLoading(false);
  };

  const handleVerifyAndReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryLoading(true);
    setRecoveryError("");
    
    // Note: Supabase's verifyOtp for recovery often handles the session automatically
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email: recoveryEmail,
      token: recoveryOTP,
      type: 'recovery'
    });

    if (verifyError) {
      setRecoveryError(verifyError.message);
      setRecoveryLoading(false);
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: recoveryNewPassword
    });

    if (updateError) setRecoveryError(updateError.message);
    else {
      setRecoverySuccess(true);
      setTimeout(() => {
        setIsRecovering(false);
        setRecoveryStep(1);
        setRecoverySuccess(false);
      }, 3000);
    }
    setRecoveryLoading(false);
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-[#7B2FBE] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-500 font-medium">Loading...</p>
      </div>
    </div>
  );

  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#F8F9FA] relative overflow-hidden">
        {/* Decorative background elements */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-purple-100/50 rounded-full blur-[120px] -mr-64 -mt-64" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-indigo-100/30 rounded-full blur-[120px] -ml-64 -mb-64" />

        <div className="w-full max-w-md relative z-10 px-6">
          <div className="text-center mb-10">
            <div className="inline-block p-4 bg-purple-50 rounded-3xl mb-6 shadow-inner">
              <LayoutDashboard size={32} className="text-[#7B2FBE]" />
            </div>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight">Admin Console</h1>
            <p className="text-gray-400 text-sm font-medium mt-1">
              {isRecovering ? "Security Recovery Protocol" : "Secure Authentication Protocol"}
            </p>
          </div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/80 backdrop-blur-xl rounded-[2rem] border border-white shadow-2xl shadow-purple-100/50 p-10"
          >
            {!isRecovering ? (
              <form onSubmit={handleLogin} className="space-y-6">
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2.5 ml-1">Account Email</label>
                  <input
                    type="email" required value={email} onChange={e => setEmail(e.target.value)}
                    className="w-full bg-gray-50/50 border border-gray-100 rounded-2xl px-5 py-4 text-gray-900 text-sm font-bold focus:outline-none focus:border-[#7B2FBE] focus:bg-white transition-all shadow-inner"
                    placeholder="Enter Email"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2.5 ml-1">Pass-Key</label>
                  <input
                    type="password" required value={password} onChange={e => setPassword(e.target.value)}
                    className="w-full bg-gray-50/50 border border-gray-100 rounded-2xl px-5 py-4 text-gray-900 text-sm font-bold focus:outline-none focus:border-[#7B2FBE] focus:bg-white transition-all shadow-inner"
                    placeholder="••••••••"
                  />
                </div>
                <button
                  type="submit" disabled={loading}
                  className="w-full py-4.5 bg-gray-900 text-white font-black rounded-2xl text-[10px] uppercase tracking-[0.2em] hover:bg-black transition-all hover:shadow-2xl active:scale-[0.98] disabled:opacity-50"
                >
                  {loading ? "Authenticating..." : "Login"}
                </button>
                <div className="text-center">
                  <button 
                    type="button" 
                    onClick={() => setIsRecovering(true)}
                    className="text-[10px] font-black text-[#7B2FBE] uppercase tracking-widest hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-6">
                {recoverySuccess ? (
                  <div className="text-center py-6">
                    <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <CheckCircle className="text-green-500" size={32} />
                    </div>
                    <p className="text-sm font-black text-gray-900 uppercase tracking-widest">Key Updated Successfully</p>
                    <p className="text-[10px] text-gray-400 font-bold mt-2">Redirecting to login...</p>
                  </div>
                ) : recoveryStep === 1 ? (
                  <form onSubmit={handleSendRecoveryOTP} className="space-y-6">
                    <div>
                      <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2.5 ml-1">Recovery Email</label>
                      <input
                        type="email" required value={recoveryEmail} onChange={e => setRecoveryEmail(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-6 py-4 text-sm font-bold focus:outline-none focus:border-[#7B2FBE] transition-all"
                        placeholder="Enter your email"
                      />
                    </div>
                    {recoveryError && <p className="text-[10px] text-red-500 font-black uppercase ml-1">{recoveryError}</p>}
                    <button
                      type="submit" disabled={recoveryLoading}
                      className="w-full py-4.5 bg-[#7B2FBE] text-white font-black rounded-2xl text-[10px] uppercase tracking-[0.2em] hover:bg-[#6a28a5] transition-all hover:shadow-2xl active:scale-[0.98] disabled:opacity-50"
                    >
                      {recoveryLoading ? "Processing..." : "Send Reset Code"}
                    </button>
                    <button 
                      type="button" onClick={() => setIsRecovering(false)}
                      className="w-full text-[10px] font-black text-gray-400 uppercase tracking-widest hover:text-gray-600"
                    >
                      Back to Login
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyAndReset} className="space-y-6">
                    <div className="bg-purple-50 p-4 rounded-2xl border border-purple-100 mb-2">
                      <p className="text-[10px] text-[#7B2FBE] font-black uppercase tracking-widest leading-relaxed">
                        Enter the 6-digit code sent to your email and your new password.
                      </p>
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2.5 ml-1">OTP Code</label>
                      <input
                        type="text" required value={recoveryOTP} onChange={e => setRecoveryOTP(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-6 py-4 text-center text-lg font-black tracking-[0.5em] focus:outline-none focus:border-[#7B2FBE] transition-all"
                        placeholder="000000"
                        maxLength={6}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2.5 ml-1">New Pass-Key</label>
                      <input
                        type="password" required minLength={6} value={recoveryNewPassword} onChange={e => setRecoveryNewPassword(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-6 py-4 text-sm font-bold focus:outline-none focus:border-[#7B2FBE] transition-all"
                        placeholder="Min 6 characters"
                      />
                    </div>
                    {recoveryError && <p className="text-[10px] text-red-500 font-black uppercase ml-1">{recoveryError}</p>}
                    <button
                      type="submit" disabled={recoveryLoading}
                      className="w-full py-4.5 bg-[#7B2FBE] text-white font-black rounded-2xl text-[10px] uppercase tracking-[0.2em] hover:bg-[#6a28a5] transition-all hover:shadow-2xl active:scale-[0.98] disabled:opacity-50"
                    >
                      {recoveryLoading ? "Verifying..." : "Confirm Reset"}
                    </button>
                    <button 
                      type="button" onClick={() => setRecoveryStep(1)}
                      className="w-full text-[10px] font-black text-gray-400 uppercase tracking-widest hover:text-gray-600"
                    >
                      Resend Code?
                    </button>
                  </form>
                )}
              </div>
            )}
          </motion.div>
          
          <p className="text-center mt-8 text-xs text-gray-400 font-medium tracking-wide">
            &copy; {new Date().getFullYear()} PCFIX IT Solutions. Authorized Personnel Only.
          </p>
        </div>
      </div>
    );
  }

  const total = bookings.length;
  const pending = bookings.filter(b => b.status === "Pending").length;
  const completed = bookings.filter(b => b.status === "Completed").length;
  const today = bookings.filter(b => new Date(b.created_at).toDateString() === new Date().toDateString()).length;
  
  const filteredBookings = bookings.filter(b => {
    const matchStatus = filterStatus === "All" || b.status === filterStatus;
    const matchDate = filterDate === "" || b.preferred_date === filterDate;
    const searchLower = searchQuery.toLowerCase();
    const matchSearch = searchQuery === "" || 
      (b.full_name && b.full_name.toLowerCase().includes(searchLower)) || 
      (b.phone_number && b.phone_number.includes(searchQuery));
    return matchStatus && matchDate && matchSearch;
  });

  const statusColors: Record<string, string> = {
    "Pending": "bg-yellow-100 text-yellow-700",
    "Confirmed": "bg-blue-100 text-blue-700",
    "Engineer Assigned": "bg-indigo-100 text-indigo-700",
    "On The Way": "bg-orange-100 text-orange-700",
    "Completed": "bg-green-100 text-green-700",
    "Cancelled": "bg-red-100 text-red-700",
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      {/* Top Navbar */}
      <nav className="bg-white/80 backdrop-blur-xl border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-[1600px] mx-auto px-6 md:px-10 py-5 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-200" style={{ background: "linear-gradient(135deg, #7B2FBE, #9b4de0)" }}>
              <LayoutDashboard size={20} className="text-white" />
            </div>
            <div>
              <span className="font-black text-xl tracking-tighter" style={{ fontFamily: "Arial Black, sans-serif", color: "#7B2FBE" }}>PCFIX</span>
              <p className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em] leading-none mt-1">Admin Command Center</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="hidden sm:flex flex-col items-end">
              <p className="text-xs font-black text-gray-900">{session.user.email}</p>
              <p className="text-[10px] text-[#7B2FBE] font-bold uppercase tracking-wider">Super Admin</p>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 text-xs font-black text-red-500 bg-red-50 hover:bg-red-100 px-5 py-3 rounded-xl transition-all active:scale-95"
            >
              <LogOut size={16} /> LOGOUT
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-[1600px] mx-auto px-6 md:px-10 py-10">
        {/* Page Title */}
        <div className="mb-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight">
              {showSecurity ? "Security Control Center" : "Dashboard Overview"}
            </h1>
            <div className="flex items-center gap-4 mt-1">
              <p className="text-gray-400 text-sm font-medium">
                {showSecurity ? "Master access and personnel management" : "Real-time metrics and booking management"}
              </p>
              {session?.user?.email === 'admin@pcfix.com' && (
                <button 
                  onClick={() => setShowSecurity(!showSecurity)}
                  className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${showSecurity ? 'bg-gray-900 text-white shadow-lg' : 'bg-white text-gray-400 border border-gray-100 hover:border-purple-200 hover:text-purple-600'}`}
                >
                  {showSecurity ? <LayoutDashboard size={12} /> : <ShieldCheck size={12} />}
                  {showSecurity ? 'Back to Dashboard' : 'Security Access'}
                </button>
              )}
            </div>
          </div>
          <div className="hidden md:flex items-center gap-3 bg-white px-4 py-2 rounded-2xl border border-gray-100 shadow-sm">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">System Live</span>
          </div>
        </div>

        {!showSecurity ? <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
              {[
                { label: "Total Bookings", value: total, icon: Users, color: "from-purple-500 to-[#7B2FBE]", shadow: "shadow-purple-200" },
                { label: "Pending Tasks", value: pending, icon: AlertCircle, color: "from-amber-400 to-orange-500", shadow: "shadow-orange-100" },
                { label: "Completed", value: completed, icon: CheckCircle, color: "from-emerald-400 to-green-600", shadow: "shadow-green-100" },
                { label: "New Today", value: today, icon: Calendar, color: "from-blue-400 to-indigo-600", shadow: "shadow-blue-100" },
              ].map((stat, i) => (
                <motion.div 
                  key={i} 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-white rounded-[2rem] border border-gray-100 shadow-xl shadow-gray-200/40 p-6 flex items-center gap-6 relative overflow-hidden group hover:-translate-y-1 transition-all"
                >
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 bg-gradient-to-br ${stat.color} text-white shadow-lg ${stat.shadow}`}>
                    <stat.icon size={24} />
                  </div>
                  <div className="relative z-10">
                    <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-1">{stat.label}</p>
                    <p className="text-3xl font-black text-gray-900">{stat.value}</p>
                  </div>
<div className="absolute -right-4 -bottom-4 opacity-[0.03] group-hover:scale-110 transition-transform">
                    <stat.icon size={100} />
                  </div>
                </motion.div>
              ))}
            </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Bookings Card List */}
          <div className="xl:col-span-2">
            <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl shadow-gray-200/30 overflow-hidden">
              {/* Header + Filters */}
              <div className="p-6 border-b border-gray-100 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-black text-gray-900">Bookings</h2>
                    <p className="text-gray-400 text-xs font-bold uppercase tracking-wider mt-0.5">{filteredBookings.length} records</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <div className="relative flex-1 min-w-[160px]">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                    <input type="text" placeholder="Search name or phone..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#7B2FBE] focus:bg-white transition-all" />
                  </div>
                  <div className="relative">
                    <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)}
                      className="pl-3 pr-8 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-900 focus:outline-none focus:border-[#7B2FBE] transition-all" />
                    {filterDate && (
                      <button onClick={() => setFilterDate("")}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 transition-colors p-1"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                    className="px-4 py-2.5 bg-purple-50 border border-purple-100 rounded-xl text-xs font-black text-[#7B2FBE] focus:outline-none cursor-pointer transition-all">
                    <option value="All">All Status</option>
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Engineer Assigned">Engineer Assigned</option>
                    <option value="On The Way">On The Way</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/50 border-b border-gray-100">
                      <th className="px-8 py-5 text-[10px] font-black text-gray-500 uppercase tracking-[0.2em]">Customer</th>
                      <th className="px-8 py-5 text-[10px] font-black text-gray-500 uppercase tracking-[0.2em]">Service & Device</th>
                      <th className="px-8 py-5 text-[10px] font-black text-gray-500 uppercase tracking-[0.2em]">Schedule</th>
                      <th className="px-8 py-5 text-[10px] font-black text-gray-500 uppercase tracking-[0.2em]">Status</th>
                      <th className="px-8 py-5 text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredBookings.map((b) => (
                      <React.Fragment key={b.id}>
                        <tr className="hover:bg-purple-50/10 transition-colors group">
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-4 min-w-[200px]">
                              <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center font-black text-[#7B2FBE] text-sm flex-shrink-0">
                                {b.full_name?.charAt(0)}
                              </div>
                              <div className="min-w-0">
                                <p className="font-black text-gray-900 text-sm truncate">{b.full_name}</p>
                                <p className="text-[11px] text-gray-500 font-bold">{b.phone_number}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <div className="min-w-[180px]">
                              <p className="text-sm font-bold text-gray-700 mb-1">{b.service_needed}</p>
                              <span className="inline-block px-2 py-0.5 bg-purple-50 text-[#7B2FBE] text-[9px] font-black uppercase tracking-wider rounded-md border border-purple-100">
                                {b.device_type}
                              </span>
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <div className="min-w-[150px]">
                              {editingBookingId === b.id ? (
                                <div className="flex flex-col gap-2">
                                  <input type="date" value={editDate} onChange={e => setEditDate(e.target.value)}
                                    className="bg-gray-50 border border-purple-100 rounded-xl px-3 py-1.5 text-xs font-bold text-[#7B2FBE] outline-none" />
                                  <select value={editSlot} onChange={e => setEditSlot(e.target.value)}
                                    className="bg-gray-50 border border-purple-100 rounded-xl px-3 py-1.5 text-xs font-bold text-[#7B2FBE] outline-none">
                                    {TIME_SLOTS.filter(s => s !== "ALL").map(s => (<option key={s} value={s}>{s}</option>))}
                                  </select>
                                  <div className="flex gap-1">
                                    <button onClick={() => updateBookingDate(b.id)} className="flex-1 bg-gray-900 text-white px-2 py-1 rounded-lg font-black text-[9px] uppercase tracking-widest hover:bg-black transition-all">Save</button>
                                    <button onClick={() => setEditingBookingId(null)} className="flex-1 bg-gray-100 text-gray-500 px-2 py-1 rounded-lg font-black text-[9px] uppercase tracking-widest hover:bg-gray-200 transition-all">Cancel</button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2">
                                  <div>
                                    <p className="text-sm font-bold text-gray-600">{b.preferred_date}</p>
                                    <p className="text-[10px] text-gray-400 font-bold">{b.preferred_time_slot}</p>
                                  </div>
                                  <button onClick={() => { setEditingBookingId(b.id); setEditDate(b.preferred_date); setEditSlot(b.preferred_time_slot); }}
                                    className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-[#7B2FBE] transition-all">
                                    <Calendar size={12} />
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <select value={b.status} onChange={(e) => updateStatus(b.id, e.target.value)}
                              className={`text-[9px] font-black uppercase tracking-[0.1em] px-3 py-2.5 rounded-2xl border-0 focus:outline-none cursor-pointer transition-all ${statusColors[b.status] || "bg-gray-100 text-gray-600"}`}>
                              <option value="Pending">Pending</option>
                              <option value="Confirmed">Confirmed</option>
                              <option value="Engineer Assigned">Assigned</option>
                              <option value="On The Way">On The Way</option>
                              <option value="Completed">Done</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                          <td className="px-8 py-6 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button onClick={() => setExpandedBookingId(expandedBookingId === b.id ? null : b.id)}
                                className={`p-2.5 rounded-xl transition-all active:scale-95 ${expandedBookingId === b.id ? 'bg-[#7B2FBE] text-white' : 'text-gray-400 hover:text-[#7B2FBE] hover:bg-purple-50'}`}>
                                {expandedBookingId === b.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                              </button>
                              <button onClick={() => handleWhatsApp(b)} className="p-2.5 text-gray-400 hover:text-green-500 hover:bg-green-50 rounded-xl transition-all active:scale-95">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.414 0 .004 5.412 0 12.046c0 2.121.54 4.191 1.566 6.06L0 24l6.104-1.602a11.834 11.834 0 005.937 1.598h.005c6.635 0 12.045-5.411 12.049-12.047a11.82 11.82 0 00-3.483-8.43z"/>
                                </svg>
                              </button>
                              <button onClick={() => deleteBooking(b.id)} className="p-2.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all active:scale-95">
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                        {expandedBookingId === b.id && (
                          <tr className="bg-gray-50/50">
                            <td colSpan={5} className="px-8 py-8 border-t border-gray-100">
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
                                  <div className="flex items-center gap-3 mb-3">
                                    <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center"><Mail size={14} className="text-blue-500" /></div>
                                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Email Address</h4>
                                  </div>
                                  <p className="text-xs font-bold text-gray-900 break-all">{b.email || "Not provided"}</p>
                                </div>
                                <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
                                  <div className="flex items-center gap-3 mb-3">
                                    <div className="w-8 h-8 bg-amber-50 rounded-lg flex items-center justify-center"><MapPin size={14} className="text-amber-500" /></div>
                                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Service Location</h4>
                                  </div>
                                  <p className="text-xs font-bold text-gray-900 leading-relaxed">{b.address || "Not provided"}</p>
                                </div>
                                <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
                                  <div className="flex items-center gap-3 mb-3">
                                    <div className="w-8 h-8 bg-purple-50 rounded-lg flex items-center justify-center"><AlertCircle size={14} className="text-[#7B2FBE]" /></div>
                                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Issue Description</h4>
                                  </div>
                                  <p className="text-xs font-bold text-gray-900 leading-relaxed">{b.complaint_description || "No details provided"}</p>
                                </div>
                                <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
                                  <div className="flex items-center gap-3 mb-3">
                                    <div className="w-8 h-8 bg-indigo-50 rounded-lg flex items-center justify-center"><Clock size={14} className="text-indigo-500" /></div>
                                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Logistics Status</h4>
                                  </div>
                                  <div className={`inline-flex items-center px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wide ${b.pickup_needed ? 'bg-amber-50 text-amber-600 border border-amber-200' : 'bg-gray-100 text-gray-500'}`}>
                                    {b.pickup_needed ? '🚚 Pickup Requested' : 'Store Walk-in'}
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                    {filteredBookings.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-24 text-center">
                          <div className="w-16 h-16 bg-gray-50 rounded-3xl flex items-center justify-center mx-auto mb-4 border border-gray-100 shadow-inner">
                            <Calendar size={24} className="opacity-20 text-[#7B2FBE]" />
                          </div>
                          <p className="font-black uppercase tracking-widest text-[10px] text-gray-400">No matching records found</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Slot Management */}
          <div className="space-y-8">
            <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl shadow-gray-200/30 p-10">
              <div className="flex items-center gap-5 mb-10">
                <div className="w-14 h-14 bg-purple-50 rounded-2xl flex items-center justify-center shadow-inner">
                  <Clock size={24} className="text-[#7B2FBE]" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-gray-900">Block Slots</h2>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Operational Availability</p>
                </div>
              </div>

              <form onSubmit={handleAddBlock} className="space-y-6">
                <div className="grid grid-cols-1 gap-6">
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-1">Target Date</label>
                    <input
                      type="date" required value={blockDate} onChange={e => setBlockDate(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full bg-gray-50/50 border border-gray-100 rounded-2xl px-6 py-4 text-gray-900 text-sm font-bold focus:outline-none focus:border-[#7B2FBE] focus:bg-white transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-1">Time Windows (Select Multiple)</label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 bg-gray-50/50 p-6 rounded-2xl border border-gray-100">
                      {TIME_SLOTS.map(slot => (
                        <label key={slot} className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${selectedSlots.includes("ALL") && slot !== "ALL" ? 'opacity-50 cursor-not-allowed bg-gray-50 border-gray-100' : 'cursor-pointer'} ${selectedSlots.includes(slot) ? 'bg-purple-50 border-purple-200 text-[#7B2FBE]' : 'bg-white border-gray-100 text-gray-500 hover:border-purple-100'}`}>
                          <input
                            type="checkbox"
                            className="hidden"
                            checked={selectedSlots.includes(slot)}
                            disabled={selectedSlots.includes("ALL") && slot !== "ALL"}
                            onChange={(e) => {
                              if (slot === "ALL") {
                                setSelectedSlots(e.target.checked ? ["ALL"] : []);
                              } else {
                                let newSlots = e.target.checked 
                                  ? [...selectedSlots.filter(s => s !== "ALL"), slot]
                                  : selectedSlots.filter(s => s !== slot);
                                setSelectedSlots(newSlots);
                              }
                            }}
                          />
                          <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${selectedSlots.includes(slot) ? 'bg-[#7B2FBE] border-[#7B2FBE]' : 'border-gray-300'}`}>
                            {selectedSlots.includes(slot) && <Check size={10} className="text-white" />}
                          </div>
                          <span className="text-[10px] font-black uppercase tracking-wider">{slot === "ALL" ? "Full Day" : slot}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-1">Reason for Closure</label>
                    <input
                      type="text" required value={blockReason} onChange={e => setBlockReason(e.target.value)}
                      className="w-full bg-gray-50/50 border border-gray-100 rounded-2xl px-6 py-4 text-gray-900 text-sm font-bold focus:outline-none focus:border-[#7B2FBE] focus:bg-white transition-all"
                      placeholder="e.g. Maintenance"
                    />
                  </div>
                </div>
                <div className="flex gap-4">
                  <button type="submit" className={`flex-1 py-4.5 font-black rounded-2xl text-[10px] uppercase tracking-[0.2em] transition-all hover:shadow-2xl active:scale-[0.98] mt-4 ${editingBlockDate ? 'bg-purple-600 text-white' : 'bg-gray-900 text-white'}`}>
                    {editingBlockDate ? 'Update Restriction' : 'Apply Restriction'}
                  </button>
                  {editingBlockDate && (
                    <button 
                      type="button" 
                      onClick={() => {
                        setEditingBlockDate(null);
                        setBlockDate("");
                        setSelectedSlots([]);
                        setBlockReason("");
                      }}
                      className="flex-1 py-4.5 bg-gray-100 text-gray-500 font-black rounded-2xl text-[10px] uppercase tracking-[0.2em] hover:bg-gray-200 transition-all mt-4"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>

              {/* Active Blocks */}
              <div className="mt-12 pt-10 border-t border-gray-50">
                <h3 className="text-[10px] font-black text-gray-900 uppercase tracking-[0.2em] mb-8 flex items-center gap-3">
                  <div className="w-1.5 h-4 bg-red-500 rounded-full" /> Active Restrictions
                </h3>
                <div className="space-y-4">
                  {timeBlocks.length === 0 && (
                    <div className="text-center py-10 bg-gray-50/50 rounded-3xl border border-dashed border-gray-200">
                      <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest">No active blocks</p>
                    </div>
                  )}
                  {Object.values(timeBlocks.reduce((acc: any, block: any) => {
                    if (!acc[block.blocked_date]) {
                      acc[block.blocked_date] = {
                        date: block.blocked_date,
                        slots: [],
                        reason: block.reason
                      };
                    }
                    acc[block.blocked_date].slots.push(block.blocked_time_slot);
                    return acc;
                  }, {})).map((group: any) => (
                    <div key={group.date} className={`flex justify-between items-center bg-white border p-5 rounded-2xl group transition-all ${editingBlockDate === group.date ? 'border-[#7B2FBE] shadow-lg shadow-purple-50' : 'border-gray-100 hover:border-purple-100'}`}>
                      <div>
                        <p className="text-sm font-black text-gray-900 mb-2">{group.date}</p>
                        <div className="flex flex-wrap items-center gap-2">
                          {group.slots.map((slot: string) => (
                            <span key={slot} className="text-[9px] text-[#7B2FBE] font-black uppercase tracking-wider bg-purple-50 px-2 py-0.5 rounded-md">{slot}</span>
                          ))}
                          <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider ml-1">· {group.reason}</span>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button 
                          onClick={() => {
                            setEditingBlockDate(group.date);
                            setBlockDate(group.date);
                            setSelectedSlots(group.slots);
                            setBlockReason(group.reason);
                            // Scroll to form
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="p-2.5 text-gray-400 hover:text-[#7B2FBE] hover:bg-purple-50 rounded-xl transition-all active:scale-90"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => deleteBlock(group.date)} className="p-2.5 text-gray-200 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all active:scale-90">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
          </> : session?.user?.email === 'admin@pcfix.com' ? (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl shadow-gray-200/30 p-10 overflow-hidden"
            >
            <div className="flex items-center gap-5 mb-10">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-purple-50 shadow-inner">
                <ShieldCheck size={24} className="text-[#7B2FBE]" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-gray-900">Security & Administration</h2>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Master Access Control · Restricted Section</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              {/* Create Admin / Change Password */}
              <div className="space-y-10">
                <div className="bg-[#F8F9FA] rounded-[2rem] p-8 border border-gray-100">
                  <h3 className="text-xs font-black text-gray-900 uppercase tracking-widest mb-6 flex items-center gap-2">
                    <div className="w-1.5 h-4 bg-[#7B2FBE] rounded-full" /> Update My Password
                  </h3>
                  <form onSubmit={handleChangeOwnPassword} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">New Password</label>
                      <input
                        type="password" required minLength={6}
                        value={newAdminPassword} onChange={e => setNewAdminPassword(e.target.value)}
                        placeholder="Enter new secure password"
                        className="w-full bg-white border border-gray-100 rounded-2xl px-5 py-4 text-gray-900 text-sm font-bold focus:outline-none focus:border-[#7B2FBE] transition-all shadow-sm"
                      />
                    </div>
                    <button type="submit" className="w-full py-4 bg-gray-900 text-white font-black rounded-2xl text-[10px] uppercase tracking-[0.2em] hover:bg-black hover:shadow-xl transition-all active:scale-[0.98]">
                      Save
                    </button>
                    <p className="text-[9px] text-gray-400 text-center font-bold uppercase tracking-wider">A security alert will be sent to your email.</p>
                  </form>
                </div>

                <div className="bg-[#F8F9FA] rounded-[2rem] p-8 border border-gray-100">
                  <h3 className="text-xs font-black text-gray-900 uppercase tracking-widest mb-6 flex items-center gap-2">
                    <div className="w-1.5 h-4 bg-[#7B2FBE] rounded-full" /> Create Sub-Admin
                  </h3>
                  <form onSubmit={handleAddAdmin} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Admin Email</label>
                      <input
                        type="email" required value={newAdminEmail} onChange={e => setNewAdminEmail(e.target.value)}
                        placeholder="admin-name@pcfix.com"
                        className="w-full bg-white border border-gray-100 rounded-2xl px-5 py-4 text-gray-900 text-sm font-bold focus:outline-none focus:border-[#7B2FBE] transition-all shadow-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Access Password</label>
                      <div className="relative">
                        <input
                          type={showNewPassword ? "text" : "password"} required minLength={6}
                          value={newAdminPassword} onChange={e => setNewAdminPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full bg-white border border-gray-100 rounded-2xl px-5 py-4 pr-12 text-gray-900 text-sm font-bold focus:outline-none focus:border-[#7B2FBE] transition-all shadow-sm"
                        />
                        <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#7B2FBE] transition-colors">
                          {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>
                    {newAdminError && <p className="text-[10px] text-red-500 font-black uppercase ml-1">{newAdminError}</p>}
                    {newAdminSuccess && <p className="text-[10px] text-green-600 font-black uppercase ml-1">{newAdminSuccess}</p>}
                    <button type="submit" disabled={newAdminLoading} className="w-full py-4 bg-[#7B2FBE] text-white font-black rounded-2xl text-[10px] uppercase tracking-[0.2em] hover:bg-[#6a28a5] disabled:opacity-50 transition-all hover:shadow-xl shadow-purple-100 active:scale-[0.98]">
                      {newAdminLoading ? "Processing..." : "Authorize Admin"}
                    </button>
                  </form>
                </div>
              </div>

              {/* Admin List */}
              <div>
                <h3 className="text-xs font-black text-gray-900 uppercase tracking-widest mb-6 flex items-center gap-3">
                  <Users size={16} className="text-[#7B2FBE]" /> Authorized Personnel
                </h3>
                <div className="bg-white border border-gray-100 rounded-[2rem] overflow-hidden shadow-lg shadow-gray-200/20">
                  {loadingAdmins ? (
                    <div className="p-10 text-center">
                      <div className="w-8 h-8 border-4 border-purple-100 border-t-[#7B2FBE] rounded-full animate-spin mx-auto mb-4" />
                      <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest">Fetching data...</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-50">
                      {adminsList.map(admin => {
                        const isMe = session?.user?.id === admin.id;
                        const isDeactivated = admin.banned_until != null;
                        return (
                          <div key={admin.id} className={`p-6 flex items-center justify-between transition-colors ${isDeactivated ? 'bg-red-50/20' : 'hover:bg-gray-50/50'}`}>
                            <div className="overflow-hidden pr-4">
                              <div className="flex items-center gap-3 mb-1">
                                <p className="text-sm font-black text-gray-900 truncate">
                                  {admin.email}
                                </p>
                                <div className="flex gap-2 shrink-0">
                                  {isMe && <span className="bg-green-100 text-green-700 text-[8px] px-2 py-1 rounded-lg font-black uppercase tracking-wider">You</span>}
                                  {isDeactivated && <span className="bg-red-100 text-red-700 text-[8px] px-2 py-1 rounded-lg font-black uppercase tracking-wider">Revoked</span>}
                                </div>
                              </div>
                              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Access Granted: {new Date(admin.created_at).toLocaleDateString()}</p>
                            </div>
                            {!isMe && (
                              <div className="flex items-center gap-3">
                                <button 
                                  onClick={() => handleDeactivateAdmin(admin.id, isDeactivated)}
                                  className={`text-[9px] px-4 py-2 rounded-xl font-black uppercase tracking-widest transition-all ${isDeactivated ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-amber-100 text-amber-700 hover:bg-amber-200'}`}
                                >
                                  {isDeactivated ? 'Restore' : 'Revoke'}
                                </button>
                                <button onClick={() => handleDeleteAdmin(admin.id)} className="text-gray-300 hover:text-red-500 transition-all p-2 hover:bg-red-50 rounded-xl">
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ) : null}
      </div>
    </div>
  );
}

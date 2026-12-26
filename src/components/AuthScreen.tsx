import React, { useState } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import {
  authenticateLocalAccount,
  LocalSessionUser,
  registerLocalAccount,
} from "../lib/storage";
import {
  Atom,
  CheckCircle,
  Eye,
  EyeOff,
  User,
  Sparkles,
  RefreshCw,
  ArrowRight,
  Lock,
  Mail,
  UserPlus,
} from "lucide-react";

interface AuthScreenProps {
  onAuthSuccess: () => void;
  onLocalSessionStart: (sessionUser: LocalSessionUser) => void;
}

export default function AuthScreen({ onAuthSuccess, onLocalSessionStart }: AuthScreenProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const normalizeLoginEmail = (inputVal: string): { email: string; isValid: boolean; phone: string } => {
    const trimmed = inputVal.trim();
    if (trimmed.includes("@")) {
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
      return { email: trimmed.toLowerCase(), isValid: emailOk, phone: "" };
    }
    const digitsOnly = trimmed.replace(/[^0-9]/g, "");
    if (digitsOnly.length >= 7) {
      return { email: `phone_${digitsOnly}@metabolic.phone`, isValid: true, phone: trimmed };
    }
    return { email: trimmed, isValid: false, phone: "" };
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const { email, isValid } = normalizeLoginEmail(identifier);
    if (!isValid || !password) {
      setErrorMsg("Please enter a valid email (or 7+ digit phone) and your password.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          setErrorMsg(error.message || "Invalid email or password.");
          return;
        }
        setSuccessMsg("Signed in successfully. Loading your workspace...");
        onAuthSuccess();
      } catch (err: any) {
        setErrorMsg(err?.message || "Sign-in failed. Please try again.");
      } finally {
        setLoading(false);
      }
      return;
    }

    try {
      const localUser = await authenticateLocalAccount(email, password);
      setSuccessMsg("Signed in successfully.");
      onLocalSessionStart(localUser);
    } catch (localErr: any) {
      setErrorMsg(localErr?.message || "Invalid credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignUpDirect = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = displayName.trim();
    const { email, isValid, phone } = normalizeLoginEmail(identifier);

    if (!trimmedName) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (!isValid) {
      setErrorMsg("Please enter a valid email address or at least a 7-digit phone number.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters long.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    const defaultAvatar = "preset:preset_cyan_core";

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: trimmedName,
              display_name: trimmedName,
              avatar_url: defaultAvatar,
            },
          },
        });
        if (error) {
          setErrorMsg(error.message || "Failed to create account.");
          return;
        }
        if (data.session) {
          setSuccessMsg("Account created! Signing you into your dashboard...");
          onAuthSuccess();
        } else {
          setSuccessMsg(
            "Account created! Check your email to confirm your address, then sign in."
          );
          setMode("signin");
          setPassword("");
        }
      } catch (err: any) {
        setErrorMsg(err?.message || "Sign-up failed. Please try again.");
      } finally {
        setLoading(false);
      }
      return;
    }

    try {
      const localUser = await registerLocalAccount({
        email,
        password,
        displayName: trimmedName,
        phoneNumber: phone,
      });
      setSuccessMsg("Account created! Signing you in...");
      onLocalSessionStart(localUser);
    } catch (localErr: any) {
      setErrorMsg(localErr?.message || "Failed to create local account.");
    } finally {
      setLoading(false);
    }
  };

  const handleEnterDemo = () => {
    onLocalSessionStart({
      uid: "demo-marye",
      email: "marye.demo@metabolic.tech",
      displayName: "Marye Agegn",
      photoURL: "preset:preset_emerald_helix",
      isDemo: true,
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 font-sans text-slate-100 selection:bg-emerald-500 selection:text-slate-950 relative">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8 shadow-2xl relative overflow-hidden backdrop-blur-md">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-blue-500 to-indigo-500" />

        {/* Tab Selection */}
        <div className="flex border-b border-slate-800 mb-6">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`flex-1 pb-3 text-xs font-bold uppercase tracking-wider border-b-2 text-center cursor-pointer transition ${
              mode === "signin"
                ? "border-emerald-500 text-emerald-400 font-extrabold"
                : "border-transparent text-slate-500 hover:text-slate-300"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`flex-1 pb-3 text-xs font-bold uppercase tracking-wider border-b-2 text-center cursor-pointer transition ${
              mode === "signup"
                ? "border-emerald-500 text-emerald-400 font-extrabold"
                : "border-transparent text-slate-500 hover:text-slate-300"
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Header */}
        <div className="text-center mb-5">
          <div className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 mb-3 shadow-inner">
            <Atom className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-black tracking-tight text-slate-200 uppercase">
            {mode === "signin" ? "Metabolic Tech" : "Create Your Profile"}
          </h1>
          <p className="text-[11px] text-slate-400 mt-1 px-4 leading-normal">
            {mode === "signin"
              ? "Sign in to access your nutrition logs, hydration tracking, weight trends, and BMR/TDEE analytics."
              : "Register an account to save your personal metabolic targets and daily health logs."}
          </p>
        </div>

        {/* Status Banners */}
        {errorMsg && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl text-xs leading-relaxed mb-4 flex items-start gap-2">
            <span className="font-extrabold text-[10px] bg-red-500/20 px-1.5 py-0.5 rounded-md uppercase shrink-0 mt-0.5">
              Error
            </span>
            <span className="text-red-300">{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3 rounded-xl text-xs leading-relaxed mb-4 flex items-start gap-2">
            <CheckCircle className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
            <span className="flex-1 font-semibold text-emerald-300">{successMsg}</span>
          </div>
        )}

        {mode === "signin" ? (
          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1.5 flex items-center gap-1">
                <Mail className="h-3 w-3" /> Email Address or Phone Number
              </label>
              <input
                type="text"
                required
                placeholder="name@example.com or phone number"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500 placeholder-slate-600 transition"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1.5 flex items-center gap-1">
                <Lock className="h-3 w-3" /> Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="Enter your password"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 pr-9 text-xs text-slate-100 focus:outline-none focus:border-emerald-500 placeholder-slate-600 transition"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold py-2.5 rounded-lg cursor-pointer transition active:scale-[0.98] shadow-lg shadow-emerald-950/20 flex items-center justify-center gap-1.5 text-xs tracking-wider uppercase disabled:opacity-50"
            >
              {loading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Sparkles className="h-4 w-4" /> Sign In
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignUpDirect} className="space-y-4">
            <div>
              <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1.5 flex items-center gap-1">
                <User className="h-3.5 w-3.5" /> Full Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Marye Agegn"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500 placeholder-slate-600 transition"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1.5 flex items-center gap-1">
                <Mail className="h-3 w-3" /> Email Address or Phone Number
              </label>
              <input
                type="text"
                required
                placeholder="name@example.com or phone number"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500 placeholder-slate-600 transition"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1.5 flex items-center gap-1">
                <Lock className="h-3 w-3" /> Password (min 6 characters)
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  placeholder="Create a secure password"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 pr-9 text-xs text-slate-100 focus:outline-none focus:border-emerald-500 placeholder-slate-600 transition"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold py-2.5 rounded-lg cursor-pointer transition active:scale-[0.98] flex items-center justify-center gap-1.5 text-xs tracking-wider uppercase shadow-lg shadow-emerald-950/20 disabled:opacity-50"
            >
              {loading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <UserPlus className="h-4 w-4" /> Create Account
                </>
              )}
            </button>
          </form>
        )}

        {/* Sample Preview */}
        <div className="mt-5 pt-4 border-t border-slate-850">
          <button
            type="button"
            onClick={handleEnterDemo}
            className="w-full py-2 bg-slate-950/80 hover:bg-slate-950 border border-slate-800 hover:border-emerald-500/40 text-xs font-bold text-slate-300 hover:text-emerald-400 rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            Preview with Sample Data <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <p className="text-[10px] text-slate-500 text-center mt-2">
            Explore the dashboard with sample meals, hydration, and weight logs.
          </p>
        </div>
      </div>
    </div>
  );
}

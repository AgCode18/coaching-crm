"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  GraduationCap,
  ArrowRight,
  Loader2,
  Shield,
  Users,
  ChartNoAxesCombined,
} from "lucide-react";
import toast from "react-hot-toast";

import { useSuperAdminAuth } from "@/hooks/useSuperAdminAuth";

export default function SuperAdminLoginPage() {
  const router = useRouter();

  const { login, isAuthenticated, loading } = useSuperAdminAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!loading && isAuthenticated) {
      router.replace("/super-admin/dashboard");
    }
  }, [loading, isAuthenticated, router]);

  const validateForm = () => {
    const newErrors = {};

    if (!email.trim()) {
      newErrors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (!password) {
      newErrors.password = "Password is required.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setSubmitting(true);

    try {
      const result = await login(email.trim(), password);

      if (result.success) {
        toast.success("Welcome back, Super Admin!");

        router.replace("/super-admin/dashboard");
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
          <p className="text-sm font-medium text-slate-500">
            Loading your account...
          </p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-2">
      {/* LEFT SECTION */}
      <section className="relative hidden overflow-hidden bg-[#111827] px-12 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="absolute -bottom-40 -right-20 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500">
              <GraduationCap size={27} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-wide">Coaching CRM</h1>
              <p className="text-xs text-slate-400">Platform Administration</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-400/10 px-4 py-2 text-sm text-indigo-200">
            <ShieldCheck size={16} />
            Secure Administration Portal
          </div>

          <h2 className="text-4xl font-bold leading-tight xl:text-5xl">
            Manage your entire
            <span className="block text-indigo-400">Coaching Platform</span>
            from one place.
          </h2>

          <p className="mt-6 max-w-lg text-base leading-8 text-slate-400">
            A centralized administration system to manage institutes,
            subscriptions, payments and platform operations with complete
            control.
          </p>

          <div className="mt-12 grid grid-cols-3 gap-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <Users className="mb-3 text-indigo-400" size={23} />
              <p className="text-sm font-semibold">Institutes</p>
              <p className="mt-1 text-xs text-slate-400">Management</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <ChartNoAxesCombined className="mb-3 text-indigo-400" size={23} />
              <p className="text-sm font-semibold">Analytics</p>
              <p className="mt-1 text-xs text-slate-400">Platform insights</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <Shield className="mb-3 text-indigo-400" size={23} />
              <p className="text-sm font-semibold">Security</p>
              <p className="mt-1 text-xs text-slate-400">Access control</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Coaching CRM</p>
          <p>Super Admin Portal</p>
        </div>
      </section>

      {/* RIGHT SECTION */}
      <section className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          {/* MOBILE BRANDING */}
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <GraduationCap size={27} />
            </div>

            <div>
              <h1 className="text-xl font-bold text-slate-900">Coaching CRM</h1>
              <p className="text-xs text-slate-500">Platform Administration</p>
            </div>
          </div>

          <div className="mb-9">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <LockKeyhole size={27} />
            </div>

            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Welcome back
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              Sign in to access your Super Admin dashboard and manage your
              coaching platform.
            </p>
          </div>

          {/* LOGIN FORM */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* EMAIL */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Email Address
              </label>

              <div className="relative">
                <Mail
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  placeholder="admin@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrors((prev) => ({
                      ...prev,
                      email: "",
                    }));
                  }}
                  className={`h-13 w-full rounded-xl border bg-white pl-12 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 ${
                    errors.email ? "border-red-400" : "border-slate-200"
                  }`}
                />
              </div>

              {errors.email && (
                <p className="mt-2 text-xs text-red-500">{errors.email}</p>
              )}
            </div>

            {/* PASSWORD */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Password
                </label>
              </div>

              <div className="relative">
                <LockKeyhole
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrors((prev) => ({
                      ...prev,
                      password: "",
                    }));
                  }}
                  className={`h-13 w-full rounded-xl border bg-white pl-12 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 ${
                    errors.password ? "border-red-400" : "border-slate-200"
                  }`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-700"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>

              {errors.password && (
                <p className="mt-2 text-xs text-red-500">{errors.password}</p>
              )}
            </div>

            {/* SUBMIT */}
            <button
              type="submit"
              disabled={submitting}
              className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In to Dashboard
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* SECURITY NOTE */}
          <div className="mt-8 flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <ShieldCheck
              size={20}
              className="mt-0.5 shrink-0 text-emerald-600"
            />

            <div>
              <p className="text-xs font-semibold text-slate-700">
                Secure Admin Access
              </p>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                This portal is restricted to authorized platform administrators
                only. All login activities are monitored.
              </p>
            </div>
          </div>

          <p className="mt-8 text-center text-xs text-slate-400">
            Protected by Coaching CRM Security System
          </p>
        </div>
      </section>
    </main>
  );
}

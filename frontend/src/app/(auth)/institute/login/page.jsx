
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
    Eye,
    EyeOff,
    GraduationCap,
    LockKeyhole,
    Mail,
    ArrowRight,
    Loader2,
} from "lucide-react";
import { useInstituteAuth } from "@/context/InstituteAuthContext";



export default function InstituteLoginPage() {
    const router = useRouter();
    const { login } = useInstituteAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!email.trim() || !password) {
            setError("Please enter your email and password.");
            return;
        }

        setLoading(true);

        try {
            const result = await login(email, password);

            if (!result.success) {
                setError(result.message || "Unable to login. Please try again.");
                return;
            }

            // if (result.mustChangePassword) {
            //     router.replace("/institute/change-password");
            //     return;
            // }

            router.replace("/institute/dashboard");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Something went wrong. Please try again.",
            );
        } finally {
            setLoading(false);
        }
    };

    return (

        <>  
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
            <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl md:grid-cols-2">

                {/* Left Section */}
                <div className="hidden flex-col justify-between bg-gradient-to-br from-orange-500 to-orange-700 p-10 text-white md:flex">
                    <div>
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20">
                            <GraduationCap size={28} />
                        </div>

                        <h1 className="mt-10 text-3xl font-bold leading-tight">
                            Manage your institute with confidence.
                        </h1>

                        <p className="mt-4 text-sm leading-7 text-orange-50">
                            Access your coaching institute dashboard to manage students,
                            staff, courses, batches, attendance, fees and reports from
                            one place.
                        </p>
                    </div>

                    <div className="border-t border-white/20 pt-5">
                        <p className="text-sm text-orange-100">
                            Coaching CRM Management Platform
                        </p>
                    </div>
                </div>

                {/* Login Section */}
                <div className="flex items-center justify-center p-6 sm:p-10">
                    <div className="w-full max-w-md">

                        <div className="mb-8">
                            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-orange-600 md:hidden">
                                <GraduationCap size={27} />
                            </div>

                            <p className="text-sm font-semibold uppercase tracking-wider text-orange-600">
                                Institute Portal
                            </p>

                            <h2 className="mt-2 text-3xl font-bold text-slate-900">
                                Welcome back
                            </h2>

                            <p className="mt-2 text-sm text-slate-500">
                                Sign in to access your institute account.
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            {/* Email */}
                            <div>
                                <label
                                    htmlFor="email"
                                    className="mb-2 block text-sm font-medium text-slate-700"
                                >
                                    Email Address
                                </label>

                                <div className="relative">
                                    <Mail
                                        size={18}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                    />

                                    <input
                                        id="email"
                                        type="email"
                                        autoComplete="username"
                                        placeholder="Enter your email address"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        disabled={loading}
                                        className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-100 disabled:cursor-not-allowed disabled:bg-slate-50"
                                    />
                                </div>
                            </div>

                            {/* Password */}
                            <div>
                                <label
                                    htmlFor="password"
                                    className="mb-2 block text-sm font-medium text-slate-700"
                                >
                                    Password
                                </label>

                                <div className="relative">
                                    <LockKeyhole
                                        size={18}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                    />

                                    <input
                                        id="password"
                                        type={showPassword ? "text" : "password"}
                                        autoComplete="current-password"
                                        placeholder="Enter your password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        disabled={loading}
                                        className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-10 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-100 disabled:cursor-not-allowed disabled:bg-slate-50"
                                    />

                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        disabled={loading}
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-700"
                                    >
                                        {showPassword ? (
                                            <EyeOff size={18} />
                                        ) : (
                                            <Eye size={18} />
                                        )}
                                    </button>
                                </div>
                            </div>

                            {/* Error */}
                            {error && (
                                <div
                                    role="alert"
                                    className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
                                >
                                    {error}
                                </div>
                            )}

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex w-full items-center justify-center gap-2 rounded-lg bg-orange-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 size={18} className="animate-spin" />
                                        Signing in...
                                    </>
                                ) : (
                                    <>
                                        Sign In
                                        <ArrowRight size={18} />
                                    </>
                                )}
                            </button>
                        </form>

                        <p className="mt-8 text-center text-xs text-slate-400">
                            Secure Institute Login Portal
                        </p>
                    </div>
                </div>
            </div>
        </main>
        </>
    );
}

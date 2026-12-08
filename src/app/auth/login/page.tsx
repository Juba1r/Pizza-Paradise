"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn, signOut, useSession, getSession } from "next-auth/react";
import { motion } from "framer-motion";
import {
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  ShieldCheck,
  LogOut,
  User as UserIcon,
} from "lucide-react";
import toast from "react-hot-toast";

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "14px 16px",
  borderRadius: "16px",
  background: "var(--bg-input)",
  border: "1px solid var(--border)",
  color: "var(--text-heading)",
  fontWeight: 600,
  fontSize: "0.9rem",
  outline: "none",
};

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");
  const { data: session, status } = useSession();

  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  const userRole = (session?.user as { role?: string } | undefined)?.role;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email: form.email.trim(),
        password: form.password,
        redirect: false,
      });

      if (res?.error) {
        toast.error("Invalid email or password");
        setLoading(false);
        return;
      }

      const freshSession = await getSession();
      const role = (freshSession?.user as { role?: string } | undefined)?.role;

      if (role === "ADMIN") {
        toast.success("Welcome back, Admin!");
        router.push(callbackUrl || "/admin");
      } else {
        toast.success(`Welcome back, ${freshSession?.user?.name || "friend"}!`);
        router.push(callbackUrl && !callbackUrl.startsWith("/admin") ? callbackUrl : "/menu");
      }
      router.refresh();
    } catch {
      toast.error("Unable to sign in right now");
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (email: string, password: string) => {
    setForm({ email, password });
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden pt-24 pb-12"
      style={{ background: "var(--bg-body)" }}
    >
      <div className="absolute inset-0 pointer-events-none">
        <motion.div
          animate={{ x: [0, 40, 0], y: [0, -30, 0] }}
          transition={{ duration: 10, repeat: Infinity }}
          className="absolute top-10 right-20 w-96 h-96 rounded-full opacity-10"
          style={{
            background: "radial-gradient(circle, var(--primary), transparent)",
          }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 120 }}
        className="relative z-10 w-full max-w-md mx-4"
      >
        <div
          className="rounded-[28px] p-8 shadow-xl"
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
          }}
        >
          <div className="text-center mb-6">
            <motion.span
              animate={{ rotate: [0, 10, -10, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="block text-5xl mb-3"
            >
              🍕
            </motion.span>
            <h1 className="text-2xl font-black">
              Welcome to{" "}
              <span style={{ color: "var(--primary)" }}>Paradise</span>
            </h1>
            <p
              className="text-sm mt-1 font-medium mb-0"
              style={{ color: "var(--text-muted)" }}
            >
              Sign in to your account
            </p>
          </div>

          {status === "authenticated" && session?.user ? (
            <div className="space-y-4">
              <div
                className="p-5 rounded-2xl text-center space-y-2"
                style={{
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border)",
                }}
              >
                <div className="flex items-center justify-center gap-2">
                  {userRole === "ADMIN" ? (
                    <ShieldCheck size={20} style={{ color: "var(--primary)" }} />
                  ) : (
                    <UserIcon size={20} style={{ color: "var(--secondary)" }} />
                  )}
                  <span
                    className="badge"
                    style={{
                      background:
                        userRole === "ADMIN"
                          ? "var(--primary)"
                          : "var(--secondary)",
                      color: "white",
                    }}
                  >
                    {userRole || "USER"}
                  </span>
                </div>
                <p
                  className="font-black text-base mb-0"
                  style={{ color: "var(--text-heading)" }}
                >
                  {session.user.name || session.user.email}
                </p>
                <p
                  className="text-xs font-medium mb-0"
                  style={{ color: "var(--text-muted)" }}
                >
                  {session.user.email}
                </p>
              </div>

              {userRole === "ADMIN" && (
                <button
                  type="button"
                  onClick={() => router.push("/admin")}
                  className="w-full btn-primary flex items-center justify-center gap-2 py-4 text-sm"
                >
                  <ShieldCheck size={18} /> Open Admin Panel
                </button>
              )}

              <button
                type="button"
                onClick={() => router.push("/menu")}
                className="w-full py-3.5 rounded-2xl font-bold text-sm transition-all cursor-pointer"
                style={{
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border)",
                  color: "var(--text-heading)",
                }}
              >
                Browse Menu
              </button>

              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/auth/login" })}
                className="w-full py-3 rounded-2xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer"
                style={{
                  background: "rgba(227,30,36,0.08)",
                  border: "1px solid rgba(227,30,36,0.25)",
                  color: "var(--primary)",
                }}
              >
                <LogOut size={15} /> Sign Out & Switch Account
              </button>
            </div>
          ) : (
            <>
              <div
                className="mb-6 p-3.5 rounded-2xl text-xs space-y-2"
                style={{
                  background: "rgba(0,141,68,0.08)",
                  border: "1px solid rgba(0,141,68,0.22)",
                  color: "var(--text-body)",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span
                      className="font-extrabold uppercase tracking-wider block text-[10px]"
                      style={{ color: "var(--secondary)" }}
                    >
                      Admin Demo Account
                    </span>
                    <span className="font-semibold">
                      admin@pizzaparadise.com / admin123
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      fillDemo("admin@pizzaparadise.com", "admin123")
                    }
                    className="px-3 py-1.5 rounded-xl font-extrabold text-[10px] uppercase tracking-wider text-white cursor-pointer shrink-0"
                    style={{ background: "var(--secondary)" }}
                  >
                    Fill Admin
                  </button>
                </div>
                <div
                  className="pt-2 flex items-center justify-between gap-2"
                  style={{ borderTop: "1px solid rgba(0,141,68,0.15)" }}
                >
                  <div>
                    <span
                      className="font-extrabold uppercase tracking-wider block text-[10px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Customer Demo Account
                    </span>
                    <span className="font-semibold">
                      user@pizzaparadise.com / user123
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      fillDemo("user@pizzaparadise.com", "user123")
                    }
                    className="px-3 py-1.5 rounded-xl font-extrabold text-[10px] uppercase tracking-wider cursor-pointer shrink-0"
                    style={{
                      background: "var(--bg-card)",
                      border: "1px solid var(--border)",
                      color: "var(--text-heading)",
                    }}
                  >
                    Fill User
                  </button>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    className="text-[10px] font-extrabold uppercase tracking-widest mb-2 block"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    style={inputStyle}
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label
                    className="text-[10px] font-extrabold uppercase tracking-widest mb-2 block"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={show ? "text" : "password"}
                      required
                      style={{ ...inputStyle, paddingRight: "48px" }}
                      placeholder="••••••••"
                      value={form.password}
                      onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                      }
                    />
                    <button
                      type="button"
                      onClick={() => setShow(!show)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {show ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <motion.button
                  whileHover={{ scale: loading ? 1 : 1.02 }}
                  whileTap={{ scale: loading ? 1 : 0.98 }}
                  type="submit"
                  disabled={loading}
                  className="w-full btn-primary flex items-center justify-center gap-2 py-4 text-base mt-2"
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" /> Signing in...
                    </>
                  ) : (
                    <>
                      Sign In <ArrowRight size={18} />
                    </>
                  )}
                </motion.button>
              </form>

              <div
                className="text-center mt-6 text-sm font-medium"
                style={{ color: "var(--text-muted)" }}
              >
                New customer?{" "}
                <Link
                  href="/auth/register"
                  className="font-bold transition-colors"
                  style={{ color: "var(--primary)" }}
                >
                  Create account
                </Link>
              </div>
            </>
          )}

          <div className="text-center mt-4">
            <Link
              href="/"
              className="text-xs font-medium transition-colors"
              style={{ color: "var(--text-muted)" }}
            >
              ← Back to home
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen flex items-center justify-center"
          style={{ background: "var(--bg-body)" }}
        >
          <Loader2 size={28} className="animate-spin" style={{ color: "var(--primary)" }} />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}

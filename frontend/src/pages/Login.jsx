import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, setToken, setUser } from "../api.js";
import { Icon, Spinner } from "../components/icons.jsx";
import { useToast } from "../components/Toast.jsx";

const DEMO = [
  { label: "Demo user", email: "user@example.com", password: "user12345" },
  { label: "Demo admin", email: "admin@example.com", password: "admin123" },
];

export default function Login() {
  const navigate = useNavigate();
  const toast = useToast();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "register") await api.register(email, password);
      const { access_token } = await api.login(email, password);
      setToken(access_token);
      setUser(await api.me());
      toast(mode === "register" ? "Account created — welcome to TicketBox" : "Welcome back");
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="animate-fade-up mx-auto grid max-w-4xl overflow-hidden rounded-3xl bg-white dark:bg-slate-900 shadow-lift ring-1 ring-slate-200 dark:ring-slate-700 lg:grid-cols-[1.1fr_1fr]">
      {/* Branding panel */}
      <section className="relative hidden overflow-hidden bg-ink px-10 py-12 text-white lg:block">
        <span className="absolute -left-20 -top-24 h-72 w-72 rounded-full bg-brand-600/50 blur-3xl" />
        <span className="absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-fuchsia-600/40 blur-3xl" />
        <div className="relative flex h-full flex-col">
          <span className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-fuchsia-600">
              <Icon name="ticket" className="h-5 w-5" />
            </span>
            <span className="text-xl font-extrabold tracking-tight">
              Ticket<span className="text-brand-100">Box</span>
            </span>
          </span>

          <h1 className="mt-14 text-4xl font-extrabold leading-[1.08] tracking-tight">
            Your seat is
            <br />
            waiting.
          </h1>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-slate-300">
            Browse upcoming concerts, conferences, matches and plays —
            with live seat counts, so what you see is what you get.
          </p>

          <ul className="mt-10 space-y-4 text-sm">
            {[
              ["ticket", "Two-step booking with a clear price summary"],
              ["shield", "JWT-secured accounts, admin-only event controls"],
              ["check", "Free cancellation until the event starts"],
            ].map(([icon, text]) => (
              <li key={text} className="flex items-center gap-3 text-slate-200">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <Icon name={icon} className="h-4 w-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>

          <Icon
            name="ticket"
            className="animate-float-slow absolute -bottom-4 right-2 h-28 w-28 text-white/10"
            strokeWidth={1}
          />
        </div>
      </section>

      {/* Form panel */}
      <section className="px-6 py-10 sm:px-10">
        <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
          {["login", "register"].map((m) => (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                setError("");
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold capitalize transition-all duration-200 ${
                mode === m ? "bg-white dark:bg-slate-700 text-ink dark:text-slate-100 shadow-sm" : "text-slate-500 dark:text-slate-400 hover:text-ink dark:hover:text-white"
              }`}
            >
              {m === "login" ? "Log in" : "Register"}
            </button>
          ))}
        </div>

        <h2 className="mt-7 text-2xl font-extrabold tracking-tight">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {mode === "login"
            ? "Log in to browse and book events."
            : "Register, then book your first tickets."}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input"
            />
          </div>
          <div>
            <label htmlFor="password" className="label">Password</label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="input"
            />
          </div>

          {error && (
            <p className="animate-fade-in rounded-xl bg-red-50 dark:bg-red-950 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:text-red-300 ring-1 ring-red-100 dark:ring-red-900">
              {error}
            </p>
          )}

          <button disabled={busy} className="btn-primary w-full py-3">
            {busy ? (
              <><Spinner /> Please wait…</>
            ) : (
              <>
                {mode === "login" ? "Log in" : "Create account"}
                <Icon name="arrowRight" className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 border-t border-dashed border-slate-200 dark:border-slate-700 pt-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
            Demo accounts — one click to fill
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {DEMO.map((demo) => (
              <button
                key={demo.email}
                onClick={() => {
                  setMode("login");
                  setEmail(demo.email);
                  setPassword(demo.password);
                  setError("");
                }}
                className="rounded-xl bg-slate-50 dark:bg-slate-800 px-3.5 py-3 text-left ring-1 ring-slate-200 dark:ring-slate-700 transition hover:bg-brand-50 hover:ring-brand-100 active:scale-[0.98]"
              >
                <span className="block text-sm font-bold">{demo.label}</span>
                <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{demo.email}</span>
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-400 dark:text-slate-500">
            Created by the seed script (<code>python seed.py</code>). Admin
            controls appear only for the admin account.
          </p>
        </div>
      </section>
    </div>
  );
}

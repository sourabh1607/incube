import { useEffect, useState } from "react";
import {
  Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate,
} from "react-router-dom";
import { api, clearToken, getToken, getUser, setUser } from "./api.js";
import { Icon } from "./components/icons.jsx";
import { ToastProvider } from "./components/Toast.jsx";
import Admin from "./pages/Admin.jsx";
import EventDetail from "./pages/EventDetail.jsx";
import Events from "./pages/Events.jsx";
import Login from "./pages/Login.jsx";
import MyBookings from "./pages/MyBookings.jsx";

function RequireAuth({ children }) {
  return getToken() ? children : <Navigate to="/login" replace />;
}

function RequireAdmin({ user, children }) {
  if (!getToken()) return <Navigate to="/login" replace />;
  // user is null while /auth/me is still loading; wait rather than
  // flashing a redirect at a real admin.
  if (user === null) return null;
  return user.is_admin ? children : <Navigate to="/" replace />;
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUserState] = useState(() => getUser());
  const [dark, setDark] = useState(
    () => document.documentElement.classList.contains("dark")
  );
  const loggedIn = Boolean(getToken());

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("ticket_theme", next ? "dark" : "light");
  }

  // Refresh the cached profile (and role) from the backend on load and
  // after login, so admin UI follows the server's word, not stale cache.
  useEffect(() => {
    if (!getToken()) {
      setUserState(null);
      return;
    }
    api
      .me()
      .then((me) => {
        setUser(me);
        setUserState(me);
      })
      .catch(() => {
        clearToken();
        setUserState(null);
        navigate("/login");
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname === "/login"]);

  function logout() {
    clearToken();
    setUserState(null);
    navigate("/login");
  }

  const linkClass = ({ isActive }) =>
    `nav-link ${isActive ? "nav-link-active" : ""}`;

  return (
    <ToastProvider>
      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 dark:border-slate-800 dark:bg-slate-900/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-fuchsia-600 text-white shadow-sm">
                <Icon name="ticket" className="h-5 w-5" />
              </span>
              <span className="text-lg font-extrabold tracking-tight">
                Ticket<span className="text-brand-600 dark:text-brand-100">Box</span>
              </span>
            </Link>

            <nav className="flex flex-wrap items-center gap-1">
              {loggedIn ? (
                <>
                  <NavLink to="/" end className={linkClass}>Events</NavLink>
                  <NavLink to="/bookings" className={linkClass}>My bookings</NavLink>
                  {user?.is_admin && (
                    <NavLink to="/admin" className={linkClass}>
                      <span className="inline-flex items-center gap-1.5">
                        <Icon name="shield" className="h-4 w-4" />
                        Admin
                      </span>
                    </NavLink>
                  )}
                  {user && (
                    <span className="ml-2 hidden items-center gap-2 border-l border-slate-200 dark:border-slate-700 pl-3 sm:flex">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 dark:bg-brand-600/30 text-xs font-extrabold uppercase text-brand-700 dark:text-brand-100">
                        {user.email.charAt(0)}
                      </span>
                      <span className="max-w-[160px] truncate text-sm font-medium text-slate-600 dark:text-slate-300">
                        {user.email}
                      </span>
                      {user.is_admin && (
                        <span className="badge bg-brand-600 text-white">Admin</span>
                      )}
                    </span>
                  )}
                  <button
                    onClick={logout}
                    className="nav-link inline-flex items-center gap-1.5"
                  >
                    <Icon name="logout" className="h-4 w-4" />
                    Log out
                  </button>
                </>
              ) : (
                <NavLink to="/login" className={linkClass}>Log in / Register</NavLink>
              )}
              <button
                onClick={toggleTheme}
                aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
                title={dark ? "Switch to light mode" : "Switch to dark mode"}
                className="ml-1 flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-ink active:scale-95 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <Icon
                  name={dark ? "sun" : "moon"}
                  className="h-5 w-5 transition-transform duration-300"
                />
              </button>
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
          <Routes>
            <Route path="/" element={<RequireAuth><Events /></RequireAuth>} />
            <Route path="/events/:id" element={<RequireAuth><EventDetail /></RequireAuth>} />
            <Route path="/login" element={<Login />} />
            <Route path="/bookings" element={<RequireAuth><MyBookings /></RequireAuth>} />
            <Route
              path="/admin"
              element={
                <RequireAdmin user={user}>
                  <Admin />
                </RequireAdmin>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <footer className="border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-slate-400 dark:text-slate-500">
            <span className="flex items-center gap-1.5 font-semibold text-slate-500 dark:text-slate-400">
              <Icon name="ticket" className="h-4 w-4" /> TicketBox
            </span>
            <span>Event Ticket Booking System · FastAPI + React + Tailwind</span>
          </div>
        </footer>
      </div>
    </ToastProvider>
  );
}

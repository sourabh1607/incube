import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { clearToken, getToken } from "./api.js";
import Admin from "./pages/Admin.jsx";
import EventDetail from "./pages/EventDetail.jsx";
import Events from "./pages/Events.jsx";
import Login from "./pages/Login.jsx";
import MyBookings from "./pages/MyBookings.jsx";

function RequireAuth({ children }) {
  return getToken() ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const navigate = useNavigate();
  useLocation(); // re-render on route change so the nav reflects login state
  const loggedIn = Boolean(getToken());

  function logout() {
    clearToken();
    navigate("/login");
  }

  const navLink = "rounded-full px-3 py-1.5 hover:bg-white/15 transition";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-gradient-to-r from-indigo-700 via-violet-700 to-fuchsia-600 text-white shadow">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <Link to="/" className="text-xl font-extrabold tracking-tight">
            🎟️ TicketBox
          </Link>
          <nav className="flex flex-wrap items-center gap-1 text-sm font-medium">
            {loggedIn && (
              <>
                <Link to="/" className={navLink}>Events</Link>
                <Link to="/bookings" className={navLink}>My bookings</Link>
                <Link to="/admin" className={navLink}>Admin</Link>
                <button onClick={logout} className={navLink}>Log out</button>
              </>
            )}
            {!loggedIn && (
              <Link to="/login" className={navLink}>Log in / Register</Link>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <Routes>
          <Route path="/" element={<RequireAuth><Events /></RequireAuth>} />
          <Route path="/events/:id" element={<RequireAuth><EventDetail /></RequireAuth>} />
          <Route path="/login" element={<Login />} />
          <Route path="/bookings" element={<RequireAuth><MyBookings /></RequireAuth>} />
          <Route path="/admin" element={<RequireAuth><Admin /></RequireAuth>} />
        </Routes>
      </main>

      <footer className="py-6 text-center text-xs text-slate-400">
        Event Ticket Booking System — FastAPI + React + Tailwind
      </footer>
    </div>
  );
}

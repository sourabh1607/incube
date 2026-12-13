import { Link, Route, Routes, useNavigate } from "react-router-dom";
import { clearToken, getToken } from "./api.js";
import Admin from "./pages/Admin.jsx";
import EventDetail from "./pages/EventDetail.jsx";
import Events from "./pages/Events.jsx";
import Login from "./pages/Login.jsx";
import MyBookings from "./pages/MyBookings.jsx";

export default function App() {
  const navigate = useNavigate();
  const loggedIn = Boolean(getToken());

  function logout() {
    clearToken();
    navigate("/");
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="bg-white shadow">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link to="/" className="text-lg font-bold">
            TicketBox
          </Link>
          <nav className="flex gap-4 text-sm">
            <Link to="/" className="hover:underline">
              Events
            </Link>
            {loggedIn && (
              <>
                <Link to="/bookings" className="hover:underline">
                  My bookings
                </Link>
                <Link to="/admin" className="hover:underline">
                  Admin
                </Link>
                <button onClick={logout} className="hover:underline">
                  Log out
                </button>
              </>
            )}
            {!loggedIn && (
              <Link to="/login" className="hover:underline">
                Log in
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <Routes>
          <Route path="/" element={<Events />} />
          <Route path="/events/:code" element={<EventDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/bookings" element={<MyBookings />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </main>
    </div>
  );
}

import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import ProfileModal from "./ProfileModal";

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const location = useLocation();
  const [showProfile, setShowProfile] = useState(false);

  const navLinks = [
    { to: "/explore", label: "ค้นหาสถานที่" },
    { to: "/trip-planner", label: "วางแผนทริป" },
    ...(isAuthenticated ? [{ to: "/favorites", label: "❤️ รายการโปรด" }] : []),
  ];

  return (
    <>
      <nav className="bg-linear-to-r from-teal-800 to-teal-700 sticky top-0 z-1000 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <Link to="/" className="flex items-center gap-2">
              <span className="text-2xl">🌴</span>
              <span className="text-2xl font-bold text-white tracking-wide">
                TripThai
              </span>
            </Link>

            <div className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    location.pathname === link.to
                      ? "bg-white/20 text-white"
                      : "text-teal-100 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-3">
              {isAuthenticated ? (
                <>
                  {user?.role === "admin" && (
                    <Link
                      to="/admin"
                      className="text-xs bg-amber-400 text-amber-900 px-3 py-1 rounded-full font-semibold"
                    >
                      Admin
                    </Link>
                  )}
                  <button
                    onClick={() => setShowProfile(true)}
                    className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-lg text-sm transition-colors cursor-pointer"
                  >
                    <span className="w-6 h-6 bg-amber-400 text-amber-900 rounded-full flex items-center justify-center text-xs font-bold">
                      {user?.name?.[0]?.toUpperCase()}
                    </span>
                    <span className="hidden sm:inline">{user?.name}</span>
                  </button>
                  <button
                    onClick={logout}
                    className="text-sm text-teal-200 hover:text-white transition-colors cursor-pointer"
                  >
                    ออกจากระบบ
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="text-teal-100 hover:text-white text-sm transition-colors cursor-pointer"
                  >
                    เข้าสู่ระบบ
                  </Link>
                  <Link
                    to="/register"
                    className="bg-amber-400 text-amber-900 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-amber-300 transition-colors cursor-pointer"
                  >
                    สมัครสมาชิก
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-1000 bg-teal-800 border-t border-teal-700 shadow-lg">
        <div className="flex justify-around items-center h-14">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`flex flex-col items-center justify-center flex-1 h-full text-xs font-medium transition-colors ${
                location.pathname === link.to
                  ? "text-amber-300"
                  : "text-teal-200 hover:text-white"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>
      </nav>

      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
    </>
  );
}

import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { clearAuthStorage, getStoredUser } from "../utils/authStorage";

const NAV_ITEMS = [
  // Admin-only
  {
    label: "Dashboard",
    to: "/dashboard",
    roles: ["admin"],
    icon: "📊",
  },
  // Warden & Admin
  {
    label: "Pending Approvals",
    to: "/approvals",
    roles: ["admin", "warden"],
    icon: "✅",
  },
  {
    label: "Students",
    to: "/students",
    roles: ["admin", "warden"],
    icon: "🎓",
  },
  {
    label: "Rooms & Allocations",
    to: "/rooms",
    roles: ["admin", "warden"],
    icon: "🏢",
  },
  {
    label: "Fee Structures",
    to: "/fees/structures",
    roles: ["admin", "warden"],
    icon: "💳",
  },
  {
    label: "Invoices",
    to: "/invoices",
    roles: ["admin", "warden"],
    icon: "🧾",
  },
  {
    label: "Payments",
    to: "/payments",
    roles: ["admin", "warden"],
    icon: "💰",
  },
  {
    label: "Visitor Logs",
    to: "/visitors",
    roles: ["admin", "warden"],
    icon: "🪪",
  },
  // Admin-only staff management
  {
    label: "Manage Wardens",
    to: "/wardens",
    roles: ["admin"],
    icon: "🛡️",
  },
  // Student-only
  {
    label: "Available Rooms",
    to: "/student/rooms",
    roles: ["student"],
    icon: "🛏️",
  },
  {
    label: "My Invoices",
    to: "/student/invoices",
    roles: ["student"],
    icon: "🧾",
  },
  {
    label: "My Payments",
    to: "/student/payments",
    roles: ["student"],
    icon: "💰",
  },
];

const DashboardLayout = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const user = getStoredUser() || { email: "User", role: "student" };
  const role = (user.role || "student").toLowerCase();

  const visibleLinks = NAV_ITEMS.filter((item) => item.roles.includes(role));

  const handleLogout = () => {
    clearAuthStorage();
    navigate("/login", { replace: true });
  };

  const linkClasses = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? "bg-[#2E75B6] text-white shadow-xs"
        : "text-blue-100 hover:bg-white/10 hover:text-white"
    }`;

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-800 font-['Inter',sans-serif] flex">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#1F4E79] text-white flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="px-5 py-4 border-b border-white/15 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-white text-[#1F4E79] font-['Poppins',sans-serif] font-bold text-xs flex items-center justify-center shrink-0">
              IUB
            </div>
            <div>
              <p className="font-['Poppins',sans-serif] font-bold text-sm leading-tight">
                IUB HMS
              </p>
              <p className="text-[11px] text-blue-200 capitalize">
                {role} Portal
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-blue-100 hover:text-white text-lg px-1"
            aria-label="Close menu"
          >
            ✕
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={linkClasses}
            >
              <span className="text-base" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Bottom User Info & Logout */}
        <div className="p-4 border-t border-white/15 space-y-3">
          <div className="rounded-lg bg-white/10 px-3 py-2.5">
            <p className="text-xs font-semibold text-white truncate">
              {user.email}
            </p>
            <p className="text-[11px] uppercase tracking-wider text-blue-200 mt-0.5">
              Role: {role}
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full rounded-lg border border-white/25 bg-white/10 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#E74C3C] hover:border-[#E74C3C] transition cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg border border-slate-300 px-2.5 py-1.5 text-slate-700 hover:bg-slate-50"
              aria-label="Open navigation menu"
            >
              ☰
            </button>
            <div>
              <h1 className="font-['Poppins',sans-serif] text-sm sm:text-base font-bold text-[#1F4E79]">
                The Islamia University of Bahawalpur
              </h1>
              <p className="hidden sm:block text-xs text-slate-500">
                Hostel Management System (HMS)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-semibold text-[#1F4E79] capitalize">
              {role}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="hidden sm:inline-flex rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Logout
            </button>
          </div>
        </header>

        {/* Active Page Outlet */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
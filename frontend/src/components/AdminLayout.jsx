import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { clearAuthStorage, getUserDisplayMeta } from "../utils/authStorage";

export const ADMIN_NAV = [
  { label: "Overview / Dashboard", to: "/dashboard" },
  { label: "Manage Wardens", to: "/admin/wardens" },
  { label: "Student Approvals", to: "/admin/approvals" },
  { label: "Student Directory", to: "/students" },
  { label: "Room Inventory", to: "/admin/rooms" },
  { label: "Fee Structures", to: "/admin/fees" },
  { label: "Invoices & Billing", to: "/admin/invoices" },
  { label: "Payment Records", to: "/admin/payments" },
  { label: "Visitor Logbook", to: "/admin/visitors" },
];

const AdminLayout = ({ children, subtitle = "Administrator Workspace" }) => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { fullName, idCode, initials, roleLabel } = getUserDisplayMeta();

  const todayLabel = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const handleLogout = () => {
    clearAuthStorage();
    navigate("/login", { replace: true });
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition ${
      isActive
        ? "bg-[#2E75B6] text-white shadow-2xs"
        : "text-blue-100 hover:bg-white/10 hover:text-white"
    }`;

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-800 font-['Inter',sans-serif] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-8 py-2.5 sm:py-3">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              className="lg:hidden rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0 cursor-pointer"
              aria-label="Toggle sidebar"
            >
              Menu
            </button>

            <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-lg bg-[#1F4E79] text-white font-['Poppins',sans-serif] font-bold text-[10px] sm:text-xs flex flex-col items-center justify-center leading-none shrink-0">
              <span>IUB</span>
              <span className="text-[7px] sm:text-[8px] tracking-wider text-blue-200">
                HMS
              </span>
            </div>

            <div className="min-w-0">
              <h1 className="font-['Poppins',sans-serif] text-sm sm:text-base font-bold text-[#1F4E79] leading-tight truncate">
                <span className="sm:hidden">IUB Hostel HMS</span>
                <span className="hidden sm:inline">
                  The Islamia University of Bahawalpur
                </span>
              </h1>
              <p className="hidden sm:block text-xs text-slate-500 truncate">
                Hostel Management System | Admin Dashboard
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-5 shrink-0">
            <div className="hidden md:flex items-center gap-2.5 text-xs text-slate-600">
              <span>{todayLabel}</span>
              <span className="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#2E75B6]">
                ADMINISTRATOR
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#1F4E79] text-white font-['Poppins',sans-serif] font-semibold text-xs flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-bold text-slate-800 leading-tight truncate max-w-[165px]">
                  {fullName}
                </p>
                <p className="text-[11px] text-slate-500">
                  {idCode || roleLabel || "Admin"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-300 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-red-50 hover:text-[#E74C3C] hover:border-red-200 transition cursor-pointer whitespace-nowrap"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Sidebar + Main Content */}
      <div className="flex-1 flex relative">
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-20 bg-slate-900/40 lg:hidden"
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-20 w-64 bg-[#1F4E79] text-white pt-20 lg:pt-5 px-3.5 pb-6 overflow-y-auto transition-transform duration-200 lg:static lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <nav className="space-y-1" aria-label="Admin navigation">
            {ADMIN_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/dashboard"}
                onClick={() => setSidebarOpen(false)}
                className={navLinkClass}
              >
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="flex-1 p-4 sm:p-7 max-w-7xl w-full mx-auto space-y-6">
          {children || <Outlet />}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;

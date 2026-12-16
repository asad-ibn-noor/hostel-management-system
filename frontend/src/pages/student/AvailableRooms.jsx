import { useEffect, useMemo, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { clearAuthStorage, getStoredUser } from "../../utils/authStorage";
import { fetchAvailableRooms } from "../../services/roomService";

const STUDENT_NAV = [
  { label: "My Dashboard", to: "/student/dashboard" },
  { label: "Available Rooms", to: "/student/rooms" },
  { label: "Fees & Invoices", to: "/student/invoices" },
  { label: "Payment History", to: "/student/payments" },
];

const AvailableRooms = () => {
  const navigate = useNavigate();
  const storedUser = getStoredUser();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBlock, setSelectedBlock] = useState("ALL");
  const [selectedType, setSelectedType] = useState("ALL");

  const todayLabel = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const loadRooms = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await fetchAvailableRooms();
      setRooms(data);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to load available rooms from the server."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRooms();
  }, []);

  const handleLogout = () => {
    clearAuthStorage();
    navigate("/login", { replace: true });
  };

  const blocks = useMemo(() => {
    const unique = new Set(
      rooms.map((r) => r.block).filter((b) => b !== undefined && b !== null && String(b).trim() !== "")
    );
    return ["ALL", ...Array.from(unique)];
  }, [rooms]);

  const roomTypes = useMemo(() => {
    const unique = new Set(
      rooms
        .map((r) => r.room_type)
        .filter((t) => t !== undefined && t !== null && String(t).trim() !== "")
    );
    return ["ALL", ...Array.from(unique)];
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rooms.filter((room) => {
      const matchesBlock =
        selectedBlock === "ALL" || String(room.block) === String(selectedBlock);
      const matchesType =
        selectedType === "ALL" ||
        String(room.room_type || "").toLowerCase() ===
          String(selectedType).toLowerCase();

      if (!matchesBlock || !matchesType) return false;
      if (!q) return true;

      const roomNum = String(room.room_number || "").toLowerCase();
      const block = String(room.block || "").toLowerCase();
      const type = String(room.room_type || "").toLowerCase();
      const floor = String(room.floor ?? "").toLowerCase();

      return (
        roomNum.includes(q) ||
        block.includes(q) ||
        type.includes(q) ||
        floor.includes(q)
      );
    });
  }, [rooms, searchQuery, selectedBlock, selectedType]);

  const totalOpenBeds = useMemo(() => {
    return filteredRooms.reduce((sum, room) => {
      const cap = Number(room.capacity) || 0;
      const occ = Number(room.current_occupancy) || 0;
      return sum + Math.max(0, cap - occ);
    }, 0);
  }, [filteredRooms]);

  const displayName = storedUser?.full_name || storedUser?.email || "Student";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
      isActive
        ? "bg-[#2E75B6] text-white shadow-2xs"
        : "text-blue-100 hover:bg-white/10 hover:text-white"
    }`;

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-800 font-['Inter',sans-serif] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-8 py-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              className="lg:hidden rounded-lg border border-slate-300 px-2.5 py-1.5 text-slate-700 hover:bg-slate-50"
              aria-label="Toggle sidebar"
            >
              ☰
            </button>

            <div className="h-10 w-10 rounded-lg bg-[#1F4E79] text-white font-['Poppins',sans-serif] font-bold text-xs flex flex-col items-center justify-center shrink-0">
              <span>IUB</span>
              <span className="text-[8px] tracking-wider text-blue-200">HMS</span>
            </div>

            <div>
              <h1 className="font-['Poppins',sans-serif] text-sm sm:text-base font-bold text-[#1F4E79] leading-tight">
                The Islamia University of Bahawalpur
              </h1>
              <p className="text-xs text-slate-500">
                Hostel Management System | Student Portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <div className="hidden md:flex items-center gap-2.5 text-xs text-slate-600">
              <span>{todayLabel}</span>
              <span className="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#2E75B6]">
                STUDENT
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-full bg-[#1F4E79] text-white font-['Poppins',sans-serif] font-semibold text-xs flex items-center justify-center shrink-0">
                {initials || "ST"}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-bold text-slate-800 leading-tight truncate max-w-[160px]">
                  {displayName}
                </p>
                <p className="text-[11px] text-slate-500 capitalize">
                  {storedUser?.role || "student"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-red-50 hover:text-[#E74C3C] hover:border-red-200 transition cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Sidebar + Content */}
      <div className="flex-1 flex relative">
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-20 bg-slate-900/40 lg:hidden"
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-20 w-64 bg-[#1F4E79] text-white pt-20 lg:pt-5 px-3.5 pb-6 flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <nav className="space-y-1.5">
            {STUDENT_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={navLinkClass}
              >
                <span aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="rounded-lg bg-white/10 border border-white/15 p-3 text-xs text-blue-100">
            <p className="font-semibold text-white">Room Availability</p>
            <p className="mt-0.5 text-[11px] text-blue-200">
              Allocations are assigned by hostel administration.
            </p>
          </div>
        </aside>

        <main className="flex-1 p-4 sm:p-7 max-w-6xl w-full mx-auto space-y-6">
          {/* Page Header & Summary Stats */}
          <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="font-['Poppins',sans-serif] text-xl sm:text-2xl font-bold text-slate-900">
                Available Rooms
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-500">
                Live rooms with vacant beds outside maintenance across blocks
              </p>
            </div>

            <div className="flex items-center gap-3 self-start sm:self-auto">
              <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2 text-right">
                <p className="text-[11px] font-medium text-slate-500">
                  Matching Rooms
                </p>
                <p className="font-['Poppins',sans-serif] text-base font-bold text-[#1F4E79]">
                  {filteredRooms.length}
                </p>
              </div>
              <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 px-3.5 py-2 text-right">
                <p className="text-[11px] font-medium text-emerald-700">
                  Vacant Beds
                </p>
                <p className="font-['Poppins',sans-serif] text-base font-bold text-[#27AE60]">
                  {totalOpenBeds}
                </p>
              </div>
            </div>
          </section>

          {/* Search & Filter Controls */}
          <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-2xs grid grid-cols-1 sm:grid-cols-4 gap-3.5">
            <div className="sm:col-span-2">
              <label
                htmlFor="room-search"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Search Room or Block
              </label>
              <input
                id="room-search"
                type="text"
                placeholder="e.g. 208, Block B, Double, Floor 2..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#2E75B6] focus:outline-none focus:ring-2 focus:ring-[#2E75B6]/20"
              />
            </div>

            <div>
              <label
                htmlFor="block-filter"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Block
              </label>
              <select
                id="block-filter"
                value={selectedBlock}
                onChange={(e) => setSelectedBlock(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-[#2E75B6] focus:outline-none focus:ring-2 focus:ring-[#2E75B6]/20"
              >
                {blocks.map((block) => (
                  <option key={block} value={block}>
                    {block === "ALL" ? "All Blocks" : block}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="type-filter"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Room Type
              </label>
              <select
                id="type-filter"
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-[#2E75B6] focus:outline-none focus:ring-2 focus:ring-[#2E75B6]/20"
              >
                {roomTypes.map((type) => (
                  <option key={type} value={type}>
                    {type === "ALL" ? "All Types" : type}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#E74C3C] font-medium flex items-center justify-between gap-4"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={loadRooms}
                className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-[#E74C3C] hover:bg-red-100 transition cursor-pointer shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {/* Available Rooms Grid */}
          {loading ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500 shadow-2xs">
              Loading available rooms from database...
            </div>
          ) : filteredRooms.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center shadow-2xs">
              <p className="text-sm font-semibold text-slate-700">
                No available rooms match your current filter.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Try clearing your search or switching block/type filters.
              </p>
              {(searchQuery || selectedBlock !== "ALL" || selectedType !== "ALL") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedBlock("ALL");
                    setSelectedType("ALL");
                  }}
                  className="mt-4 rounded-lg bg-[#1F4E79] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2E75B6] transition cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredRooms.map((room) => {
                const capacity = Number(room.capacity) || 0;
                const occupancy = Number(room.current_occupancy) || 0;
                const availableBeds = Math.max(0, capacity - occupancy);

                return (
                  <article
                    key={room.id}
                    className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between hover:border-[#2E75B6]/60 transition"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-xs font-semibold uppercase tracking-wide text-[#2E75B6]">
                            {room.block || "Block"}
                          </span>
                          <h3 className="font-['Poppins',sans-serif] text-lg font-bold text-slate-900 mt-0.5">
                            Room {room.room_number}
                          </h3>
                        </div>

                        <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-[#27AE60]">
                          {availableBeds} {availableBeds === 1 ? "Bed" : "Beds"} Open
                        </span>
                      </div>

                      <dl className="mt-4 space-y-2 text-xs sm:text-sm border-t border-slate-100 pt-3.5">
                        <div className="flex items-center justify-between">
                          <dt className="text-slate-500">Type</dt>
                          <dd className="font-semibold text-slate-800 capitalize">
                            {room.room_type || "—"}
                          </dd>
                        </div>

                        <div className="flex items-center justify-between">
                          <dt className="text-slate-500">Floor</dt>
                          <dd className="font-semibold text-slate-800">
                            {room.floor ?? "—"}
                          </dd>
                        </div>

                        <div className="flex items-center justify-between">
                          <dt className="text-slate-500">Occupancy</dt>
                          <dd className="font-semibold text-slate-800">
                            {occupancy} / {capacity} occupied
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>Available for Allocation</span>
                      <span className="font-semibold text-[#1F4E79]">
                        {availableBeds} vacant
                      </span>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </main>
      </div>
    </div>
  );
};

export default AvailableRooms;
import { useCallback, useEffect, useMemo, useState } from "react";
import WardenLayout from "../../components/WardenLayout";
import {
  fetchAllRooms,
  fetchFeeStructuresList,
} from "../../services/adminService";

const ROOM_TYPES = [
  { value: "single", label: "Single (1 Bed)" },
  { value: "double", label: "Double (2 Beds)" },
  { value: "triple", label: "Triple (3 Beds)" },
];

const formatPKR = (value) => {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return "PKR 0";
  return `PKR ${num.toLocaleString("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
};

const formatDate = (value) => {
  if (!value) return "Open-ended";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const getEffectiveBadge = (item) => {
  const today = new Date().toISOString().slice(0, 10);
  const from = String(item.effective_from || "").slice(0, 10);
  const to = item.effective_to ? String(item.effective_to).slice(0, 10) : null;

  if (from && today < from) {
    return {
      label: "Scheduled",
      className: "bg-sky-50 text-[#2E75B6] border-sky-200",
    };
  }
  if (to && today > to) {
    return {
      label: "Expired",
      className: "bg-slate-100 text-slate-600 border-slate-200",
    };
  }
  return {
    label: "Active",
    className: "bg-emerald-50 text-[#27AE60] border-emerald-200",
  };
};

const WardenFeeStructure = () => {
  const [structures, setStructures] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [feeData, roomData] = await Promise.all([
        fetchFeeStructuresList(),
        fetchAllRooms().catch(() => []),
      ]);
      setStructures(Array.isArray(feeData) ? feeData : []);
      setRooms(Array.isArray(roomData) ? roomData : []);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to load fee structures.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const roomCountsByType = useMemo(() => {
    return rooms.reduce((acc, room) => {
      const key = room.room_type || "other";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
  }, [rooms]);

  const filteredStructures = useMemo(() => {
    const q = search.trim().toLowerCase();
    return structures
      .filter((item) => {
        if (typeFilter !== "all" && item.room_type !== typeFilter) return false;
        if (!q) return true;
        return [
          item.room_type,
          item.monthly_fee,
          item.effective_from,
          item.effective_to,
        ].some((v) =>
          String(v ?? "")
            .toLowerCase()
            .includes(q),
        );
      })
      .sort((a, b) => {
        const dateDiff = String(b.effective_from || "").localeCompare(
          String(a.effective_from || ""),
        );
        return dateDiff !== 0
          ? dateDiff
          : Number(b.id ?? 0) - Number(a.id ?? 0);
      });
  }, [structures, typeFilter, search]);

  return (
    <WardenLayout subtitle="Fee Structures">
      {/* Header */}
      <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-['Poppins',sans-serif] text-lg sm:text-2xl font-bold text-slate-900">
            Fee Structures
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            View monthly hostel rates by room type and effective date windows (read-only).
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:border-[#2E75B6] disabled:opacity-60 transition cursor-pointer self-start sm:self-auto"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-[#E74C3C] font-medium flex items-center justify-between gap-3"
        >
          <span className="min-w-0">{error}</span>
          <button
            type="button"
            onClick={loadData}
            className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-[#E74C3C] cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Room Type Inventory Summary */}
      <section className="grid grid-cols-3 gap-3 sm:gap-5">
        {ROOM_TYPES.map((rt) => (
          <div
            key={rt.value}
            className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5 shadow-2xs min-w-0"
          >
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 capitalize truncate">
              {rt.value} Rooms
            </p>
            <p className="mt-1 font-['Poppins',sans-serif] text-lg sm:text-2xl font-bold text-[#1F4E79]">
              {loading ? "..." : (roomCountsByType[rt.value] ?? 0)}
            </p>
            <p className="mt-1 text-[11px] sm:text-xs text-slate-500 truncate">
              {rt.label}
            </p>
          </div>
        ))}
      </section>

      {/* Filters & Table/Cards */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {["all", "single", "double", "triple"].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTypeFilter(type)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition cursor-pointer ${
                  typeFilter === type
                    ? "bg-[#1F4E79] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {type === "all" ? "All Types" : type}
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="Search fee or date..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-64 rounded-lg border border-slate-300 px-3.5 py-2 text-xs sm:text-sm"
          />
        </div>

        {loading ? (
          <p className="py-10 text-center text-xs sm:text-sm text-slate-500">
            Loading fee structures...
          </p>
        ) : filteredStructures.length === 0 ? (
          <p className="py-10 text-center text-xs sm:text-sm text-slate-500">
            No fee structures match the current filter.
          </p>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="sm:hidden divide-y divide-slate-100">
              {filteredStructures.map((item) => {
                const badge = getEffectiveBadge(item);
                return (
                  <div key={item.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900 capitalize">
                          {item.room_type} Room
                        </p>
                        <p className="text-sm font-semibold text-[#27AE60]">
                          {formatPKR(item.monthly_fee)} / month
                        </p>
                      </div>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500">
                      Effective: {formatDate(item.effective_from)} →{" "}
                      {formatDate(item.effective_to)}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Room Type</th>
                    <th className="py-3 px-4">Monthly Fee</th>
                    <th className="py-3 px-4">Effective From</th>
                    <th className="py-3 px-4">Effective To</th>
                    <th className="py-3 px-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredStructures.map((item) => {
                    const badge = getEffectiveBadge(item);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-6 font-semibold text-slate-900 capitalize">
                          {item.room_type}
                        </td>
                        <td className="py-3 px-4 font-semibold text-[#27AE60]">
                          {formatPKR(item.monthly_fee)}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {formatDate(item.effective_from)}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {formatDate(item.effective_to)}
                        </td>
                        <td className="py-3 px-6 text-right whitespace-nowrap">
                          <span
                            className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </WardenLayout>
  );
};

export default WardenFeeStructure;
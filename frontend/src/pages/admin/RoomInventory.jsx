import { useCallback, useEffect, useMemo, useState } from "react";
import AdminLayout from "../../components/AdminLayout";
import {
  allocateRoom,
  createRoomItem,
  deleteRoomItem,
  fetchAllRooms,
  fetchRoomDetails,
  fetchStudentsList,
  setRoomMaintenanceStatus,
  transferRoom,
  updateRoomItem,
} from "../../services/adminService";

const ROOM_TYPE_CAPACITY = {
  single: 1,
  double: 2,
  triple: 3,
};

const RoomInventory = () => {
  const [rooms, setRooms] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [blockFilter, setBlockFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Create / Edit modal
  const [roomModal, setRoomModal] = useState(null); // null | { mode: "create" | "edit", room?: object }
  const [roomForm, setRoomForm] = useState({
    room_number: "",
    block: "",
    floor: "1",
    room_type: "double",
    capacity: "2",
  });
  const [savingRoom, setSavingRoom] = useState(false);

  // Allocate modal
  const [allocateTargetRoom, setAllocateTargetRoom] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [allocating, setAllocating] = useState(false);

  // Transfer modal
  const [transferSource, setTransferSource] = useState(null); // { student, fromRoom }
  const [targetRoomId, setTargetRoomId] = useState("");
  const [transferNotes, setTransferNotes] = useState("");
  const [transferring, setTransferring] = useState(false);

  // Room occupants detail modal
  const [detailRoom, setDetailRoom] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const loadRoomsAndStudents = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [roomsData, studentsRes] = await Promise.all([
        fetchAllRooms(),
        fetchStudentsList({ page: 1, limit: 200 }).catch(() => ({ students: [] })),
      ]);
      setRooms(Array.isArray(roomsData) ? roomsData : []);
      setStudents(Array.isArray(studentsRes?.students) ? studentsRes.students : []);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to load room inventory."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoomsAndStudents();
  }, [loadRoomsAndStudents]);

  const blocks = useMemo(() => {
    const set = new Set(rooms.map((r) => r.block).filter(Boolean));
    return Array.from(set).sort();
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rooms.filter((room) => {
      if (blockFilter !== "all" && room.block !== blockFilter) return false;
      if (typeFilter !== "all" && room.room_type !== typeFilter) return false;

      const occ = Number(room.current_occupancy ?? 0);
      const cap = Number(room.capacity ?? 0);
      if (statusFilter === "maintenance" && !room.is_maintenance) return false;
      if (statusFilter === "available" && (room.is_maintenance || occ >= cap)) return false;
      if (statusFilter === "full" && occ < cap) return false;

      if (!q) return true;
      return [room.room_number, room.block, room.room_type, room.floor]
        .some((v) => String(v ?? "").toLowerCase().includes(q));
    });
  }, [rooms, search, blockFilter, typeFilter, statusFilter]);

  const assignableStudents = useMemo(
    () =>
      students.filter(
        (s) => s.status === "active" && !(s.Allocations && s.Allocations.length > 0)
      ),
    [students]
  );

  const openCreateModal = () => {
    setRoomForm({
      room_number: "",
      block: "",
      floor: "1",
      room_type: "double",
      capacity: "2",
    });
    setRoomModal({ mode: "create" });
  };

  const openEditModal = (room) => {
    setRoomForm({
      room_number: room.room_number || "",
      block: room.block || "",
      floor: String(room.floor ?? 1),
      room_type: room.room_type || "double",
      capacity: String(room.capacity ?? ROOM_TYPE_CAPACITY[room.room_type] ?? 2),
    });
    setRoomModal({ mode: "edit", room });
  };

  const handleSaveRoom = async (e) => {
    e.preventDefault();
    try {
      setSavingRoom(true);
      setError("");
      setFeedback("");

      const payload = {
        room_number: roomForm.room_number.trim(),
        block: roomForm.block.trim(),
        floor: Number(roomForm.floor) || 1,
        room_type: roomForm.room_type,
        capacity: ROOM_TYPE_CAPACITY[roomForm.room_type] ?? Number(roomForm.capacity) ?? 1,
      };

      if (roomModal?.mode === "edit" && roomModal.room?.id) {
        await updateRoomItem(roomModal.room.id, payload);
        setFeedback(`Updated Room ${payload.block}-${payload.room_number}.`);
      } else {
        await createRoomItem(payload);
        setFeedback(`Created Room ${payload.block}-${payload.room_number}.`);
      }

      setRoomModal(null);
      await loadRoomsAndStudents();
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to save room."
      );
    } finally {
      setSavingRoom(false);
    }
  };

  const handleToggleMaintenance = async (room) => {
    try {
      setBusyId(room.id);
      setError("");
      setFeedback("");
      await setRoomMaintenanceStatus(room.id, !room.is_maintenance);
      setFeedback(
        `Room ${room.block}-${room.room_number} ${
          !room.is_maintenance ? "placed in maintenance" : "returned to service"
        }.`
      );
      await loadRoomsAndStudents();
    } catch (err) {
      setError(
        err?.response?.data?.error || "Failed to update maintenance status."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteRoom = async (room) => {
    try {
      setBusyId(room.id);
      setError("");
      setFeedback("");
      await deleteRoomItem(room.id);
      setFeedback(`Deleted Room ${room.block}-${room.room_number}.`);
      await loadRoomsAndStudents();
    } catch (err) {
      setError(err?.response?.data?.error || "Failed to delete room.");
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenRoomDetails = async (roomId) => {
    try {
      setLoadingDetail(true);
      setError("");
      const data = await fetchRoomDetails(roomId);
      setDetailRoom(data);
    } catch (err) {
      setError(err?.response?.data?.error || "Failed to load room occupants.");
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleAllocateSubmit = async (e) => {
    e.preventDefault();
    if (!allocateTargetRoom?.id || !selectedStudentId) return;
    try {
      setAllocating(true);
      setError("");
      setFeedback("");
      await allocateRoom(allocateTargetRoom.id, Number(selectedStudentId));
      setFeedback(
        `Allocated student to Room ${allocateTargetRoom.block}-${allocateTargetRoom.room_number}.`
      );
      setAllocateTargetRoom(null);
      setSelectedStudentId("");
      await loadRoomsAndStudents();
    } catch (err) {
      setError(err?.response?.data?.error || "Failed to allocate student.");
    } finally {
      setAllocating(false);
    }
  };

  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    if (!transferSource?.student?.id || !targetRoomId) return;
    const fromRoomId = transferSource.fromRoom?.id;
    try {
      setTransferring(true);
      setError("");
      setFeedback("");
      await transferRoom({
        student_id: transferSource.student.id,
        new_room_id: Number(targetRoomId),
        notes: transferNotes.trim() || undefined,
      });
      setFeedback(`Transferred ${transferSource.student.full_name}.`);
      setTransferSource(null);
      setTargetRoomId("");
      setTransferNotes("");
      await loadRoomsAndStudents();
      if (fromRoomId) {
        await handleOpenRoomDetails(fromRoomId);
      }
    } catch (err) {
      setError(err?.response?.data?.error || "Failed to transfer student.");
    } finally {
      setTransferring(false);
    }
  };

  const editingOccupancy = Number(roomModal?.room?.current_occupancy ?? 0);

  return (
    <AdminLayout subtitle="Room Inventory">
      {/* Header */}
      <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-['Poppins',sans-serif] text-lg sm:text-2xl font-bold text-slate-900">
            Room Inventory &amp; Allocations
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Manage rooms, maintenance mode, bed allocations, and transfers.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadRoomsAndStudents}
            disabled={loading}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:border-[#2E75B6] disabled:opacity-60 transition cursor-pointer"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="rounded-lg bg-[#1F4E79] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#2E75B6] transition cursor-pointer"
          >
            Add Room
          </button>
        </div>
      </section>

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm text-[#27AE60] font-medium"
        >
          {feedback}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-[#E74C3C] font-medium flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={loadRoomsAndStudents}
            className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-[#E74C3C] cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Filters & List */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            placeholder="Search room or block..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="lg:col-span-2 rounded-lg border border-slate-300 px-3.5 py-2 text-xs sm:text-sm"
          />
          <select
            value={blockFilter}
            onChange={(e) => setBlockFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
          >
            <option value="all">All Blocks</option>
            {blocks.map((b) => (
              <option key={b} value={b}>
                Block {b}
              </option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
          >
            <option value="all">All Types</option>
            <option value="single">Single</option>
            <option value="double">Double</option>
            <option value="triple">Triple</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="available">Available</option>
            <option value="full">Full</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>

        {loading ? (
          <p className="py-10 text-center text-xs sm:text-sm text-slate-500">
            Loading rooms...
          </p>
        ) : filteredRooms.length === 0 ? (
          <p className="py-10 text-center text-xs sm:text-sm text-slate-500">
            No rooms match the current filters.
          </p>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="sm:hidden divide-y divide-slate-100">
              {filteredRooms.map((room) => {
                const occ = Number(room.current_occupancy ?? 0);
                const cap = Number(room.capacity ?? 0);
                const busy = busyId === room.id;

                return (
                  <div key={room.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          Block {room.block} · Room {room.room_number}
                        </p>
                        <p className="text-xs text-slate-500 capitalize">
                          Floor {room.floor} · {room.room_type} · {occ}/{cap} beds
                        </p>
                      </div>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase ${
                          room.is_maintenance
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : occ >= cap
                            ? "bg-red-50 text-[#E74C3C] border-red-200"
                            : "bg-emerald-50 text-[#27AE60] border-emerald-200"
                        }`}
                      >
                        {room.is_maintenance ? "Maintenance" : occ >= cap ? "Full" : "Open"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => handleOpenRoomDetails(room.id)}
                        className="rounded-lg border border-slate-300 py-1.5 font-semibold text-slate-700 cursor-pointer"
                      >
                        Occupants
                      </button>
                      <button
                        type="button"
                        disabled={room.is_maintenance || occ >= cap}
                        onClick={() => {
                          setAllocateTargetRoom(room);
                          setSelectedStudentId("");
                        }}
                        className="rounded-lg bg-[#1F4E79] py-1.5 font-semibold text-white disabled:opacity-50 cursor-pointer"
                      >
                        Allocate
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(room)}
                        className="rounded-lg border border-blue-200 bg-blue-50 py-1.5 font-semibold text-[#1F4E79] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleMaintenance(room)}
                        className="rounded-lg border border-amber-200 bg-amber-50 py-1.5 font-semibold text-amber-800 disabled:opacity-50 cursor-pointer"
                      >
                        {room.is_maintenance ? "End Maint." : "Maintenance"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Room</th>
                    <th className="py-3 px-4">Floor</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Occupancy</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredRooms.map((room) => {
                    const occ = Number(room.current_occupancy ?? 0);
                    const cap = Number(room.capacity ?? 0);
                    const busy = busyId === room.id;

                    return (
                      <tr key={room.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-6 font-semibold text-slate-900">
                          Block {room.block} · {room.room_number}
                        </td>
                        <td className="py-3 px-4 text-slate-600">{room.floor}</td>
                        <td className="py-3 px-4 text-slate-600 capitalize">
                          {room.room_type}
                        </td>
                        <td className="py-3 px-4 text-slate-700 font-medium">
                          {occ} / {cap}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase ${
                              room.is_maintenance
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : occ >= cap
                                ? "bg-red-50 text-[#E74C3C] border-red-200"
                                : "bg-emerald-50 text-[#27AE60] border-emerald-200"
                            }`}
                          >
                            {room.is_maintenance
                              ? "Maintenance"
                              : occ >= cap
                              ? "Full"
                              : "Available"}
                          </span>
                        </td>
                        <td className="py-3 px-6 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleOpenRoomDetails(room.id)}
                            className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            Occupants
                          </button>
                          <button
                            type="button"
                            disabled={room.is_maintenance || occ >= cap}
                            onClick={() => {
                              setAllocateTargetRoom(room);
                              setSelectedStudentId("");
                            }}
                            className="rounded-lg bg-[#1F4E79] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#2E75B6] disabled:opacity-40 cursor-pointer"
                          >
                            Allocate
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(room)}
                            className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#1F4E79] cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleToggleMaintenance(room)}
                            className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 disabled:opacity-50 cursor-pointer"
                          >
                            {room.is_maintenance ? "End Maint." : "Maintenance"}
                          </button>
                          <button
                            type="button"
                            disabled={busy || occ > 0}
                            onClick={() => handleDeleteRoom(room)}
                            className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-[#E74C3C] disabled:opacity-40 cursor-pointer"
                          >
                            Delete
                          </button>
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

      {/* Create / Edit Room Modal */}
      {roomModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setRoomModal(null)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 shadow-lg space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-900">
                {roomModal.mode === "edit" ? "Edit Room" : "Add New Room"}
              </h3>
              <button
                type="button"
                onClick={() => setRoomModal(null)}
                className="text-xs font-semibold text-slate-500 cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSaveRoom} className="space-y-3 text-xs sm:text-sm">
              <input
                required
                placeholder="Room Number (e.g. 101)"
                value={roomForm.room_number}
                onChange={(e) =>
                  setRoomForm({ ...roomForm, room_number: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Block (e.g. A)"
                  value={roomForm.block}
                  onChange={(e) =>
                    setRoomForm({ ...roomForm, block: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
                <input
                  required
                  type="number"
                  min="0"
                  placeholder="Floor"
                  value={roomForm.floor}
                  onChange={(e) =>
                    setRoomForm({ ...roomForm, floor: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <select
                disabled={roomModal.mode === "edit" && editingOccupancy > 0}
                value={roomForm.room_type}
                onChange={(e) => {
                  const nextType = e.target.value;
                  setRoomForm({
                    ...roomForm,
                    room_type: nextType,
                    capacity: String(ROOM_TYPE_CAPACITY[nextType] ?? 2),
                  });
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white disabled:bg-slate-100 disabled:text-slate-500"
              >
                <option value="single">Single (1 Bed)</option>
                <option value="double">Double (2 Beds)</option>
                <option value="triple">Triple (3 Beds)</option>
              </select>
              {roomModal.mode === "edit" && editingOccupancy > 0 && (
                <p className="text-xs text-amber-700">
                  Room type is locked while {editingOccupancy} student(s) are occupying this room.
                </p>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRoomModal(null)}
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRoom}
                  className="rounded-lg bg-[#1F4E79] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2E75B6] disabled:opacity-60 cursor-pointer"
                >
                  {savingRoom ? "Saving..." : "Save Room"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Allocate Student Modal */}
      {allocateTargetRoom && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setAllocateTargetRoom(null)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 shadow-lg space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-900">
                Allocate Room {allocateTargetRoom.block}-{allocateTargetRoom.room_number}
              </h3>
              <button
                type="button"
                onClick={() => setAllocateTargetRoom(null)}
                className="text-xs font-semibold text-slate-500 cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleAllocateSubmit} className="space-y-3 text-xs sm:text-sm">
              <select
                required
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
              >
                <option value="">Select an active unassigned student...</option>
                {assignableStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} ({s.student_id_no})
                  </option>
                ))}
              </select>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAllocateTargetRoom(null)}
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={allocating || !selectedStudentId}
                  className="rounded-lg bg-[#1F4E79] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2E75B6] disabled:opacity-60 cursor-pointer"
                >
                  {allocating ? "Allocating..." : "Allocate"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Room Occupants Modal */}
      {(detailRoom || loadingDetail) && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setDetailRoom(null)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 shadow-lg space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-900">
                {detailRoom
                  ? `Block ${detailRoom.block} · Room ${detailRoom.room_number}`
                  : "Room Occupants"}
              </h3>
              <button
                type="button"
                onClick={() => setDetailRoom(null)}
                className="text-xs font-semibold text-slate-500 cursor-pointer"
              >
                Close
              </button>
            </div>

            {loadingDetail ? (
              <p className="text-sm text-slate-500">Loading occupants...</p>
            ) : (detailRoom?.Allocations || []).length === 0 ? (
              <p className="text-sm text-slate-500">No active students in this room.</p>
            ) : (
              <ul className="divide-y divide-slate-100 text-xs sm:text-sm">
                {detailRoom.Allocations.map((alloc) => (
                  <li
                    key={alloc.id}
                    className="py-2.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">
                        {alloc.Student?.full_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {alloc.Student?.student_id_no}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setTransferSource({
                          student: alloc.Student,
                          fromRoom: detailRoom,
                        });
                        setTargetRoomId("");
                        setTransferNotes("");
                      }}
                      className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#1F4E79] cursor-pointer"
                    >
                      Transfer
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Transfer Student Modal */}
      {transferSource && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setTransferSource(null)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 shadow-lg space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-900">
                Transfer {transferSource.student?.full_name}
              </h3>
              <button
                type="button"
                onClick={() => setTransferSource(null)}
                className="text-xs font-semibold text-slate-500 cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleTransferSubmit} className="space-y-3 text-xs sm:text-sm">
              <select
                required
                value={targetRoomId}
                onChange={(e) => setTargetRoomId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
              >
                <option value="">Select destination room...</option>
                {rooms
                  .filter(
                    (r) =>
                      !r.is_maintenance &&
                      r.id !== transferSource.fromRoom?.id &&
                      Number(r.current_occupancy ?? 0) < Number(r.capacity ?? 0)
                  )
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      Block {r.block} · Room {r.room_number} ({r.current_occupancy ?? 0}/{r.capacity})
                    </option>
                  ))}
              </select>

              <input
                placeholder="Transfer notes (optional)"
                value={transferNotes}
                onChange={(e) => setTransferNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTransferSource(null)}
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={transferring || !targetRoomId}
                  className="rounded-lg bg-[#1F4E79] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2E75B6] disabled:opacity-60 cursor-pointer"
                >
                  {transferring ? "Transferring..." : "Confirm Transfer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default RoomInventory;
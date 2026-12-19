import api from "./api";

const toArray = (data, keys = []) => {
  if (Array.isArray(data)) return data;
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }
  return [];
};

export const fetchAdminOverview = async () => {
  const [occRes, payRes, visRes, pendingRes] = await Promise.allSettled([
    api.get("/dashboard/occupancy"),
    api.get("/dashboard/payments"),
    api.get("/dashboard/visitors"),
    api.get("/users/pending"),
  ]);

  const occ = occRes.status === "fulfilled" ? occRes.value?.data || {} : {};
  const pay = payRes.status === "fulfilled" ? payRes.value?.data || {} : {};
  const vis = visRes.status === "fulfilled" ? visRes.value?.data || {} : {};
  const pendingStudents =
    pendingRes.status === "fulfilled" ? toArray(pendingRes.value?.data) : [];

  return {
    overall: occ.overall || {
      total_capacity: 0,
      total_occupied: 0,
      total_available: 0,
      occupancy_rate: "0%",
    },
    breakdown: Array.isArray(occ.breakdown) ? occ.breakdown : [],
    paymentsStats: {
      total_revenue: Number(pay.total_revenue ?? 0),
      pending_dues: Number(pay.pending_dues ?? 0),
      monthly_trend: Array.isArray(pay.monthly_trend) ? pay.monthly_trend : [],
    },
    visitorStats: {
      dailyCounts: Array.isArray(vis.dailyCounts) ? vis.dailyCounts : [],
      peakHours: Array.isArray(vis.peakHours) ? vis.peakHours : [],
    },
    pendingStudents,
  };
};

export const exportDashboardCsv = async () => {
  const response = await api.get("/dashboard/export", { responseType: "blob" });
  return response.data;
};

export const createWardenAccount = (payload) => api.post("/users/warden", payload);
export const deleteWardenAccount = (id) => api.delete(`/users/warden/${id}`);
export const fetchWardensList = async () => {
  const { data } = await api.get("/users/wardens");
  return toArray(data, ["wardens", "users", "staff"]);
};

export const fetchPendingStudents = async () => {
  const { data } = await api.get("/users/pending");
  return toArray(data);
};
export const fetchPendingStudentsList = async () => {
  const { data } = await api.get("/users/pending");
  return toArray(data, ["pending", "students", "users"]);
};
export const approveStudentApplication = (userId) =>
  api.patch(`/users/${userId}/approve`);
export const rejectStudentApplication = (userId) =>
  api.delete(`/users/${userId}/reject`);

export const fetchStudentsList = async (params = { page: 1, limit: 20 }) => {
  const { data } = await api.get("/students", { params });
  return {
    students: toArray(data, ["students"]),
    totalItems: data?.totalItems ?? 0,
    totalPages: data?.totalPages ?? 1,
    currentPage: data?.currentPage ?? 1,
  };
};
export const searchStudentsList = async (q) => {
  const { data } = await api.get("/students/search", { params: { q } });
  return toArray(data);
};
export const fetchStudentsDirectory = async ({
  page = 1,
  limit = 10,
  q = "",
} = {}) => {
  const trimmed = q.trim();
  if (trimmed) {
    const list = await searchStudentsList(trimmed);
    return {
      students: list,
      totalItems: list.length,
      totalPages: 1,
      currentPage: 1,
    };
  }

  const res = await fetchStudentsList({ page, limit });
  return {
    students: res.students,
    totalItems: Number(res.totalItems ?? 0),
    totalPages: Math.max(1, Number(res.totalPages ?? 1)),
    currentPage: Number(res.currentPage ?? page),
  };
};
export const fetchStudentDetails = async (studentId) => {
  const { data } = await api.get(`/students/${studentId}`);
  return data;
};
export const updateStudentRecord = (id, payload) =>
  api.put(`/students/${id}`, payload);
export const checkoutStudentRecord = (id) =>
  api.put(`/students/${id}/checkout`);
export const checkoutStudentAccount = (studentId) =>
  api.put(`/students/${studentId}/checkout`);

export const createRoomItem = (payload) => api.post("/rooms", payload);
export const fetchAllRooms = async () => {
  const { data } = await api.get("/rooms");
  return toArray(data);
};
export const fetchAvailableRoomsList = async () => {
  const { data } = await api.get("/rooms/availablerooms");
  return toArray(data);
};

export const fetchRoomDetails = async (roomId) => {
  const { data } = await api.get(`/rooms/${roomId}`);
  return data;
};

export const updateRoomItem = (id, payload) => api.put(`/rooms/${id}`, payload);
export const deleteRoomItem = (id) => api.delete(`/rooms/${id}`);
export const setRoomMaintenanceStatus = (id, is_maintenance) =>
  api.patch(`/rooms/${id}/maintenance`, { is_maintenance });
export const allocateRoom = (roomId, student_id) =>
  api.post(`/rooms/${roomId}/allocate`, { student_id });
export const transferRoom = ({ student_id, new_room_id, notes }) =>
  api.put("/rooms/transfer", { student_id, new_room_id, notes });

export const createFeeStructureItem = (payload) =>
  api.post("/fees/structures", payload);
export const fetchFeeStructuresList = async () => {
  const { data } = await api.get("/fees/structures");
  return toArray(data);
};
export const deleteFeeStructureItem = (id) =>
  api.delete(`/fees/structures/${id}`);

export const generateMonthlyInvoices = ({ target_month }) =>
  api.post("/invoices/generate", { target_month });
export const fetchInvoicesList = async (params = {}) => {
  const { data } = await api.get("/invoices", { params });
  return toArray(data);
};

export const createPaymentRecord = (payload) => api.post("/payments", payload);
export const fetchPaymentsList = async (params = {}) => {
  const { data } = await api.get("/payments", { params });
  return toArray(data);
};

export const logVisitorEntry = (payload) => api.post("/visitors", payload);
export const logVisitorExit = (id) => api.put(`/visitors/${id}/checkout`);
export const fetchActiveVisitorsList = async () => {
  const { data } = await api.get("/visitors/active");
  return toArray(data);
};
export const fetchVisitorHistoryList = async (params = {}) => {
  const { data } = await api.get("/visitors", { params });
  return {
    visitors: toArray(data, ["visitors"]),
    totalItems: data?.totalItems ?? 0,
    totalPages: data?.totalPages ?? 1,
    currentPage: data?.currentPage ?? 1,
  };
};
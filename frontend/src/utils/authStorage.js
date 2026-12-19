const TOKEN_KEY = "hms_token";
const USER_KEY = "hms_user";

export const getStoredToken = () => {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
};

export const getStoredUser = () => {
  const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const setAuthSession = ({ token, user, remember = true }) => {
  const targetStorage = remember ? localStorage : sessionStorage;
  const otherStorage = remember ? sessionStorage : localStorage;

  otherStorage.removeItem(TOKEN_KEY);
  otherStorage.removeItem(USER_KEY);

  targetStorage.setItem(TOKEN_KEY, token);
  targetStorage.setItem(USER_KEY, JSON.stringify(user || {}));
};

export const updateStoredUser = (patch = {}) => {
  const existing = getStoredUser() || {};
  const merged = { ...existing, ...patch };
  const serialized = JSON.stringify(merged);

  if (localStorage.getItem(TOKEN_KEY)) {
    localStorage.setItem(USER_KEY, serialized);
  } else if (sessionStorage.getItem(TOKEN_KEY)) {
    sessionStorage.setItem(USER_KEY, serialized);
  } else {
    localStorage.setItem(USER_KEY, serialized);
  }

  return merged;
};

export const clearAuthStorage = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
};

export const getDefaultRouteForRole = (role) => {
  switch ((role || "").toLowerCase()) {
    case "admin":
      return "/dashboard";
    case "warden":
      return "/warden/dashboard";
    case "student":
      return "/student/dashboard";
    default:
      return "/login";
  }
};

export const getUserDisplayMeta = (user = getStoredUser()) => {
  if (!user) {
    return {
      fullName: "Guest",
      idCode: "",
      initials: "G",
      roleLabel: "",
    };
  }

  const fullName = user.full_name || user.email || "User";
  const idCode =
    user.student_id_no ||
    user.employee_id_no ||
    (user.student_id ? `SID-${user.student_id}` : "") ||
    (user.staff_id ? `EMP-${user.staff_id}` : "");

  const initials = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const roleLabel =
    user.designation ||
    (user.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : "");

  return {
    fullName,
    idCode,
    initials: initials || "U",
    roleLabel,
  };
};
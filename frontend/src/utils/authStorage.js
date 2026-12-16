export const getStoredToken = () => {
  return localStorage.getItem("hms_token") || sessionStorage.getItem("hms_token");
};

export const getStoredUser = () => {
  const raw =
    localStorage.getItem("hms_user") || sessionStorage.getItem("hms_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const clearAuthStorage = () => {
  localStorage.removeItem("hms_token");
  localStorage.removeItem("hms_user");
  sessionStorage.removeItem("hms_token");
  sessionStorage.removeItem("hms_user");
};

export const getDefaultRouteForRole = (role) => {
  switch ((role || "").toLowerCase()) {
    case "admin":
      return "/dashboard";
    case "warden":
      return "/students";
    case "student":
      return "/student/rooms";
    default:
      return "/login";
  }
};
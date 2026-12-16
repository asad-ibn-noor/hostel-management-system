import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

export const registerStudent = async (payload) => {
  const response = await axios.post(`${API_BASE_URL}/students`, payload);
  return response.data;
};
import api from "./api.js";

export const getAllUsers = async ({
  page = 0,
  size = 10,
  search = "",
  role = "",
  enabled,
  signal,
} = {}) => {
  const response = await api.get("/api/users", {
    params: {
      page,
      size,
      search,
      role: role || undefined,
      enabled: enabled === "" ? undefined : enabled,
    },
    signal,
  });
  return response.data;
};

export const updateUser = async (userId, userData) => {
  const response = await api.put(`/api/user/${userId}`, userData);
  return response.data;
};
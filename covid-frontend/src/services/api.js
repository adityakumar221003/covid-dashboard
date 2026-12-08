import axios from "axios";
import { clearLoginResponse, getLoginResponse, storeLoginResponse } from "./authStorage.js";

const api=axios.create({
     baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080",
    headers:{
         "Content-Type":"application/json"
    },
});
api.interceptors.request.use((config) => {
  const token = getLoginResponse()?.accessToken;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

let refreshPromise;
let refreshingToken;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const isAuthRequest = originalRequest?.url?.startsWith("/api/auth/");

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      isAuthRequest
    ) {
      return Promise.reject(error);
    }

    const loginResponse = getLoginResponse();
    if (!loginResponse?.refreshToken) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    const refreshTokenBeingUsed = refreshingToken || loginResponse.refreshToken;
    try {
      if (!refreshPromise) {
        const tokenBeingRefreshed = refreshTokenBeingUsed;
        refreshingToken = tokenBeingRefreshed;
        refreshPromise = api
          .post("/api/auth/refresh", { refreshToken: tokenBeingRefreshed })
          .then(({ data }) => {
            if (getLoginResponse()?.refreshToken === tokenBeingRefreshed) {
              storeLoginResponse(data);
            }
            return data;
          })
          .finally(() => {
            if (refreshingToken === tokenBeingRefreshed) {
              refreshPromise = undefined;
              refreshingToken = undefined;
            }
          });
      }

      await refreshPromise;
      const currentLogin = getLoginResponse();
      if (!currentLogin?.accessToken) {
        return Promise.reject(error);
      }
      originalRequest.headers.Authorization = `Bearer ${currentLogin.accessToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      const currentLogin = getLoginResponse();
      if (
        currentLogin?.refreshToken === refreshTokenBeingUsed &&
        [401, 403].includes(refreshError.response?.status)
      ) {
        clearLoginResponse();
      }
      return Promise.reject(refreshError);
    }
  },
);

export default api;

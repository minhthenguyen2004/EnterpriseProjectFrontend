import axios from "axios";
import { showCenterNotify } from "../components/common/CenterNotification";

const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:8080";

const api = axios.create({
    baseURL: `${backendUrl}/api`,
    withCredentials: true
});

api.interceptors.request.use(
    (config) => {
        try {
            const saved = localStorage.getItem("auth");
            if (saved) {
                const parsed = JSON.parse(saved);
                const token = parsed?.jwtToken || parsed?.token || parsed?.accessToken;
                if (token) {
                    config.headers.Authorization = `Bearer ${token}`;
                }
            }
        } catch {
            // Không làm gián đoạn request nếu parse lỗi
        }
        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error?.response?.status === 403) {
            const msg = error?.response?.data?.message || "Bạn không có quyền thực hiện thao tác này (403 Forbidden)";
            showCenterNotify({ type: "fail", message: msg });
        }
        return Promise.reject(error);
    }
);

export default api;

import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance
const apiClient: AxiosInstance = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 10000,
});

// Request interceptor - add auth token to all requests
apiClient.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
        const token = localStorage.getItem('accessToken');
        if (token && config.headers) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor - handle errors globally
apiClient.interceptors.response.use(
    (response) => {
        return response;
    },
    async (error: AxiosError) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

        // If 401 and we have a refresh token, try to refresh
        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            const refreshToken = localStorage.getItem('refreshToken');
            if (refreshToken) {
                try {
                    const response = await axios.post(`${API_URL}/auth/refresh`, {
                        refreshToken,
                    });

                    const { accessToken } = response.data.data;
                    localStorage.setItem('accessToken', accessToken);

                    // Retry original request with new token
                    if (originalRequest.headers) {
                        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
                    }
                    return apiClient(originalRequest);
                } catch (refreshError) {
                    // Refresh failed, logout user
                    localStorage.removeItem('accessToken');
                    localStorage.removeItem('refreshToken');
                    localStorage.removeItem('user');
                    window.location.href = '/login';
                    return Promise.reject(refreshError);
                }
            } else {
                // No refresh token, redirect to login
                localStorage.removeItem('accessToken');
                localStorage.removeItem('user');
                window.location.href = '/login';
            }
        }

        return Promise.reject(error);
    }
);

export default apiClient;

// API helper functions
export const api = {
    // Auth endpoints
    auth: {
        register: (data: {
            email: string;
            password: string;
            firstName: string;
            lastName: string;
            organizationName?: string;
        }) => apiClient.post('/auth/register', data),

        login: (email: string, password: string) =>
            apiClient.post('/auth/login', { email, password }),

        logout: () => apiClient.post('/auth/logout'),

        getCurrentUser: () => apiClient.get('/auth/me'),

        refreshToken: (refreshToken: string) =>
            apiClient.post('/auth/refresh', { refreshToken }),
    },

    // Quote endpoints
    quotes: {
        getAll: (params?: {
            status?: string;
            clientId?: string;
            startDate?: string;
            endDate?: string;
            limit?: number;
            offset?: number;
        }) => apiClient.get('/quotes', { params }),

        getById: (id: string) => apiClient.get(`/quotes/${id}`),

        create: (data: any) => apiClient.post('/quotes', data),

        update: (id: string, data: any) => apiClient.put(`/quotes/${id}`, data),

        delete: (id: string) => apiClient.delete(`/quotes/${id}`),

        sendEmail: (id: string, recipientEmail: string) =>
            apiClient.post(`/quotes/${id}/email`, { recipientEmail }),

        downloadPDF: (id: string) =>
            apiClient.get(`/quotes/${id}/pdf`, { responseType: 'blob' }),
    },
};

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api } from '../services/apiClient';

interface User {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    organization?: {
        id: string;
        name: string;
    };
}

interface AuthContextType {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (data: {
        email: string;
        password: string;
        firstName: string;
        lastName: string;
        organizationName?: string;
    }) => Promise<void>;
    logout: () => void;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Check if user is logged in on mount
    useEffect(() => {
        const initAuth = async () => {
            const token = localStorage.getItem('accessToken');
            const savedUser = localStorage.getItem('user');

            if (token && savedUser) {
                try {
                    setUser(JSON.parse(savedUser));
                    // Verify token is still valid
                    await refreshUser();
                } catch (error) {
                    console.error('Auth initialization failed:', error);
                    logout();
                }
            }
            setIsLoading(false);
        };

        initAuth();
    }, []);

    const login = async (email: string, password: string) => {
        try {
            const response = await api.auth.login(email, password);
            const { user: userData, accessToken, refreshToken } = response.data.data;

            localStorage.setItem('accessToken', accessToken);
            localStorage.setItem('refreshToken', refreshToken);
            localStorage.setItem('user', JSON.stringify(userData));

            setUser(userData);
        } catch (error: any) {
            console.error('Login failed:', error);
            throw new Error(
                error.response?.data?.message || 'Login failed. Please check your credentials.'
            );
        }
    };

    const register = async (data: {
        email: string;
        password: string;
        firstName: string;
        lastName: string;
        organizationName?: string;
    }) => {
        try {
            const response = await api.auth.register(data);
            const { user: userData, accessToken, refreshToken } = response.data.data;

            localStorage.setItem('accessToken', accessToken);
            localStorage.setItem('refreshToken', refreshToken);
            localStorage.setItem('user', JSON.stringify(userData));

            setUser(userData);
        } catch (error: any) {
            console.error('Registration failed:', error);
            throw new Error(
                error.response?.data?.message || 'Registration failed. Please try again.'
            );
        }
    };

    const logout = () => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        setUser(null);

        // Call logout endpoint (optional, for audit logging)
        api.auth.logout().catch(() => {
            // Ignore errors on logout
        });
    };

    const refreshUser = async () => {
        try {
            const response = await api.auth.getCurrentUser();
            const userData = response.data.data;
            localStorage.setItem('user', JSON.stringify(userData));
            setUser(userData);
        } catch (error) {
            console.error('Failed to refresh user:', error);
            throw error;
        }
    };

    const value: AuthContextType = {
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

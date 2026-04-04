import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';

// 創建 Auth Context
const AuthContext = createContext(null);

// API 基礎 URL
const API_BASE_URL = 'http://127.0.0.1:8000/api';

// 設置 Axios 預設 Base URL
axios.defaults.baseURL = API_BASE_URL;

// Axios 攔截器設定 (將 Token 加入所有的 HTTP Request Header)
// 放在元件外部，確保在任何元件執行 useEffect 前就已經註冊完成
axios.interceptors.request.use(
    (config) => {
        const savedToken = localStorage.getItem('token');
        if (savedToken) {
            config.headers.Authorization = `Bearer ${savedToken}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

axios.interceptors.response.use(
    (response) => response,
    (error) => {
        // 如果是 401 Unauthorized，表示 Token 失效
        // 注意：這裡無法直接呼叫 performLogout，因為在元件外部
        // 但可以透過 localStorage 或自定義事件處理，或由元件內部的攔截器處理
        if (error.response && error.response.status === 401) {
            localStorage.removeItem('user');
            localStorage.removeItem('token');
            // 可以選擇重新整理頁面觸發狀態重置
            window.location.href = '/login'; 
        }
        return Promise.reject(error);
    }
);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [loading, setLoading] = useState(true);

    // 初始化時從 localStorage 讀取 Token 和 User
    useEffect(() => {
        const checkAuth = () => {
            const savedToken = localStorage.getItem('token');
            const savedUser = localStorage.getItem('user');

            if (savedToken && savedUser) {
                try {
                    // 解析 token 確認是否過期
                    const decoded = jwtDecode(savedToken);
                    const currentTime = Date.now() / 1000;

                    if (decoded.exp < currentTime) {
                        // Token 已過期
                        console.warn('Token expired. Logging out.');
                        performLogout();
                    } else {
                        // Token 有效，恢復登入狀態
                        setToken(savedToken);
                        setUser(JSON.parse(savedUser));
                        setIsLoggedIn(true);
                    }
                } catch (e) {
                    console.error('Invalid token', e);
                    performLogout();
                }
            }
            setLoading(false);
        };

        checkAuth();
    }, []);

    const handleSuccessfulLogin = (userData, jwtToken) => {
        // 統一 user_id 欄位與角色旗標
        const rid = userData.role_id || userData.role || 1;
        const formattedUser = {
            ...userData,
            user_id: userData.user_id || userData.id,
            id: userData.user_id || userData.id,
            role_id: rid,
            isPassenger: rid === 1 || rid === 'member',
            isDriver: rid === 2 || rid === 4,
            isAdmin: rid === 3 || rid === 'admin',
        };

        setUser(formattedUser);
        setToken(jwtToken);
        setIsLoggedIn(true);

        localStorage.setItem('user', JSON.stringify(formattedUser));
        localStorage.setItem('token', jwtToken);
    };

    const performLogout = () => {
        setUser(null);
        setToken(null);
        setIsLoggedIn(false);
        localStorage.removeItem('user');
        localStorage.removeItem('token');
    };

    // 登入函數
    const login = async (emailOrUserData, password) => {
        // 如果傳入的是物件（包含 userData 和 token），直接設置狀態 (例如從註冊直接登入)
        if (typeof emailOrUserData === 'object' && emailOrUserData !== null) {
            if (emailOrUserData.token && emailOrUserData.user) {
                handleSuccessfulLogin(emailOrUserData.user, emailOrUserData.token);
                return { success: true, user: emailOrUserData.user };
            }
            return { success: false, message: "Invalid login data provided" };
        }

        // 否則視為手機號碼和密碼，呼叫 API 登入
        const phoneNumber = emailOrUserData;
        try {
            const response = await axios.post('/login/', {
                phone_number: phoneNumber,
                password
            });

            if (response.data.status === 'success' && response.data.token) {
                handleSuccessfulLogin(response.data.user, response.data.token);
                return { success: true, user: response.data.user };
            } else {
                return { success: false, message: response.data.message || '登入失敗：未收到 Token' };
            }
        } catch (error) {
            const message = error.response?.data?.message || '登入失敗，請稍後再試';
            return { success: false, message };
        }
    };

    // 登出函數
    const logout = async () => {
        // Optional: tell backend to invalid token if backend supports token blacklisting
        try {
            await axios.post('/logout/');
        } catch (error) {
            console.error('登出 API 錯誤:', error);
        }
        performLogout();
    };

    const updateUser = (newUserData) => {
        const updatedUser = { ...user, ...newUserData };
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
    };

    const value = {
        user,
        token,
        isLoggedIn,
        loading,
        login,
        logout,
        updateUser
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

// 自定義 Hook 方便使用
export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}

export default AuthContext;

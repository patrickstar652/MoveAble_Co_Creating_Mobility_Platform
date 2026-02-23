import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

// 創建 Auth Context
const AuthContext = createContext(null);

// API 基礎 URL
const API_BASE_URL = 'http://127.0.0.1:8000/api';

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [loading, setLoading] = useState(true);

    // 初始化時從 localStorage 讀取登入狀態
    useEffect(() => {
        const savedUser = localStorage.getItem('user');
        if (savedUser) {
            try {
                const userData = JSON.parse(savedUser);
                setUser(userData);
                setIsLoggedIn(true);
            } catch (e) {
                localStorage.removeItem('user');
            }
        }
        setLoading(false);
    }, []);

    // 登入函數 - 可接受 userData 直接設置，或 email+password 呼叫 API
    const login = async (emailOrUserData, password) => {
        // 如果傳入的是物件（已從 Member.jsx 取得的用戶資料），直接設置狀態
        if (typeof emailOrUserData === 'object' && emailOrUserData !== null) {
            const userData = emailOrUserData;
            setUser(userData);
            setIsLoggedIn(true);
            localStorage.setItem('user', JSON.stringify(userData));
            return { success: true, user: userData };
        }

        // 否則視為手機號碼和密碼，呼叫 API 登入
        const phoneNumber = emailOrUserData;
        try {
            const response = await axios.post(`${API_BASE_URL}/login/`, {
                phone_number: phoneNumber,
                password
            });

            if (response.data.status === 'success') {
                const userData = response.data.user;
                setUser(userData);
                setIsLoggedIn(true);
                localStorage.setItem('user', JSON.stringify(userData));
                return { success: true, user: userData };
            } else {
                return { success: false, message: response.data.message };
            }
        } catch (error) {
            const message = error.response?.data?.message || '登入失敗，請稍後再試';
            return { success: false, message };
        }
    };

    // 登出函數
    const logout = async () => {
        try {
            await axios.post(`${API_BASE_URL}/logout/`);
        } catch (error) {
            console.error('登出 API 錯誤:', error);
        }

        // 無論 API 是否成功，都清除本地狀態
        setUser(null);
        setIsLoggedIn(false);
        localStorage.removeItem('user');
    };

    const value = {
        user,
        isLoggedIn,
        loading,
        login,
        logout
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

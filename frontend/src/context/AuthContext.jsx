import React, { createContext, useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode'; // You may need to run: npm install jwt-decode
import api from '../services/api'; // It's best practice to have a central api config

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
            try {
                const decodedUser = jwtDecode(token);
                
                // Check if the token is expired
                const isExpired = Date.now() >= decodedUser.exp * 1000;

                if (!isExpired) {
                    setUser(decodedUser.user);
                    // Set the auth token for all subsequent API requests
                    api.defaults.headers.common['x-auth-token'] = token;
                } else {
                    // Token is expired, remove it
                    localStorage.removeItem('token');
                }
            } catch (error) {
                // Invalid token found, remove it
                console.error("Invalid token on initial load:", error);
                localStorage.removeItem('token');
            }
        }
        setLoading(false);
    }, []);

    const login = async (email, password) => {
        const res = await api.post('/auth/login', { email, password });
        localStorage.setItem('token', res.data.token);
        const decodedUser = jwtDecode(res.data.token);
        setUser(decodedUser.user);
        api.defaults.headers.common['x-auth-token'] = res.data.token;
    };

    const register = async (name, email, password) => {
        const res = await api.post('/auth/register', { name, email, password });
        localStorage.setItem('token', res.data.token);
        const decodedUser = jwtDecode(res.data.token);
        setUser(decodedUser.user);
        api.defaults.headers.common['x-auth-token'] = res.data.token;
    };

    const logout = () => {
        localStorage.removeItem('token');
        setUser(null);
        // Remove the auth header from future API requests
        delete api.defaults.headers.common['x-auth-token'];
    };

    // *** THE FIX IS HERE ***
    // We create the isAuthenticated boolean from the user state
    const isAuthenticated = !!user;

    return (
        // We now provide 'isAuthenticated' to all consuming components like the Navbar
        <AuthContext.Provider value={{ isAuthenticated, user, login, register, logout, loading }}>
            {/* Don't render children until we've checked for a token */}
            {!loading && children}
        </AuthContext.Provider>
    );
};
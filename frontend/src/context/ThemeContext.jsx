import React, { createContext, useState, useEffect, useMemo } from 'react';

// Create the context to hold theme state
export const ThemeContext = createContext();

// Create the provider component that will wrap your app
export const ThemeProvider = ({ children }) => {
    // State to hold the current theme, defaulting to user's saved preference or 'light'
    const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');

    // Effect to apply the theme to the root <html> element
    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
    }, [theme]);

    // Function to toggle between light and dark themes
    const toggleTheme = () => {
        setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
    };

    // Memoize the context value to prevent unnecessary re-renders
    const value = useMemo(() => ({ theme, toggleTheme }), [theme]);

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
};
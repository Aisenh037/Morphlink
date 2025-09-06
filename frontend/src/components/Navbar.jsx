import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import { FaSun, FaMoon, FaSignOutAlt } from 'react-icons/fa';

const Navbar = () => {
    const { isAuthenticated, user, logout } = useContext(AuthContext);
    const { theme, toggleTheme } = useContext(ThemeContext);
    const navigate = useNavigate();

    const onLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <header className="navbar">
            <Link to={isAuthenticated ? "/dashboard" : "/login"} className="navbar-brand">
                Morphlink
            </Link>
            <div className="navbar-links">
                {isAuthenticated ? (
                    <>
                        {/* The Autopilot link now correctly appears only for logged-in users */}
                        <Link to="/autopilot">Autopilot</Link>
                        <span>{user?.email}</span>
                        <button onClick={onLogout} className="logout-button" title="Logout">
                            <FaSignOutAlt />
                        </button>
                    </>
                ) : (
                    <>
                        <Link to="/login">Login</Link>
                        <Link to="/register">Register</Link>
                    </>
                )}
                <button onClick={toggleTheme} className="theme-toggle" title="Toggle theme">
                    {theme === 'light' ? <FaMoon /> : <FaSun />}
                </button>
            </div>
        </header>
    );
};

export default Navbar;
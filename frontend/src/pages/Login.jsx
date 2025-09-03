import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const Login = () => {
    const [formData, setFormData] = useState({ email: '', password: '' });
    const { login } = useContext(AuthContext);
    const navigate = useNavigate();

    const onChange = e => setFormData({ ...formData, [e.target.name]: e.target.value });

    const onSubmit = async e => {
        e.preventDefault();
        try {
            await login(formData.email, formData.password);
            navigate('/dashboard');
        } catch (err) {
            alert('Failed to log in. Please check your credentials.');
            console.error(err);
        }
    };

    return (
        <form className="basic-form" onSubmit={onSubmit}>
            <h2>Login</h2>
            <input
                type="email"
                name="email"
                value={formData.email}
                onChange={onChange}
                placeholder="Email"
                required
            />
            <input
                type="password"
                name="password"
                value={formData.password}
                onChange={onChange}
                placeholder="Password"
                required
            />
            <button type="submit">Login</button>
            <p className="form-link">
                Don't have an account? <Link to="/register">Register</Link>
            </p>
        </form>
    );
};

export default Login;
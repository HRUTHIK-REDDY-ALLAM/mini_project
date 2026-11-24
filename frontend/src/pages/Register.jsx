import { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import AuthContext from '../context/AuthContext';

const Register = () => {
    const [formData, setFormData] = useState({ username: '', email: '', password: '', registrationCode: '' });
    const { register } = useContext(AuthContext);
    const navigate = useNavigate();
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        const res = await register(formData);
        if (res.success) {
            navigate('/dashboard');
        } else {
            setError(res.message);
        }
    };

    return (
        <div style={{ minHeight: '100vh', background: '#faf7f2', display: 'flex', flexDirection: 'column' }}>
            {/* Top Header */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.8rem 2rem',
                background: '#ffffff',
                borderBottom: '1px solid #e5e2db',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <img 
                        src="/griet-logo.png" 
                        alt="GRIET Logo"
                        style={{
                            width: '50px',
                            height: '50px',
                            objectFit: 'contain'
                        }}
                    />
                    <div>
                        <h1 style={{ fontSize: '1.5rem', color: '#800000', fontWeight: '800', margin: 0 }}>G-CAP</h1>
                        <p style={{ fontSize: '0.7rem', color: '#c8a951', fontWeight: '600', letterSpacing: '0.05em', margin: 0 }}>
                            GRIET CAMPUS ADMINISTRATION PORTAL
                        </p>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: '1rem', fontSize: '0.85rem' }}>
                    <a href="https://www.griet.ac.in" target="_blank" rel="noreferrer" style={{ color: '#2563eb', fontWeight: '500' }}>College</a>
                    <span style={{ color: '#9ca3af' }}>|</span>
                    <Link to="/login" style={{ color: '#2563eb', fontWeight: '500' }}>Login</Link>
                </div>
            </div>

            {/* Maroon + Gold Strip */}
            <div style={{ height: '6px', background: 'linear-gradient(90deg, #800000, #a52a2a, #800000)' }} />
            <div style={{ height: '4px', background: 'linear-gradient(90deg, #c8a951, #e8d48b, #c8a951)' }} />

            {/* Register Form */}
            <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '2rem' }}>
                <div style={{
                    background: '#ffffff',
                    padding: '2rem 2.5rem',
                    borderRadius: '8px',
                    boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
                    width: '380px',
                    border: '1px solid #e5e2db',
                }}>
                    <h2 style={{ textAlign: 'center', marginBottom: '1.5rem', color: '#800000', fontSize: '1.3rem' }}>
                        Faculty Registration
                    </h2>
                    {error && <p style={{ color: '#dc2626', fontSize: '0.85rem', marginBottom: '1rem', background: '#fef2f2', padding: '0.5rem 0.8rem', borderRadius: '5px', border: '1px solid rgba(220,38,38,0.15)' }}>{error}</p>}
                    <form onSubmit={handleSubmit}>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.88rem', fontWeight: '600', color: '#4b5563' }}>Username:</label>
                            <input
                                type="text"
                                name="username"
                                value={formData.username}
                                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                required
                                placeholder="Enter username"
                            />
                        </div>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.88rem', fontWeight: '600', color: '#4b5563' }}>Email:</label>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                required
                                placeholder="Enter your email"
                            />
                        </div>
                        <div style={{ marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.88rem', fontWeight: '600', color: '#4b5563' }}>Password:</label>
                            <input
                                type="password"
                                name="password"
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                required
                                placeholder="Create a password"
                            />
                        </div>
                        <div style={{ marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.88rem', fontWeight: '600', color: '#4b5563' }}>Registration Code:</label>
                            <input
                                type="password"
                                name="registrationCode"
                                value={formData.registrationCode}
                                onChange={(e) => setFormData({ ...formData, registrationCode: e.target.value })}
                                required
                                placeholder="Code from your administrator"
                            />
                        </div>
                        <button type="submit" className="btn-primary" style={{ width: '100%', padding: '0.75rem' }}>
                            Register
                        </button>
                        <p style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.82rem', color: '#6b7280' }}>
                            Already have an account? <Link to="/login" style={{ color: '#800000', fontWeight: '600' }}>Login</Link>
                        </p>
                    </form>
                </div>
            </div>

            {/* Footer */}
            <div style={{
                background: '#f5f0e8',
                borderTop: '1px solid #e5e2db',
                padding: '1rem',
                textAlign: 'center',
                fontSize: '0.8rem',
                color: '#6b7280',
            }}>
                Copyright © 2026 - All Rights Reserved - GRIET-IT
            </div>
        </div>
    );
};

export default Register;

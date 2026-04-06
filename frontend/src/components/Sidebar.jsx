import { Link, useLocation } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { useContext } from 'react';

const Sidebar = () => {
    const location = useLocation();
    const { logout } = useContext(AuthContext);

    const menuItems = [
        { path: '/dashboard', label: 'Dashboard', icon: '📊' },
        { path: '/upload', label: 'Upload Attendance', icon: '📤' },
        { path: '/history', label: 'History', icon: '🕒' },
        { path: '/students', label: 'Students', icon: '🎓' },
    ];

    return (
        <aside className="glass-panel" style={{
            width: '250px',
            height: '100vh',
            position: 'fixed',
            left: 0,
            top: 0,
            padding: '2rem 1rem',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            zIndex: 100,
            borderRadius: '0 12px 12px 0',
            borderLeft: 'none',
            borderTop: 'none',
            borderBottom: 'none'
        }}>
            <div>
                <h2 style={{ fontSize: '1.5rem', marginBottom: '2rem', textAlign: 'center', background: 'linear-gradient(to right, #6366f1, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                    Attendo<span style={{ fontWeight: 300 }}>AI</span>
                </h2>

                <nav>
                    <ul style={{ listStyle: 'none' }}>
                        {menuItems.map((item) => (
                            <li key={item.path} style={{ marginBottom: '0.5rem' }}>
                                <Link to={item.path} style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    padding: '0.8rem 1rem',
                                    borderRadius: '8px',
                                    background: location.pathname === item.path ? 'rgba(99, 102, 241, 0.2)' : 'transparent',
                                    color: location.pathname === item.path ? 'var(--primary)' : 'var(--text-muted)',
                                    fontWeight: location.pathname === item.path ? '600' : '400',
                                    border: location.pathname === item.path ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid transparent'
                                }}>
                                    <span style={{ marginRight: '10px' }}>{item.icon}</span>
                                    {item.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>

            <div>
                <button onClick={logout} className="btn-logout" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ marginRight: '8px' }}>🚪</span> Logout
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;

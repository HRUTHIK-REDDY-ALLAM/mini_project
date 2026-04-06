import { Link, useLocation } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { useContext } from 'react';

const Sidebar = () => {
    const location = useLocation();
    const { logout } = useContext(AuthContext);

    const menuItems = [
        { path: '/dashboard', label: 'Dashboard', icon: '📊' },
        { path: '/upload', label: 'Upload Attendance', icon: '📤' },
        { path: '/history', label: 'History', icon: '📋' },
        { path: '/students', label: 'Students', icon: '🎓' },
    ];

    return (
        <aside style={{
            width: '250px',
            height: '100vh',
            position: 'fixed',
            left: 0,
            top: 0,
            background: 'linear-gradient(180deg, #800000 0%, #5c0000 100%)',
            padding: '0',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 100,
            boxShadow: '3px 0 15px rgba(0,0,0,0.15)',
        }}>
            {/* Logo Area */}
            <div style={{
                padding: '1.5rem 1.2rem',
                borderBottom: '1px solid rgba(255,255,255,0.12)',
                textAlign: 'center',
            }}>
                <div style={{
                    width: '55px',
                    height: '55px',
                    borderRadius: '50%',
                    border: '2.5px solid #c8a951',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 0.7rem',
                    background: 'rgba(200, 169, 81, 0.12)',
                }}>
                    <span style={{ fontSize: '1.1rem', fontWeight: '800', color: '#c8a951', letterSpacing: '0.02em' }}>
                        GRIET
                    </span>
                </div>
                <h2 style={{
                    fontSize: '1.15rem',
                    color: '#ffffff',
                    fontWeight: '700',
                    letterSpacing: '0.03em',
                    marginBottom: '0.15rem',
                }}>
                    G-CAP
                </h2>
                <p style={{
                    fontSize: '0.65rem',
                    color: 'rgba(255,255,255,0.55)',
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    fontWeight: '500',
                }}>
                    Campus Administration
                </p>
            </div>

            {/* Navigation */}
            <nav style={{ flex: 1, padding: '1rem 0.8rem', overflowY: 'auto' }}>
                <ul style={{ listStyle: 'none' }}>
                    {menuItems.map((item) => {
                        const isActive = location.pathname === item.path;
                        return (
                            <li key={item.path} style={{ marginBottom: '0.35rem' }}>
                                <Link to={item.path} style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    padding: '0.75rem 1rem',
                                    borderRadius: '8px',
                                    background: isActive ? 'rgba(200, 169, 81, 0.2)' : 'transparent',
                                    color: isActive ? '#e8d48b' : 'rgba(255,255,255,0.7)',
                                    fontWeight: isActive ? '600' : '400',
                                    fontSize: '0.9rem',
                                    borderLeft: isActive ? '3px solid #c8a951' : '3px solid transparent',
                                    transition: 'all 0.2s ease',
                                }}>
                                    <span style={{ marginRight: '10px', fontSize: '1.05rem' }}>{item.icon}</span>
                                    {item.label}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </nav>

            {/* Footer */}
            <div style={{
                padding: '1rem',
                borderTop: '1px solid rgba(255,255,255,0.1)',
            }}>
                <button onClick={logout} className="btn-logout" style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgba(255,255,255,0.08)',
                    color: 'rgba(255,255,255,0.75)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    fontSize: '0.85rem',
                }}>
                    <span style={{ marginRight: '8px' }}>🚪</span> Logout
                </button>
                <p style={{
                    textAlign: 'center',
                    fontSize: '0.68rem',
                    color: 'rgba(255,255,255,0.35)',
                    marginTop: '0.7rem',
                    letterSpacing: '0.05em',
                }}>
                    GRIET — ECE Dept.
                </p>
            </div>
        </aside>
    );
};

export default Sidebar;

import { useContext } from 'react';
import AuthContext from '../context/AuthContext';

const Navbar = () => {
    const { user } = useContext(AuthContext);

    return (
        <header style={{
            height: '60px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 2rem',
            background: '#800000',
            color: '#ffffff',
            boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
        }}>
            {/* Left: Page Title */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                <span style={{
                    fontSize: '1.05rem',
                    fontWeight: '700',
                    letterSpacing: '0.03em',
                }}>
                    G-CAP
                </span>
                <span style={{
                    fontSize: '0.75rem',
                    color: 'rgba(255,255,255,0.6)',
                    fontWeight: '400',
                    borderLeft: '1px solid rgba(255,255,255,0.25)',
                    paddingLeft: '0.7rem',
                }}>
                    GRIET Campus Administration Portal
                </span>
            </div>

            {/* Right: User Info */}
            <div style={{ display: 'flex', alignItems: 'center' }}>
                <div style={{ textAlign: 'right', marginRight: '0.8rem' }}>
                    <p style={{ fontSize: '0.85rem', fontWeight: '600', color: '#ffffff' }}>
                        {user?.username}
                    </p>
                    <p style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.6)' }}>
                        Faculty
                    </p>
                </div>
                <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #c8a951, #e8d48b)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 'bold',
                    fontSize: '0.95rem',
                    color: '#5c0000',
                    border: '2px solid rgba(255,255,255,0.3)',
                }}>
                    {user?.username?.charAt(0).toUpperCase()}
                </div>
            </div>
        </header>
    );
};

export default Navbar;

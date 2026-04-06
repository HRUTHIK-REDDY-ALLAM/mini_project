import { useContext } from 'react';
import AuthContext from '../context/AuthContext';

const Navbar = () => {
    const { user } = useContext(AuthContext);

    return (
        <header style={{
            height: '70px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            padding: '0 2rem',
            /* borderBottom: '1px solid var(--border)' */
        }}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
                <div style={{ textAlign: 'right', marginRight: '1rem' }}>
                    <p style={{ fontSize: '0.9rem', fontWeight: '600' }}>{user?.username}</p>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Faculty</p>
                </div>
                <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 'bold',
                    fontSize: '1.1rem'
                }}>
                    {user?.username?.charAt(0).toUpperCase()}
                </div>
            </div>
        </header>
    );
};

export default Navbar;

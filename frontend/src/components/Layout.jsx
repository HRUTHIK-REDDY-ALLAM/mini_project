import Navbar from './Navbar';
import Sidebar from './Sidebar';

const Layout = ({ children }) => {
    return (
        <div style={{ display: 'flex', minHeight: '100vh' }}>
            <Sidebar />
            <div style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                marginLeft: '250px',
                background: '#faf7f2',
            }}>
                <Navbar />
                <main style={{ padding: '1.5rem 2rem', flex: 1, overflowY: 'auto' }}>
                    {children}
                </main>
                <footer className="griet-footer">
                    Copyright © 2026 - All Rights Reserved - GRIET-ECE
                </footer>
            </div>
        </div>
    );
};

export default Layout;

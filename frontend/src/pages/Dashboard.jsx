const Dashboard = () => {
    const stats = [
        { label: 'Total Students', value: '120', color: 'bg-indigo-500' },
        { label: 'Present Today', value: '108', color: 'bg-green-500' },
        { label: 'Absent Today', value: '12', color: 'bg-rose-500' },
        { label: 'Alerts Sent', value: '12', color: 'bg-amber-500' },
    ];

    return (
        <div>
            <h1 style={{ fontSize: '2rem', marginBottom: '2rem' }}>Dashboard</h1>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
                {stats.map((stat, index) => (
                    <div key={index} className="glass-panel" style={{ padding: '1.5rem' }}>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>{stat.label}</p>
                        <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>{stat.value}</p>
                    </div>
                ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
                <div className="glass-panel" style={{ padding: '2rem' }}>
                    <h3 style={{ marginBottom: '1.5rem' }}>Recent Activity</h3>
                    <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>
                        No recent activity found. Upload attendance to get started.
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;

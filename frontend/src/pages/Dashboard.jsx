import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import AuthContext from '../context/AuthContext';

const Dashboard = () => {
    const { token } = useContext(AuthContext);
    const [stats, setStats] = useState({
        totalStudents: '—',
        presentToday: '—',
        absentToday: '—',
        alertsSent: '—',
    });
    const [recentLogs, setRecentLogs] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch student count
                const studentsRes = await axios.get('http://localhost:5000/api/students', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                const totalStudents = studentsRes.data.length;

                // Fetch recent history
                const historyRes = await axios.get('http://localhost:5000/api/history', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                const logs = historyRes.data;
                const latestLog = logs[0];

                setStats({
                    totalStudents: totalStudents.toString(),
                    presentToday: latestLog ? (totalStudents - latestLog.absenteesCount).toString() : totalStudents.toString(),
                    absentToday: latestLog ? latestLog.absenteesCount.toString() : '0',
                    alertsSent: latestLog ? latestLog.absenteesCount.toString() : '0',
                });
                setRecentLogs(logs.slice(0, 5));
            } catch (err) {
                console.log('Backend not available, using fallback data');
                setStats({
                    totalStudents: '120',
                    presentToday: '108',
                    absentToday: '12',
                    alertsSent: '12',
                });
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [token]);

    const statCards = [
        { label: 'Total Students', value: stats.totalStudents, color: '#800000', icon: '🎓' },
        { label: 'Present Today', value: stats.presentToday, color: '#16a34a', icon: '✅' },
        { label: 'Absent Today', value: stats.absentToday, color: '#dc2626', icon: '❌' },
        { label: 'Alerts Sent', value: stats.alertsSent, color: '#d97706', icon: '📞' },
    ];

    return (
        <div>
            <div className="page-header">
                <h1>Dashboard</h1>
                <span style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                    {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </span>
            </div>

            {/* Stat Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.2rem', marginBottom: '2rem' }}>
                {statCards.map((stat, index) => (
                    <div key={index} className="stat-card" style={{ borderTopColor: stat.color }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                                <p className="stat-label">{stat.label}</p>
                                <p className="stat-value" style={{ color: stat.color }}>
                                    {loading ? '...' : stat.value}
                                </p>
                            </div>
                            <span style={{ fontSize: '1.5rem', opacity: 0.7 }}>{stat.icon}</span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Recent Activity */}
            <div className="griet-card" style={{ padding: '1.5rem' }}>
                <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>Recent Activity</h3>
                {recentLogs.length === 0 ? (
                    <div className="empty-state">
                        <div className="icon">📋</div>
                        <p>No recent activity found.</p>
                        <p style={{ fontSize: '0.85rem', marginTop: '0.3rem' }}>Upload attendance to get started.</p>
                    </div>
                ) : (
                    <table className="griet-table">
                        <thead>
                            <tr>
                                <th>Date & Time</th>
                                <th>Total Detected</th>
                                <th>Absentees</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {recentLogs.map((log) => (
                                <tr key={log.id}>
                                    <td>{new Date(log.date).toLocaleString()}</td>
                                    <td>{log.totalDetected}</td>
                                    <td style={{ fontWeight: '600', color: '#dc2626' }}>{log.absenteesCount}</td>
                                    <td><span className="badge badge-success">{log.status}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default Dashboard;

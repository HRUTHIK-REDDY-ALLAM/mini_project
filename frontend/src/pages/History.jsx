import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import AuthContext from '../context/AuthContext';

const History = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const { token } = useContext(AuthContext);

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const res = await axios.get('http://localhost:5000/api/history', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setLogs(res.data);
            } catch (error) {
                console.error('Error fetching history:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchHistory();
    }, [token]);

    return (
        <div>
            <h1 style={{ fontSize: '2rem', marginBottom: '2rem' }}>Attendance History</h1>

            {loading ? (
                <p style={{ color: 'var(--text-muted)' }}>Loading history...</p>
            ) : logs.length === 0 ? (
                <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center' }}>
                    <p style={{ color: 'var(--text-muted)' }}>No attendance records found.</p>
                </div>
            ) : (
                <div className="glass-panel" style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--border)' }}>
                                <th style={{ padding: '1.5rem', fontWeight: '600', color: 'var(--text-muted)' }}>Date & Time</th>
                                <th style={{ padding: '1.5rem', fontWeight: '600', color: 'var(--text-muted)' }}>Total Detect</th>
                                <th style={{ padding: '1.5rem', fontWeight: '600', color: 'var(--text-muted)' }}>Absentees</th>
                                <th style={{ padding: '1.5rem', fontWeight: '600', color: 'var(--text-muted)' }}>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {logs.map((log) => (
                                <tr key={log.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', transition: 'background 0.2s' }}>
                                    <td style={{ padding: '1.5rem' }}>{new Date(log.date).toLocaleString()}</td>
                                    <td style={{ padding: '1.5rem' }}>{log.totalDetected}</td>
                                    <td style={{ padding: '1.5rem' }}>
                                        <span style={{ color: 'var(--accent)', fontWeight: 'bold' }}>{log.absenteesCount}</span>
                                    </td>
                                    <td style={{ padding: '1.5rem' }}>
                                        <span style={{
                                            background: 'rgba(52, 211, 153, 0.2)',
                                            color: '#34d399',
                                            padding: '0.25rem 0.75rem',
                                            borderRadius: '99px',
                                            fontSize: '0.85rem'
                                        }}>
                                            {log.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default History;

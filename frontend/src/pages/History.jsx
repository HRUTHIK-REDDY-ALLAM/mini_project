import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import AuthContext from '../context/AuthContext';

const History = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const { token } = useContext(AuthContext);

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const res = await axios.get('http://localhost:5000/api/history', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setLogs(res.data);
            } catch (err) {
                console.error('Error fetching history:', err);
                setError('Unable to connect to server. Please ensure the backend is running.');
            } finally {
                setLoading(false);
            }
        };

        fetchHistory();
    }, [token]);

    return (
        <div>
            <div className="page-header">
                <h1>Attendance History</h1>
                <span style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                    {logs.length} record{logs.length !== 1 ? 's' : ''} found
                </span>
            </div>

            {loading ? (
                <p className="loading-text">Loading history...</p>
            ) : error ? (
                <div className="griet-card" style={{ padding: '2rem', textAlign: 'center' }}>
                    <div className="empty-state">
                        <div className="icon">⚠️</div>
                        <p style={{ color: '#d97706', fontWeight: '500' }}>{error}</p>
                    </div>
                </div>
            ) : logs.length === 0 ? (
                <div className="griet-card" style={{ padding: '2rem' }}>
                    <div className="empty-state">
                        <div className="icon">📋</div>
                        <p>No attendance records found.</p>
                        <p style={{ fontSize: '0.85rem', marginTop: '0.3rem' }}>Records will appear here after processing attendance.</p>
                    </div>
                </div>
            ) : (
                <div className="griet-card" style={{ overflowX: 'auto' }}>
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
                            {logs.map((log) => (
                                <tr key={log.id}>
                                    <td>{new Date(log.date).toLocaleString('en-IN')}</td>
                                    <td>{log.totalDetected}</td>
                                    <td>
                                        <span style={{ color: '#dc2626', fontWeight: '600' }}>
                                            {log.absenteesCount}
                                        </span>
                                    </td>
                                    <td>
                                        <span className="badge badge-success">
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

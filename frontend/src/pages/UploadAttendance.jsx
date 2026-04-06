import { useState, useContext } from 'react';
import axios from 'axios';
import AuthContext from '../context/AuthContext';

const UploadAttendance = () => {
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');
    const { token } = useContext(AuthContext);

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
        setError('');
        setResult(null);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            setFile(e.dataTransfer.files[0]);
            setError('');
            setResult(null);
        }
    };

    const handleUpload = async () => {
        if (!file) {
            setError('Please select a file first.');
            return;
        }

        const formData = new FormData();
        formData.append('image', file);

        setLoading(true);
        setError('');

        try {
            const res = await axios.post('http://localhost:5000/api/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    Authorization: `Bearer ${token}`
                }
            });
            setResult(res.data);
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.message || 'Error uploading file');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <h1 style={{ fontSize: '2rem', marginBottom: '2rem' }}>Upload Attendance</h1>

            {!result ? (
                <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center' }}>

                    <div
                        onDrop={handleDrop}
                        onDragOver={(e) => e.preventDefault()}
                        style={{
                            border: '2px dashed var(--primary)',
                            borderRadius: '12px',
                            padding: '2rem',
                            marginBottom: '2rem',
                            cursor: 'pointer',
                            background: 'rgba(99, 102, 241, 0.1)'
                        }}
                    >
                        <input
                            type="file"
                            onChange={handleFileChange}
                            style={{ display: 'none' }}
                            id="fileInput"
                            accept="image/*"
                        />
                        <label htmlFor="fileInput" style={{ cursor: 'pointer', display: 'block' }}>
                            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>
                                {file ? '📄' : '📤'}
                            </div>
                            <h3 style={{ marginBottom: '0.5rem' }}>
                                {file ? file.name : 'Drag & Drop or Click to Upload'}
                            </h3>
                            {!file && <p style={{ color: 'var(--text-muted)' }}>Supports JPG, PNG</p>}
                        </label>
                    </div>

                    {error && <p style={{ color: '#f43f5e', marginBottom: '1rem' }}>{error}</p>}

                    <button
                        className="btn-primary"
                        onClick={handleUpload}
                        disabled={loading || !file}
                        style={{ opacity: (loading || !file) ? 0.7 : 1, width: '100%', maxWidth: '200px' }}
                    >
                        {loading ? 'Processing...' : 'Process Attendance'}
                    </button>

                    {loading && (
                        <div style={{ marginTop: '2rem', color: 'var(--text-muted)' }}>
                            <p>Analyzing Image (OCR)...</p>
                            <p>Matching Roll Numbers...</p>
                            <p>Initiating Calls...</p>
                        </div>
                    )}
                </div>
            ) : (
                <div className="glass-panel" style={{ padding: '2rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                        <h2>Attendance Report</h2>
                        <button
                            onClick={() => { setResult(null); setFile(null); }}
                            style={{ background: 'transparent', color: 'var(--primary)', border: '1px solid var(--primary)', padding: '0.5rem 1rem', borderRadius: '6px' }}
                        >
                            Upload Another
                        </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1rem', borderRadius: '8px' }}>
                            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Total Detected</p>
                            <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{result.totalDetected}</p>
                        </div>
                        <div style={{ background: 'rgba(244, 63, 94, 0.1)', padding: '1rem', borderRadius: '8px' }}>
                            <p style={{ fontSize: '0.9rem', color: 'var(--accent)' }}>Absentees Found</p>
                            <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--accent)' }}>{result.verifiedAbsentees}</p>
                        </div>
                        <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: '1rem', borderRadius: '8px' }}>
                            <p style={{ fontSize: '0.9rem', color: '#34d399' }}>Calls Triggered</p>
                            <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#34d399' }}>{result.callStatus.length}</p>
                        </div>
                    </div>

                    <h3 style={{ marginBottom: '1rem' }}>Detailed Status</h3>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                                    <th style={{ padding: '1rem' }}>Roll Number</th>
                                    <th style={{ padding: '1rem' }}>Name</th>
                                    <th style={{ padding: '1rem' }}>Call Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {result.absentees.map((student, idx) => {
                                    const status = result.callStatus.find(c => c.rollNumber === student.rollNumber)?.status;
                                    return (
                                        <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                            <td style={{ padding: '1rem' }}>{student.rollNumber}</td>
                                            <td style={{ padding: '1rem' }}>{student.name}</td>
                                            <td style={{ padding: '1rem' }}>
                                                <span style={{
                                                    background: status === 'queued' ? 'rgba(52, 211, 153, 0.2)' : 'rgba(244, 63, 94, 0.2)',
                                                    color: status === 'queued' ? '#34d399' : 'var(--accent)',
                                                    padding: '0.25rem 0.5rem',
                                                    borderRadius: '4px',
                                                    fontSize: '0.85rem'
                                                }}>
                                                    {status ? status.toUpperCase() : 'FAILED'}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UploadAttendance;

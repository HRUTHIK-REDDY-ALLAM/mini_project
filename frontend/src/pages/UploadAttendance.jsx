import { useState, useContext } from 'react';
import axios from 'axios';
import AuthContext from '../context/AuthContext';

const UploadAttendance = () => {
    const { token } = useContext(AuthContext);

    // Pipeline state
    const [step, setStep] = useState('upload'); // upload → processing → verify → calling → done
    const [file, setFile] = useState(null);
    const [error, setError] = useState('');

    // OCR results
    const [ocrResult, setOcrResult] = useState(null);
    const [selectedRolls, setSelectedRolls] = useState({}); // { rollNumber: true/false }

    // Call results
    const [callResults, setCallResults] = useState({}); // { rollNumber: { status, ... } }
    const [currentCall, setCurrentCall] = useState(null); // currently calling this roll
    const [callProgress, setCallProgress] = useState({ done: 0, total: 0 });

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
        setError('');
    };

    const handleDrop = (e) => {
        e.preventDefault();
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            setFile(e.dataTransfer.files[0]);
            setError('');
        }
    };

    // ─── STEP 1: Upload & OCR ─────────────────────────────────
    const handleUpload = async () => {
        if (!file) {
            setError('Please select a file first.');
            return;
        }

        const formData = new FormData();
        formData.append('image', file);

        setStep('processing');
        setError('');

        try {
            const res = await axios.post('http://localhost:5000/api/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    Authorization: `Bearer ${token}`
                }
            });

            setOcrResult(res.data);

            // Pre-select all detected students
            const selections = {};
            res.data.absentees.forEach(s => {
                selections[s.rollNumber] = true;
            });
            setSelectedRolls(selections);

            setStep('verify');
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.message || 'Error processing image. Ensure the backend is running.');
            setStep('upload');
        }
    };

    // ─── STEP 2: Toggle student selection ─────────────────────
    const toggleStudent = (rollNumber) => {
        setSelectedRolls(prev => ({
            ...prev,
            [rollNumber]: !prev[rollNumber]
        }));
    };

    const selectAll = () => {
        const selections = {};
        ocrResult.absentees.forEach(s => {
            selections[s.rollNumber] = true;
        });
        setSelectedRolls(selections);
    };

    const deselectAll = () => {
        const selections = {};
        ocrResult.absentees.forEach(s => {
            selections[s.rollNumber] = false;
        });
        setSelectedRolls(selections);
    };

    // ─── STEP 3: Trigger calls one by one ─────────────────────
    const handleTriggerCalls = async () => {
        const confirmedRolls = Object.entries(selectedRolls)
            .filter(([_, selected]) => selected)
            .map(([roll]) => roll);

        if (confirmedRolls.length === 0) {
            setError('Please select at least one student.');
            return;
        }

        setStep('calling');
        setCallProgress({ done: 0, total: confirmedRolls.length });
        setCallResults({});
        setError('');

        // Call one by one sequentially
        for (let i = 0; i < confirmedRolls.length; i++) {
            const roll = confirmedRolls[i];
            setCurrentCall(roll);
            setCallProgress({ done: i, total: confirmedRolls.length });

            try {
                const res = await axios.post('http://localhost:5000/api/upload/call', 
                    { rollNumber: roll },
                    { headers: { Authorization: `Bearer ${token}` } }
                );

                setCallResults(prev => ({
                    ...prev,
                    [roll]: {
                        status: res.data.callStatus || 'queued',
                        parentPhone: res.data.parentPhone,
                        error: res.data.error,
                    }
                }));
            } catch (err) {
                setCallResults(prev => ({
                    ...prev,
                    [roll]: {
                        status: 'failed',
                        error: err.response?.data?.message || err.message,
                    }
                }));
            }
        }

        setCurrentCall(null);
        setCallProgress({ done: confirmedRolls.length, total: confirmedRolls.length });

        // Save attendance log
        try {
            await axios.post('http://localhost:5000/api/upload/log',
                {
                    totalDetected: ocrResult.totalDetected,
                    absenteesCount: confirmedRolls.length,
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );
        } catch (err) {
            console.error('Failed to save log:', err);
        }

        setStep('done');
    };

    // ─── Reset ────────────────────────────────────────────────
    const handleReset = () => {
        setStep('upload');
        setFile(null);
        setError('');
        setOcrResult(null);
        setSelectedRolls({});
        setCallResults({});
        setCurrentCall(null);
        setCallProgress({ done: 0, total: 0 });
    };

    // ─── RENDER ───────────────────────────────────────────────
    return (
        <div>
            <div className="page-header">
                <h1>Upload Attendance</h1>
                {/* Step indicators */}
                <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                    {['Upload', 'OCR', 'Verify', 'Call', 'Done'].map((label, i) => {
                        const stepNames = ['upload', 'processing', 'verify', 'calling', 'done'];
                        const currentIdx = stepNames.indexOf(step);
                        const isActive = i === currentIdx;
                        const isDone = i < currentIdx;
                        return (
                            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                <div style={{
                                    width: '28px', height: '28px', borderRadius: '50%',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: '0.75rem', fontWeight: '700',
                                    background: isDone ? '#16a34a' : isActive ? '#800000' : '#e5e2db',
                                    color: isDone || isActive ? '#fff' : '#6b7280',
                                    transition: 'all 0.3s',
                                }}>
                                    {isDone ? '✓' : i + 1}
                                </div>
                                <span style={{
                                    fontSize: '0.78rem', fontWeight: isActive ? '600' : '400',
                                    color: isActive ? '#800000' : '#6b7280',
                                }}>
                                    {label}
                                </span>
                                {i < 4 && <span style={{ color: '#e5e2db', margin: '0 0.2rem' }}>→</span>}
                            </div>
                        );
                    })}
                </div>
            </div>

            {error && (
                <div style={{
                    background: '#fef2f2', border: '1px solid rgba(220,38,38,0.15)',
                    borderRadius: '8px', padding: '0.8rem 1rem', marginBottom: '1rem',
                    color: '#dc2626', fontSize: '0.9rem',
                }}>
                    ⚠️ {error}
                </div>
            )}

            {/* ═══ STEP 1: UPLOAD ═══ */}
            {step === 'upload' && (
                <div className="griet-card" style={{ padding: '2.5rem', textAlign: 'center' }}>
                    <div
                        onDrop={handleDrop}
                        onDragOver={(e) => e.preventDefault()}
                        style={{
                            border: '2px dashed #800000', borderRadius: '10px',
                            padding: '2.5rem 2rem', marginBottom: '1.5rem',
                            cursor: 'pointer',
                            background: file ? '#f0fdf4' : '#faf7f2',
                        }}
                    >
                        <input type="file" onChange={handleFileChange} style={{ display: 'none' }}
                            id="fileInput" accept="image/*" />
                        <label htmlFor="fileInput" style={{ cursor: 'pointer', display: 'block' }}>
                            <div style={{ fontSize: '3rem', marginBottom: '0.8rem' }}>
                                {file ? '📄' : '📤'}
                            </div>
                            <h3 style={{ color: '#800000', fontSize: '1.1rem', marginBottom: '0.4rem' }}>
                                {file ? file.name : 'Drag & Drop or Click to Upload'}
                            </h3>
                            {file ? (
                                <p style={{ color: '#16a34a', fontSize: '0.85rem', fontWeight: '500' }}>
                                    File ready — {(file.size / 1024).toFixed(1)} KB
                                </p>
                            ) : (
                                <p style={{ color: '#6b7280', fontSize: '0.85rem' }}>
                                    Upload attendance sheet image (JPG, PNG)
                                </p>
                            )}
                        </label>
                    </div>
                    <button className="btn-primary" onClick={handleUpload} disabled={!file}
                        style={{ padding: '0.75rem 2.5rem', fontSize: '0.95rem' }}>
                        Upload & Detect Absentees
                    </button>
                </div>
            )}

            {/* ═══ STEP 2: PROCESSING ═══ */}
            {step === 'processing' && (
                <div className="griet-card" style={{ padding: '3rem', textAlign: 'center' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '1rem', animation: 'pulse 1.5s ease-in-out infinite' }}>⏳</div>
                    <h3 style={{ color: '#800000', marginBottom: '1rem' }}>Processing Attendance Sheet...</h3>
                    <div style={{ color: '#6b7280', fontSize: '0.9rem', lineHeight: '2' }}>
                        <p>📸 Sending image for OCR analysis...</p>
                        <p>🔍 Detecting roll numbers and "A" marks...</p>
                        <p>🗄️ Validating against student database...</p>
                    </div>
                    <style>{`@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }`}</style>
                </div>
            )}

            {/* ═══ STEP 3: VERIFY ═══ */}
            {step === 'verify' && ocrResult && (
                <div>
                    {/* Summary */}
                    <div style={{
                        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                        gap: '1rem', marginBottom: '1.5rem',
                    }}>
                        <div className="stat-card" style={{ borderTopColor: '#2563eb' }}>
                            <p className="stat-label">OCR Detected</p>
                            <p className="stat-value" style={{ color: '#2563eb' }}>{ocrResult.totalDetected}</p>
                        </div>
                        <div className="stat-card" style={{ borderTopColor: '#dc2626' }}>
                            <p className="stat-label">Verified in DB</p>
                            <p className="stat-value" style={{ color: '#dc2626' }}>{ocrResult.verifiedAbsentees}</p>
                        </div>
                        <div className="stat-card" style={{ borderTopColor: '#d97706' }}>
                            <p className="stat-label">Selected for Call</p>
                            <p className="stat-value" style={{ color: '#d97706' }}>
                                {Object.values(selectedRolls).filter(Boolean).length}
                            </p>
                        </div>
                    </div>

                    {/* Invalid rolls warning */}
                    {ocrResult.invalidRolls?.length > 0 && (
                        <div style={{
                            background: '#fffbeb', border: '1px solid rgba(217,119,6,0.2)',
                            borderRadius: '8px', padding: '0.8rem 1rem', marginBottom: '1rem',
                            fontSize: '0.85rem', color: '#92400e',
                        }}>
                            ⚠️ <strong>{ocrResult.invalidRolls.length} roll number(s) not found in database:</strong>{' '}
                            {ocrResult.invalidRolls.join(', ')}
                        </div>
                    )}

                    {/* Student list with checkboxes */}
                    <div className="griet-card" style={{ marginBottom: '1.5rem' }}>
                        <div style={{
                            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                            padding: '1rem 1.2rem', borderBottom: '1px solid #e5e2db',
                        }}>
                            <h3 style={{ fontSize: '1rem', margin: 0 }}>
                                ✏️ Verify Absent Students
                            </h3>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <button onClick={selectAll} style={{
                                    background: '#f0fdf4', color: '#16a34a', border: '1px solid rgba(22,163,74,0.2)',
                                    padding: '0.35rem 0.8rem', borderRadius: '5px', fontSize: '0.8rem', fontWeight: '500',
                                }}>Select All</button>
                                <button onClick={deselectAll} style={{
                                    background: '#fef2f2', color: '#dc2626', border: '1px solid rgba(220,38,38,0.2)',
                                    padding: '0.35rem 0.8rem', borderRadius: '5px', fontSize: '0.8rem', fontWeight: '500',
                                }}>Deselect All</button>
                            </div>
                        </div>

                        {ocrResult.absentees.length === 0 ? (
                            <div className="empty-state">
                                <div className="icon">✅</div>
                                <p>No absent students detected from the attendance sheet.</p>
                            </div>
                        ) : (
                            <table className="griet-table">
                                <thead>
                                    <tr>
                                        <th style={{ width: '50px' }}>Select</th>
                                        <th>Roll Number</th>
                                        <th>Student Name</th>
                                        <th>Parent Name</th>
                                        <th>Parent Phone</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {ocrResult.absentees.map((student) => (
                                        <tr key={student.rollNumber}
                                            onClick={() => toggleStudent(student.rollNumber)}
                                            style={{
                                                cursor: 'pointer',
                                                background: selectedRolls[student.rollNumber] ? '#fef2f2' : 'transparent',
                                            }}>
                                            <td style={{ textAlign: 'center' }}>
                                                <input
                                                    type="checkbox"
                                                    checked={!!selectedRolls[student.rollNumber]}
                                                    onChange={() => toggleStudent(student.rollNumber)}
                                                    style={{
                                                        width: '18px', height: '18px', cursor: 'pointer',
                                                        accentColor: '#800000',
                                                    }}
                                                />
                                            </td>
                                            <td style={{ fontWeight: '600', color: '#800000' }}>{student.rollNumber}</td>
                                            <td style={{ fontWeight: '500' }}>{student.name}</td>
                                            <td>{student.parentName}</td>
                                            <td>{student.parentPhone}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>

                    {/* Action buttons */}
                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                        <button className="btn-primary" onClick={handleTriggerCalls}
                            disabled={Object.values(selectedRolls).filter(Boolean).length === 0}
                            style={{ padding: '0.85rem 2.5rem', fontSize: '1rem' }}>
                            📞 Confirm & Trigger Calls ({Object.values(selectedRolls).filter(Boolean).length})
                        </button>
                        <button className="btn-outline" onClick={handleReset}
                            style={{ padding: '0.85rem 1.5rem' }}>
                            ← Re-Upload
                        </button>
                    </div>
                </div>
            )}

            {/* ═══ STEP 4: CALLING ═══ */}
            {(step === 'calling' || step === 'done') && ocrResult && (
                <div>
                    {/* Progress bar */}
                    <div className="griet-card" style={{ padding: '1.2rem', marginBottom: '1.5rem' }}>
                        <div style={{
                            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                            marginBottom: '0.6rem',
                        }}>
                            <h3 style={{ fontSize: '1rem', margin: 0 }}>
                                {step === 'calling' ? '📞 Calling Parents...' : '✅ All Calls Complete'}
                            </h3>
                            <span style={{ fontSize: '0.85rem', color: '#6b7280', fontWeight: '600' }}>
                                {callProgress.done} / {callProgress.total}
                            </span>
                        </div>
                        <div style={{
                            width: '100%', height: '8px', background: '#e5e2db',
                            borderRadius: '4px', overflow: 'hidden',
                        }}>
                            <div style={{
                                width: `${callProgress.total > 0 ? (callProgress.done / callProgress.total) * 100 : 0}%`,
                                height: '100%',
                                background: step === 'done' ? '#16a34a' : '#800000',
                                borderRadius: '4px',
                                transition: 'width 0.5s ease',
                            }} />
                        </div>
                    </div>

                    {/* Call results table */}
                    <div className="griet-card" style={{ marginBottom: '1.5rem' }}>
                        <table className="griet-table">
                            <thead>
                                <tr>
                                    <th>Roll Number</th>
                                    <th>Student Name</th>
                                    <th>Parent Phone</th>
                                    <th>Call Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {ocrResult.absentees
                                    .filter(s => selectedRolls[s.rollNumber])
                                    .map((student) => {
                                        const result = callResults[student.rollNumber];
                                        const isCalling = currentCall === student.rollNumber;

                                        return (
                                            <tr key={student.rollNumber} style={{
                                                background: isCalling ? '#fffbeb' : 'transparent',
                                            }}>
                                                <td style={{ fontWeight: '600', color: '#800000' }}>
                                                    {student.rollNumber}
                                                </td>
                                                <td>{student.name}</td>
                                                <td>{student.parentPhone}</td>
                                                <td>
                                                    {isCalling ? (
                                                        <span style={{
                                                            display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                                                            color: '#d97706', fontWeight: '600', fontSize: '0.85rem',
                                                        }}>
                                                            <span style={{ animation: 'pulse 1s ease-in-out infinite' }}>📞</span>
                                                            Calling...
                                                        </span>
                                                    ) : result ? (
                                                        <span className={`badge ${result.status === 'failed' ? 'badge-danger' : 'badge-success'}`}>
                                                            {result.status === 'failed' ? '❌ Failed' : `✅ ${result.status.toUpperCase()}`}
                                                        </span>
                                                    ) : (
                                                        <span style={{ color: '#9ca3af', fontSize: '0.85rem' }}>
                                                            ⏳ Waiting...
                                                        </span>
                                                    )}
                                                    {result?.error && (
                                                        <div style={{ fontSize: '0.75rem', color: '#dc2626', marginTop: '0.2rem' }}>
                                                            {result.error}
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                            </tbody>
                        </table>
                    </div>

                    {/* Done actions */}
                    {step === 'done' && (
                        <div style={{ textAlign: 'center' }}>
                            <div style={{
                                background: '#f0fdf4', border: '1px solid rgba(22,163,74,0.2)',
                                borderRadius: '8px', padding: '1rem', marginBottom: '1rem',
                                color: '#16a34a', fontWeight: '500',
                            }}>
                                ✅ All {callProgress.total} call(s) processed. Attendance log saved.
                            </div>
                            <button className="btn-primary" onClick={handleReset}
                                style={{ padding: '0.75rem 2rem' }}>
                                📤 Upload Another Sheet
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default UploadAttendance;

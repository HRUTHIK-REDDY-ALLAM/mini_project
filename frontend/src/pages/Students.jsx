import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import AuthContext from '../context/AuthContext';

const Students = () => {
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formData, setFormData] = useState({
        rollNumber: '', name: '', parentName: '', parentPhone: '', class: '', section: ''
    });
    const { token } = useContext(AuthContext);

    const fetchStudents = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/students', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setStudents(res.data);
            setError('');
        } catch (err) {
            console.error('Error fetching students:', err);
            setError('Unable to connect to server. Please ensure the backend is running.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStudents();
    }, [token]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://localhost:5000/api/students', formData, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setIsModalOpen(false);
            setFormData({ rollNumber: '', name: '', parentName: '', parentPhone: '', class: '', section: '' });
            fetchStudents();
        } catch (err) {
            alert(err.response?.data?.message || 'Error adding student');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this student?')) return;
        try {
            await axios.delete(`http://localhost:5000/api/students/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchStudents();
        } catch (err) {
            console.error('Error deleting student:', err);
        }
    };

    return (
        <div>
            <div className="page-header">
                <h1>Manage Students</h1>
                <button
                    onClick={() => {
                        setFormData({ rollNumber: '', name: '', parentName: '', parentPhone: '', class: '', section: '' });
                        setIsModalOpen(true);
                    }}
                    className="btn-primary"
                >
                    + Add Student
                </button>
            </div>

            {loading ? (
                <p className="loading-text">Loading students...</p>
            ) : error ? (
                <div className="griet-card" style={{ padding: '2rem' }}>
                    <div className="empty-state">
                        <div className="icon">⚠️</div>
                        <p style={{ color: '#d97706', fontWeight: '500' }}>{error}</p>
                    </div>
                </div>
            ) : students.length === 0 ? (
                <div className="griet-card" style={{ padding: '2rem' }}>
                    <div className="empty-state">
                        <div className="icon">🎓</div>
                        <p>No students registered yet.</p>
                        <p style={{ fontSize: '0.85rem', marginTop: '0.3rem' }}>Click "Add Student" to register your first student.</p>
                    </div>
                </div>
            ) : (
                <div className="griet-card" style={{ overflowX: 'auto' }}>
                    <table className="griet-table">
                        <thead>
                            <tr>
                                <th>Roll No</th>
                                <th>Name</th>
                                <th>Class</th>
                                <th>Parent Name</th>
                                <th>Parent Phone</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {students.map((student) => (
                                <tr key={student.rollNumber}>
                                    <td style={{ fontWeight: '600', color: '#800000' }}>{student.rollNumber}</td>
                                    <td style={{ fontWeight: '500' }}>{student.name}</td>
                                    <td>
                                        {student.class && student.section
                                            ? `${student.class} - ${student.section}`
                                            : student.class || '—'}
                                    </td>
                                    <td>{student.parentName}</td>
                                    <td>{student.parentPhone}</td>
                                    <td>
                                        <button
                                            onClick={() => handleDelete(student.rollNumber)}
                                            className="btn-danger"
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Add Student Modal */}
            {isModalOpen && (
                <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setIsModalOpen(false); }}>
                    <div className="modal-content">
                        <h2 style={{ marginBottom: '1.2rem', fontSize: '1.2rem', color: '#800000' }}>Add New Student</h2>
                        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', fontWeight: '600', color: '#4b5563' }}>
                                    Roll Number
                                </label>
                                <input
                                    name="rollNumber" placeholder="e.g. 23241A3309" required
                                    value={formData.rollNumber} onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', fontWeight: '600', color: '#4b5563' }}>
                                    Student Name
                                </label>
                                <input
                                    name="name" placeholder="Full name" required
                                    value={formData.name} onChange={handleChange}
                                />
                            </div>
                            <div style={{ display: 'flex', gap: '0.8rem' }}>
                                <div style={{ flex: 1 }}>
                                    <label style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', fontWeight: '600', color: '#4b5563' }}>
                                        Class
                                    </label>
                                    <input
                                        name="class" placeholder="e.g. 3rd Year"
                                        value={formData.class} onChange={handleChange}
                                    />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <label style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', fontWeight: '600', color: '#4b5563' }}>
                                        Section
                                    </label>
                                    <input
                                        name="section" placeholder="e.g. A"
                                        value={formData.section} onChange={handleChange}
                                    />
                                </div>
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', fontWeight: '600', color: '#4b5563' }}>
                                    Parent Name
                                </label>
                                <input
                                    name="parentName" placeholder="Parent's full name" required
                                    value={formData.parentName} onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', fontWeight: '600', color: '#4b5563' }}>
                                    Parent Phone
                                </label>
                                <input
                                    name="parentPhone" placeholder="e.g. 9876543210" required
                                    value={formData.parentPhone} onChange={handleChange}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '0.8rem', marginTop: '0.5rem' }}>
                                <button type="submit" className="btn-primary" style={{ flex: 1, padding: '0.7rem' }}>
                                    Save Student
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="btn-outline"
                                    style={{ flex: 1, padding: '0.7rem' }}
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Students;

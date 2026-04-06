import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import AuthContext from '../context/AuthContext';

const Students = () => {
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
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
        } catch (error) {
            console.error('Error fetching students:', error);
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
            fetchStudents(); // Refresh list
        } catch (error) {
            alert(error.response?.data?.message || 'Error adding student');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this student?')) return;
        try {
            await axios.delete(`http://localhost:5000/api/students/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchStudents();
        } catch (error) {
            console.error('Error deleting student:', error);
        }
    };

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h1 style={{ fontSize: '2rem' }}>Manage Students</h1>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="btn-primary"
                    style={{ padding: '0.75rem 1.5rem' }}
                >
                    + Add Student
                </button>
            </div>

            {loading ? (
                <p>Loading...</p>
            ) : (
                <div className="glass-panel" style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--border)' }}>
                                <th style={{ padding: '1rem' }}>Roll No</th>
                                <th style={{ padding: '1rem' }}>Name</th>
                                <th style={{ padding: '1rem' }}>Class</th>
                                <th style={{ padding: '1rem' }}>Parent Name</th>
                                <th style={{ padding: '1rem' }}>Parent Phone</th>
                                <th style={{ padding: '1rem' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {students.map((student) => (
                                <tr key={student.rollNumber} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                    <td style={{ padding: '1rem' }}>{student.rollNumber}</td>
                                    <td style={{ padding: '1rem', fontWeight: 'bold' }}>{student.name}</td>
                                    <td style={{ padding: '1rem' }}>{student.class} - {student.section}</td>
                                    <td style={{ padding: '1rem' }}>{student.parentName}</td>
                                    <td style={{ padding: '1rem' }}>{student.parentPhone}</td>
                                    <td style={{ padding: '1rem' }}>
                                        <button
                                            onClick={() => handleDelete(student.rollNumber)}
                                            style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#ef4444', border: 'none', padding: '0.5rem', borderRadius: '4px', cursor: 'pointer' }}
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

            {/* Simple Modal */}
            {isModalOpen && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
                }}>
                    <div className="glass-panel" style={{ width: '400px', padding: '2rem' }}>
                        <h2 style={{ marginBottom: '1rem' }}>Add New Student</h2>
                        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <input
                                name="rollNumber" placeholder="Roll Number (e.g. 21CS101)" required
                                value={formData.rollNumber} onChange={handleChange}
                                style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', color: 'white', borderRadius: '8px' }}
                            />
                            <input
                                name="name" placeholder="Student Name" required
                                value={formData.name} onChange={handleChange}
                                style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', color: 'white', borderRadius: '8px' }}
                            />
                            <div style={{ display: 'flex', gap: '1rem' }}>
                                <input
                                    name="class" placeholder="Class" required
                                    value={formData.class} onChange={handleChange}
                                    style={{ flex: 1, padding: '0.75rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', color: 'white', borderRadius: '8px' }}
                                />
                                <input
                                    name="section" placeholder="Section" required
                                    value={formData.section} onChange={handleChange}
                                    style={{ flex: 1, padding: '0.75rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', color: 'white', borderRadius: '8px' }}
                                />
                            </div>
                            <input
                                name="parentName" placeholder="Parent Name" required
                                value={formData.parentName} onChange={handleChange}
                                style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', color: 'white', borderRadius: '8px' }}
                            />
                            <input
                                name="parentPhone" placeholder="Parent Phone" required
                                value={formData.parentPhone} onChange={handleChange}
                                style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', color: 'white', borderRadius: '8px' }}
                            />

                            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                <button type="submit" className="btn-primary" style={{ flex: 1, padding: '0.75rem' }}>Save</button>
                                <button type="button" onClick={() => setIsModalOpen(false)} style={{ flex: 1, padding: '0.75rem', background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-muted)', borderRadius: '8px', cursor: 'pointer' }}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Students;

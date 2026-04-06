import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import UploadAttendance from './pages/UploadAttendance';
import History from './pages/History';
import Students from './pages/Students';
import PrivateRoute from './components/PrivateRoute';
import Layout from './components/Layout';

function App() {
    return (
        <Router>
            <AuthProvider>
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    <Route
                        path="/dashboard"
                        element={
                            <PrivateRoute>
                                <Layout>
                                    <Dashboard />
                                </Layout>
                            </PrivateRoute>
                        }
                    />

                    <Route
                        path="/upload"
                        element={
                            <PrivateRoute>
                                <Layout>
                                    <UploadAttendance />
                                </Layout>
                            </PrivateRoute>
                        }
                    />

                    <Route
                        path="/history"
                        element={
                            <PrivateRoute>
                                <Layout>
                                    <History />
                                </Layout>
                            </PrivateRoute>
                        }
                    />

                    <Route
                        path="/students"
                        element={
                            <PrivateRoute>
                                <Layout>
                                    <Students />
                                </Layout>
                            </PrivateRoute>
                        }
                    />

                    <Route path="/" element={<Navigate to="/dashboard" />} />
                </Routes>
            </AuthProvider>
        </Router>
    );
}

export default App;

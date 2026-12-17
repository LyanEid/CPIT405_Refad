import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router';
import 'leaflet/dist/leaflet.css';
import './styles.css';
import { AuthProvider, ProtectedRoute } from './auth.jsx';
import Layout from './components/Layout.jsx';
import { Home, Welcome, NotFound } from './pages/Home.jsx';
import { Login, Register, Profile } from './pages/Account.jsx';
import { Neighborhoods, Suggestions, Suggest } from './pages/Residents.jsx';
import { BusinessLayout, Discover, Evaluate, History, Chatbot } from './pages/Business.jsx';
import { Opportunities, Opportunity, Publish, Requests } from './pages/CoInvestment.jsx';

// all the pages of the site
function App() {
    return (
        <BrowserRouter basename={import.meta.env.BASE_URL}>
            <AuthProvider>
                <Routes>
                    <Route element={<Layout />}>
                        <Route path="/" element={<Home />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route path="/welcome" element={<Welcome />} />
                        <Route path="/neighborhoods" element={<Neighborhoods />} />
                        <Route path="/suggestions" element={<Suggestions />} />
                        <Route path="/suggestions/new" element={<Suggest />} />
                        <Route path="/suggestions/:id/edit" element={<Suggest />} />

                        {/* pages that need sign in */}
                        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                        <Route path="/suggestions/mine" element={<ProtectedRoute role="Resident"><Suggestions mine /></ProtectedRoute>} />

                        {/* investor pages */}
                        <Route path="/chatbot" element={<ProtectedRoute role="Investor"><Chatbot /></ProtectedRoute>} />
                        <Route path="/business" element={<ProtectedRoute role="Investor"><BusinessLayout /></ProtectedRoute>}>
                            <Route index element={<Navigate to="discover" replace />} />
                            <Route path="discover" element={<Discover />} />
                            <Route path="evaluate" element={<Evaluate />} />
                            <Route path="evaluate/:id" element={<Evaluate />} />
                            <Route path="history" element={<History />} />
                            <Route path="history/:id" element={<History />} />
                        </Route>
                        <Route path="/opportunities" element={<ProtectedRoute role="Investor"><Outlet /></ProtectedRoute>}>
                            <Route index element={<Opportunities />} />
                            <Route path="new" element={<Publish />} />
                            <Route path="requests" element={<Requests />} />
                            <Route path=":id" element={<Opportunity />} />
                            <Route path=":id/edit" element={<Publish />} />
                        </Route>

                        <Route path="*" element={<NotFound />} />
                    </Route>
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}

const root = createRoot(document.getElementById('root'));
root.render(
    <StrictMode>
        <App />
    </StrictMode>
);

import { createContext, useContext, useState, useEffect } from 'react';
import { Navigate } from 'react-router';
import { getJson, sendJson } from './utils.js';

// keeps the signed in user for every page
const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    //ask php who is signed in when the site opens
    useEffect(() => {
        const checkSession = async () => {
            try {
                const data = await getJson('account.php');
                setUser(data.user);
            } catch {
                setUser(null);
            }
            setLoading(false);
        };
        checkSession();
    }, []);

    async function login(email, password) {
        const data = await sendJson('account.php?action=login', 'POST', { email, password });
        setUser(data.user);
        return data.user;
    }

    async function signup(name, email, password, role) {
        const data = await sendJson('account.php?action=register', 'POST', { name, email, password, role });
        setUser(data.user);
        return data.user;
    }

    async function logout() {
        await sendJson('account.php?action=logout', 'POST');
        setUser(null);
    }

    async function updateProfile(name, email) {
        const data = await sendJson('account.php?action=profile', 'PUT', { name, email });
        setUser(data.user);
    }

    const value = { user, loading, login, signup, logout, updateProfile };

    return (
        <AuthContext.Provider value={value}>
            {loading ? <p className="content standalone" role="status">Loading…</p> : children}
        </AuthContext.Provider>
    );
}

// show the page only if the user is signed in (and has the right role)
export function ProtectedRoute({ role, children }) {
    const { user } = useAuth();

    if (!user) {
        return <Navigate to="/login" replace />;
    }
    if (role && user.Role !== role) {
        return <Navigate to="/" replace />;
    }
    return children;
}

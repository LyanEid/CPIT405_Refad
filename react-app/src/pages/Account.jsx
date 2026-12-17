import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import { useAuth } from '../auth.jsx';
import { Brand, Message } from '../components/Layout.jsx';

const base = import.meta.env.BASE_URL + 'assets/images/';
const photos = [
    ['jeddah-waterfront.jpg', 'Jeddah’s skyline beside the Red Sea'],
    ['al-balad.jpg', 'Traditional buildings in Jeddah'],
    ['jeddah-promenade.jpg', 'A palm-lined seafront in Jeddah'],
];

//photos that change on the login and sign up pages
function AuthCarousel() {
    const [index, setIndex] = useState(0);
    const [playing, setPlaying] = useState(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    useEffect(() => {
        if (!playing) {
            return;
        }
        const timer = setInterval(() => {
            setIndex(current => (current + 1) % photos.length);
        }, 5000);
        return () => clearInterval(timer);
    }, [playing, index]);

    function move(direction) {
        setIndex((index + direction + photos.length) % photos.length);
    }

    const toggleText = playing ? 'Pause slideshow' : 'Play slideshow';

    return (
        <div className="auth-carousel" aria-label="Jeddah photography">
            <img src={base + photos[index][0]} alt={photos[index][1]} />
            <div className="auth-carousel-controls">
                <button type="button" aria-label="Previous photo" onClick={() => move(-1)}>‹</button>
                <button type="button" className="slide-toggle" aria-label={toggleText} title={toggleText} onClick={() => setPlaying(!playing)}>
                    {playing ? '❚❚ Pause' : '▶ Play'}
                </button>
                <button type="button" aria-label="Next photo" onClick={() => move(1)}>›</button>
            </div>
        </div>
    );
}

// one form for both login and sign up
function AccountForm({ register }) {
    const [name, setName] = useState('');
    const [role, setRole] = useState('Investor');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [sending, setSending] = useState(false);
    const { login, signup } = useAuth();
    const navigate = useNavigate();

    async function handleSubmit(event) {
        event.preventDefault();
        setSending(true);
        try {
            if (register) {
                await signup(name, email, password, role);
                navigate('/', { state: { message: 'Your account was created successfully.' } });
            } else {
                await login(email, password);
                navigate('/', { state: { message: 'You signed in successfully.' } });
            }
        } catch (problem) {
            setError(problem.message);
            setSending(false);
        }
    }

    return (
        <section className="auth-stage">
            <AuthCarousel />
            <div className="auth-panel">
                <Brand className="auth-brand" />
                <nav className="auth-tabs" aria-label="Account access">
                    <NavLink to="/login">Sign in</NavLink>
                    <NavLink to="/register">Sign up</NavLink>
                </nav>
                <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
                <p className="auth-intro">{register ? 'Join Refad as an investor or resident.' : 'Sign in to continue to Refad.'}</p>
                {error && <p className="form-error" role="alert">{error}</p>}
                <form className="nio-form auth-form" onSubmit={handleSubmit}>
                    {register && (
                        <>
                            <label>Full name <input name="name" value={name} onChange={e => setName(e.target.value)} maxLength="100" autoComplete="name" required /></label>
                            <label>Account role
                                <select name="role" value={role} onChange={e => setRole(e.target.value)} required>
                                    <option value="Investor">Investor</option>
                                    <option value="Resident">Resident</option>
                                </select>
                            </label>
                        </>
                    )}
                    <label>Email <input name="email" type="email" value={email} onChange={e => setEmail(e.target.value)}
                        autoComplete={register ? 'email' : 'username'} maxLength="254" required /></label>
                    <label>Password <input name="password" type="password" value={password} onChange={e => setPassword(e.target.value)}
                        minLength={register ? 8 : undefined} placeholder={register ? 'At least 8 characters' : undefined} maxLength="72"
                        autoComplete={register ? 'new-password' : 'current-password'} required /></label>
                    <button className="button burgundy-button" disabled={sending}>{register ? 'Create account' : 'Sign in'} <span aria-hidden="true">→</span></button>
                    <Link className="button outline auth-guest" to="/neighborhoods">Continue as a guest</Link>
                </form>
            </div>
        </section>
    );
}

export function Login() {
    return <AccountForm register={false} />;
}

export function Register() {
    return <AccountForm register={true} />;
}

//account page: edit name and email, or sign out
export function Profile() {
    const { user, updateProfile, logout } = useAuth();
    const [name, setName] = useState(user.Name);
    const [email, setEmail] = useState(user.Email);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState(false);
    const navigate = useNavigate();

    async function handleSubmit(event) {
        event.preventDefault();
        try {
            await updateProfile(name, email);
            setError('');
            setSaved(true);
        } catch (problem) {
            setError(problem.message);
            setSaved(false);
        }
    }

    async function handleLogout() {
        navigate('/welcome', { replace: true, state: { message: 'You signed out successfully.' } });
        try {
            await logout();
        } catch (problem) {
            navigate('/welcome', { replace: true, state: { message: problem.message } });
        }
    }

    return (
        <section className="content standalone">
            <h1>Profile</h1>
            <p>{user.Role + ' account'}</p>
            <Message type="error" text={error} />
            {saved && <Message type="success" text="Profile updated." />}
            <form className="nio-form" onSubmit={handleSubmit}>
                <label>Name<input name="name" value={name} onChange={e => setName(e.target.value)} required maxLength="100" /></label>
                <label>Email<input name="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required maxLength="254" /></label>
                <div><button className="button">Save changes</button></div>
            </form>
            <div className="account-nav">
                <button type="button" className="button outline" onClick={handleLogout}>Sign out</button>
            </div>
        </section>
    );
}

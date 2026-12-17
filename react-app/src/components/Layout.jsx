import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../auth.jsx';

// header and nav on every page (investors get more links)
export default function Layout() {
    const { user } = useAuth();
    const location = useLocation();
    const investor = user?.Role === 'Investor';

    let pageClass = 'page';
    if (location.pathname === '/login' || location.pathname === '/register') {
        pageClass = 'page auth-page';
    } else if (investor) {
        pageClass = 'page workspace-page';
    }

    return (
        <div className={pageClass}>
            <IconLibrary />
            <header>
                <Brand />
                <nav className={investor ? 'pill-nav primary-nav investor-nav' : 'pill-nav primary-nav'} aria-label="Main navigation">
                    <NavButton to="/" label="Home" icon="home" end />
                    {investor ? (
                        <>
                            <NavButton to="/business" label="Business" icon="business" />
                            <NavButton to="/opportunities" label="Co-Investment" icon="partnership" />
                            <NavButton to="/chatbot" label="Chatbot" icon="chat" />
                            <NavButton to="/suggestions" label="Resident Suggestions" icon="suggestions" />
                        </>
                    ) : (
                        <NavButton to="/neighborhoods" label="Neighborhoods" icon="neighborhood" />
                    )}
                    <NavButton to={user ? '/profile' : '/login'} label="Account" icon="account" />
                </nav>
            </header>
            <main>
                <Outlet />
            </main>
        </div>
    );
}

export function NavButton({ to, label, icon, end }) {
    return (
        <NavLink className="nav-pill" to={to} end={end}>
            {icon && <GlassIcon name={icon} />}
            <span>{label}</span>
        </NavLink>
    );
}

//the Refad logo
export function Brand({ className = '' }) {
    return (
        <Link className={'brand refad-brand ' + className} to="/">
            <span className="refad-ar" lang="ar" dir="rtl">رِفاد</span>
            <span className="refad-en" lang="en">Refad</span>
        </Link>
    );
}

// success or error message
export function Message({ type, text }) {
    if (!text) {
        return null;
    }
    if (type === 'error') {
        return <p className="notice" role="alert">{text}</p>;
    }
    return <p className="success" role="status">{text}</p>;
}

//svg icons used in the nav
function IconLibrary() {
    return (
        <svg className="refad-icon-library" width="0" height="0" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
            <symbol id="refad-icon-home" viewBox="0 0 24 24"><path d="m3 10 9-7 9 7M5 9v11h5v-6h4v6h5V9" /></symbol>
            <symbol id="refad-icon-neighborhood" viewBox="0 0 24 24"><path d="M3 20h18M5 20V8l5-3 5 3v12m0-9h4v9M8 10h3m-3 4h3m-3 3h3" /></symbol>
            <symbol id="refad-icon-business" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="3" /><path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M3 12a27 27 0 0 0 18 0m-11 1h4" /></symbol>
            <symbol id="refad-icon-partnership" viewBox="0 0 24 24"><path d="m3 11 4-6 4 2m10 4-4-6-4 2-4 4 2 2 2-1 4 4-3 3h-3l-6-6m12 3 4-5M7 15l2-2" /></symbol>
            <symbol id="refad-icon-chat" viewBox="0 0 24 24"><path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-1-2V7a2 2 0 0 1 2-2Z" /><path d="M8 11h8" /></symbol>
            <symbol id="refad-icon-suggestions" viewBox="0 0 24 24"><path d="M7 10a5 5 0 1 1 10 0c0 2-1 3-2 4l-1 2h-4l-1-2c-1-1-2-2-2-4Zm3 9h4m-3 2h2M2 10h2m16 0h2M5 4l2 2m10 0 2-2" /></symbol>
            <symbol id="refad-icon-map" viewBox="0 0 24 24"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></symbol>
            <symbol id="refad-icon-account" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2" /></symbol>
        </svg>
    );
}

export function GlassIcon({ name }) {
    return (
        <span className="glass-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" focusable="false"><use href={'#refad-icon-' + name} /></svg>
        </span>
    );
}

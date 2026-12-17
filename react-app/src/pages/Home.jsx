import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../auth.jsx';
import { MapExplorer } from '../components/Maps.jsx';
import { Message } from '../components/Layout.jsx';

const base = import.meta.env.BASE_URL + 'assets/images/';

const photos = [
    ['al-balad.jpg', 'Beit Nassif in Jeddah’s historic Al-Balad district', 'Al-Balad, Jeddah · Visit Saudi'],
    ['jeddah-waterfront.jpg', 'Jeddah’s waterfront beside the Red Sea', 'Jeddah Waterfront · Saudi Press Agency'],
    ['jeddah-promenade.jpg', 'The waterfront promenade in Jeddah', 'Jeddah Corniche · Saudi Press Agency'],
];

// photos at the top of the home page
function HeroGallery() {
    const [current, setCurrent] = useState(0);
    const [file, description, credit] = photos[current];

    function showNext() {
        setCurrent((current + 1) % photos.length);
    }

    return (
        <figure className="hero-photo">
            <img src={base + file} alt={description} />
            <figcaption aria-live="polite">{credit}</figcaption>
            <button type="button" className="hero-photo-next" aria-label="Next photo of Jeddah" onClick={showNext}>›</button>
            <span className="hero-location-object" aria-hidden="true"><i></i><b></b></span>
        </figure>
    );
}

export function Home() {
    const { user } = useAuth();
    const investor = user?.Role === 'Investor';
    const location = useLocation();

    return (
        <>
            <Message type="success" text={location.state?.message} />
            <section className="nio-hero">
                <div className="hero-content">
                    <h1>Find the right business for any neighborhood.</h1>
                    <p>Explore what Jeddah’s neighborhoods need and turn resident suggestions into business ideas.</p>
                    <div className="actions">
                        {investor ? (
                            <>
                                <Link className="button light" to="/business/discover">Discover a business →</Link>
                                <Link className="button glass" to="/suggestions">View Resident Suggestions</Link>
                            </>
                        ) : (
                            <Link className="button glass" to="/suggestions/new">Make a suggestion</Link>
                        )}
                    </div>
                </div>
                <HeroGallery />
            </section>
            <section className="home-explorer">
                <div className="section-title">
                    <div>
                        <h2>Explore Jeddah</h2>
                        <p>{investor
                            ? 'Choose a neighborhood to see its business needs, resident interest and estimated startup cost.'
                            : 'Choose a neighborhood to see its business needs and resident interest.'}</p>
                    </div>
                </div>
                <MapExplorer />
            </section>
        </>
    );
}

//page after sign in, sign up or sign out
export function Welcome() {
    const { user } = useAuth();
    const location = useLocation();
    const message = location.state?.message;

    return (
        <section className="content standalone">
            <h1>{user ? `Welcome, ${user.Name}` : 'Signed out'}</h1>
            <Message type="success" text={message} />
            {user?.Role === 'Investor' && (
                <>
                    <Link className="button" to="/business/discover">Discover business opportunities</Link>{' '}
                    <Link className="button outline" to="/opportunities">Browse co-investment opportunities</Link>
                </>
            )}
            {user?.Role === 'Resident' && <Link className="button" to="/neighborhoods">Explore neighborhoods</Link>}
            {!user && <Link className="button" to="/">Home</Link>}
        </section>
    );
}

export function NotFound() {
    return (
        <>
            <h1>Page not found</h1>
            <p>This page does not exist.</p>
            <Link className="button" to="/">Back to home</Link>
        </>
    );
}

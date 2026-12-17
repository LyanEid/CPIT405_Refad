import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { useAuth } from '../auth.jsx';
import { getJson, sendJson } from '../utils.js';
import { GlassIcon, Message, NavButton } from '../components/Layout.jsx';
import { Field, SearchSelect, Select, TextArea } from '../components/Fields.jsx';
import { SuggestionCard } from '../components/Cards.jsx';

function ResidentNav() {
    const { user } = useAuth();
    return (
        <nav className="section-nav pill-nav" aria-label="Residents">
            <NavButton to="/neighborhoods" label="Neighborhoods" />
            <NavButton to="/suggestions" label="Suggestions" end />
            {user?.Role === 'Resident' && <NavButton to="/suggestions/mine" label="My suggestions" />}
            <NavButton to="/suggestions/new" label="Suggest a business" />
        </nav>
    );
}

function NeighborhoodFilter({ neighborhoods, area, onChoose }) {
    return (
        <div className="controls">
            <SearchSelect label="Neighborhood" name="area" options={neighborhoods} value={area}
                empty="All neighborhoods" onChange={event => onChoose(event.target.value)} />
        </div>
    );
}

// card for one neighborhood with its mini map
function NeighborhoodCard({ area }) {
    return (
        <article className="resident-hood">
            <div className="glass-card-heading"><GlassIcon name="neighborhood" /><h2>{area.name}</h2></div>
            <dl className="resident-stats">
                <div><dt>Suggestions</dt><dd>{area.suggestions}</dd></div>
                <div><dt>Supports</dt><dd>{area.supports}</dd></div>
            </dl>
            <h3>Most requested</h3>
            {area.top.length === 0 && <p className="card-empty">No requests yet. Be the first to suggest a business.</p>}
            {area.top.length > 0 && (
                <ul>
                    {area.top.map(entry => <li key={entry.category}><strong>{entry.category}</strong> <span>{entry.residents}</span></li>)}
                </ul>
            )}
            <div className="card-actions">
                <Link className="button card-button" to={'/suggestions?area=' + area.id}>View suggestions →</Link>
                <Link className="button outline" to={'/suggestions/new?area=' + area.id}>Suggest here</Link>
            </div>
        </article>
    );
}

//neighborhoods page with a filter
export function Neighborhoods() {
    const { user } = useAuth();
    const [neighborhoods, setNeighborhoods] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            try {
                const data = await getJson('lists.php?action=neighborhoods');
                setNeighborhoods(data.neighborhoods);
            } catch (problem) {
                setError(problem.message);
            }
        };
        fetchData();
    }, []);

    if (user?.Role === 'Investor') {
        return <Navigate to="/suggestions" replace />;
    }

    return (
        <section className="content standalone resident-overview">
            <ResidentNav />
            <div className="resident-heading">
                <div><h1>Jeddah neighborhoods</h1><p>Explore what residents are asking for in each neighborhood.</p></div>
                <Link className="button" to="/suggestions/new">+ Add Suggestion</Link>
            </div>
            <Message type="error" text={error} />
            {!neighborhoods && !error && <p role="status">Loading…</p>}
            <div className="resident-hoods">
                {neighborhoods && neighborhoods.map(area => <NeighborhoodCard key={area.id} area={area} />)}
            </div>
            <p className="notice">Counts show suggestions and supports made by residents on Refad.</p>
        </section>
    );
}

// all suggestions, or only mine
export function Suggestions({ mine = false }) {
    const { user } = useAuth();
    const investor = user?.Role === 'Investor';
    const [suggestions, setSuggestions] = useState(null);
    const [neighborhoods, setNeighborhoods] = useState({});
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [deleted, setDeleted] = useState('');
    const [searchParams, setSearchParams] = useSearchParams();
    const area = searchParams.get('area') ?? '';
    const location = useLocation();

    useEffect(() => {
        const fetchData = async () => {
            try {
                const data = await getJson('suggestions.php');
                const options = await getJson('lists.php');
                setSuggestions(data.suggestions);
                setNeighborhoods(options.neighborhoods);
            } catch (problem) {
                setError(problem.message);
            }
        };
        fetchData();
    }, []);

    async function handleSupport(id) {
        try {
            const data = await sendJson('suggestions.php?action=support', 'POST', { id });
            setNotice('');
            setSuggestions(suggestions.map(item => (item.id === id ? { ...item, count: data.count, canSupport: false } : item)));
            return true;
        } catch (problem) {
            setNotice(problem.message);
            return false;
        }
    }

    async function handleDelete(id) {
        try {
            const data = await sendJson('suggestions.php', 'DELETE', { id });
            setError('');
            setNotice('');
            setSuggestions(suggestions.filter(item => item.id !== id));
            setDeleted(data.message);
        } catch (problem) {
            setNotice(problem.message);
        }
    }

    let title = 'Neighborhood suggestions';
    if (investor) {
        title = 'Resident Suggestions';
    } else if (mine) {
        title = 'My suggestions';
    }

    let visible = suggestions ?? [];
    if (mine) {
        visible = visible.filter(item => item.mine);
    }
    if (area !== '') {
        visible = visible.filter(item => String(item.areaId) === area);
    }

    return (
        <section className="content standalone">
            {!investor && <ResidentNav />}
            <h1>{title}</h1>
            {investor && <p>Browse community suggestions by neighborhood. Select a card to see its details and the neighborhood on the map.</p>}
            <Message type="success" text={deleted || location.state?.message} />
            <Message type="error" text={error || notice} />
            <NeighborhoodFilter neighborhoods={neighborhoods} area={area}
                onChoose={value => setSearchParams(value ? { area: value } : {})} />
            {!suggestions && !error && <p role="status">Loading…</p>}
            {suggestions && visible.length === 0 && <p>No suggestions for this selection yet.</p>}
            <div className="match-list suggestion-list">
                {visible.map(item => <SuggestionCard key={item.id} suggestion={item} onSupport={investor ? undefined : handleSupport} onDelete={handleDelete} />)}
            </div>
            {!investor && <p className="credit">Support button from <a href="https://reactbits.dev/micro/pulse-heart" target="_blank" rel="noreferrer">React Bits · Pulse Heart</a></p>}
            {!investor && <p><Link className="button" to={'/suggestions/new' + (area ? '?area=' + area : '')}>Suggest a business</Link></p>}
        </section>
    );
}

//new suggestion, or edit one
export function Suggest() {
    const { user } = useAuth();
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const [options, setOptions] = useState(null);
    const [form, setForm] = useState({ area: searchParams.get('area') ?? '', category: '', title: '', description: '' });
    const [error, setError] = useState('');
    const [sending, setSending] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchData = async () => {
            try {
                const loaded = await getJson('lists.php');
                if (id) {
                    const data = await getJson('suggestions.php');
                    const saved = data.suggestions.find(item => String(item.id) === id && item.mine);
                    if (!saved) {
                        throw new Error('Suggestion not found.');
                    }
                    setForm({ area: String(saved.areaId), category: String(saved.categoryId), title: saved.title, description: saved.description });
                }
                setOptions(loaded);
            } catch (problem) {
                setError(problem.message);
            }
        };
        fetchData();
    }, [id]);

    if (user?.Role === 'Investor') {
        return <Navigate to="/suggestions" replace />;
    }

    function change(event) {
        setForm({ ...form, [event.target.name]: event.target.value });
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setSending(true);
        try {
            const data = id
                ? await sendJson('suggestions.php', 'PUT', { ...form, id })
                : await sendJson('suggestions.php', 'POST', form);
            navigate('/suggestions?area=' + form.area, { state: { message: data.message } });
        } catch (problem) {
            setError(problem.message);
            setSending(false);
        }
    }

    return (
        <section className="content standalone">
            <ResidentNav />
            <h1>{id ? 'Edit suggestion' : 'Suggest a business'}</h1>
            <Message type="error" text={error} />
            {!options && !error && <p role="status">Loading…</p>}
            {options && (
                <form className="nio-form" onSubmit={handleSubmit}>
                    <div className="form-grid two-columns">
                        <Select label="Neighborhood" name="area" empty="Choose a neighborhood" required value={form.area} onChange={change}
                            options={options.neighborhoods} searchLabel="Search neighborhoods" />
                        <Select label="Business category" name="category" empty="Choose a category" required value={form.category} onChange={change}
                            options={options.categories} searchLabel="Search business categories" />
                    </div>
                    <Field label="Title" name="title" maxLength="120" value={form.title} onChange={change} />
                    <TextArea label="Description" name="description" rows="4" value={form.description} onChange={change} />
                    <div><button className="button" disabled={sending}>{id ? 'Save changes' : 'Publish suggestion'}</button></div>
                </form>
            )}
        </section>
    );
}

import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate, useParams } from 'react-router';
import { getJson, sendJson, sar } from '../utils.js';
import { Message, NavButton } from '../components/Layout.jsx';
import { Field, Select } from '../components/Fields.jsx';
import { BusinessCard, SuggestionCard } from '../components/Cards.jsx';
import { CompareMap } from '../components/Maps.jsx';

// side menu of the business pages
export function BusinessLayout() {
    return (
        <section className="content standalone">
            <nav className="section-nav pill-nav" aria-label="Business">
                <NavButton to="/business/discover" label="Discover" />
                <NavButton to="/business/evaluate" label="Evaluate" />
                <NavButton to="/business/history" label="Evaluation history" />
            </nav>
            <Outlet />
        </section>
    );
}

const competitionLevels = () => ({
    low: 'Low (0–2 competitors)',
    medium: 'Medium (3–4 competitors)',
    high: 'High (5+ competitors)',
});

const emptyForm = { budget: '', area: '', category: '', risk: '' };

//discover: search for businesses and save the ones to evaluate
export function Discover() {
    const [options, setOptions] = useState(null);
    const [discovery, setDiscovery] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [error, setError] = useState('');
    const [found, setFound] = useState('');
    const [sending, setSending] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchData = async () => {
            try {
                const lists = await getJson('lists.php');
                const data = await getJson('business.php?action=discover');
                setOptions(lists);
                setDiscovery(data.discovery);
                if (data.discovery) {
                    setForm(data.discovery.preferences);
                }
            } catch (problem) {
                setError(problem.message);
            }
        };
        fetchData();
    }, []);

    function change(event) {
        setForm({ ...form, [event.target.name]: event.target.value });
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setSending(true);
        try {
            const data = await sendJson('business.php?action=discover', 'POST', form);
            setDiscovery(data.discovery);
            setError('');
            const count = data.discovery.matches.length;
            if (count === 0) {
                setFound('No matching opportunities were found.');
            } else if (count === 1) {
                setFound('1 matching opportunity found.');
            } else {
                setFound(`${count} matching opportunities found.`);
            }
        } catch (problem) {
            setError(problem.message);
            setFound('');
        }
        setSending(false);
    }

    async function evaluate(id) {
        try {
            await sendJson('business.php?action=saved', 'POST', { id });
            navigate('/business/evaluate/' + id);
        } catch (problem) {
            setError(problem.message);
        }
    }

    if (!options) {
        return error ? <Message type="error" text={error} /> : <p role="status">Loading…</p>;
    }

    return (
        <div className="discover-workspace">
            <div className="workspace-intro">
                <h1>Discover business opportunities</h1>
                <p>Set your preferences to find matching businesses. Press “Evaluate opportunity” on the one you want to evaluate.</p>
            </div>
            <p className="notice">Demand, competition and cost figures are example data. “Residents interested” counts real suggestions and supports on Refad.</p>
            <Message type="error" text={error} />
            <form className="nio-form discover-filters" onSubmit={handleSubmit}>
                <div className="form-grid">
                    <Field label="Available budget (SAR)" name="budget" type="number" min={options.minimums.budget} step="0.01" value={form.budget} onChange={change}
                        hint={`Minimum ${sar(options.minimums.budget)}`} />
                    <Select label="Competition preference" name="risk" empty="Any level" options={competitionLevels()} keepOrder value={form.risk} onChange={change} />
                    <Select label="Neighborhood" name="area" empty="Any neighborhood" options={options.neighborhoods} value={form.area} onChange={change}
                        searchLabel="Search neighborhoods" />
                    <Select label="Business category" name="category" empty="Any category" options={options.categories} value={form.category} onChange={change}
                        searchLabel="Search business categories" />
                </div>
                <div><button className="button" disabled={sending}>Find opportunities</button></div>
            </form>
            <Message type="success" text={found} />
            {discovery && (
                <>
                    <h2>Matches ({discovery.matches.length})</h2>
                    {discovery.matches.length === 0 && <p>No candidates matched your preferences and budget.</p>}
                    <div className="match-list">
                        {discovery.matches.map(item => (
                            <BusinessCard key={item.id} item={item}>
                                <button type="button" className="button card-button" onClick={() => evaluate(item.id)}>Evaluate opportunity →</button>
                            </BusinessCard>
                        ))}
                    </div>
                    {discovery.unpriced.length > 0 && (
                        <>
                            <h2>Community leads with missing cost data</h2>
                            <ul>{discovery.unpriced.map(item => <li key={item.id}>{item.categoryName} · {item.areaName}</li>)}</ul>
                            <p>These leads could not be checked against your budget.</p>
                        </>
                    )}
                </>
            )}
        </div>
    );
}

function SavedCard({ item, onRemove }) {
    const navigate = useNavigate();

    function openFromCard(event) {
        if (!event.target.closest('button, a')) {
            navigate('/business/evaluate/' + item.id);
        }
    }

    return (
        <div className="opportunity-card clickable-card" onClick={openFromCard}>
            <span className="card-tags"><span className="tag tag-area">{item.areaName}</span></span>
            <strong className="opportunity-title">{item.categoryName}</strong>
            <span className="opportunity-amount">Estimated startup: <b>{item.costText}</b></span>
            <span className="card-actions">
                <Link className="button card-button" to={'/business/evaluate/' + item.id}>Evaluate →</Link>
                <button type="button" className="button outline" onClick={() => onRemove(item.id)}>Remove</button>
            </span>
        </div>
    );
}

const inputs = {
    cost: { rent: 'Rent and premises', equipment: 'Equipment', operations: 'Opening expenses' },
    profit: { sales: 'Expected revenue', monthly: 'Operating costs', cost: 'Startup capital' },
};
const actions = { cost: 'Startup Cost', profit: 'Profit Prediction', compare: 'Location Comparison', residents: 'Resident Suggestions' };
const buttons = { cost: 'Estimate startup cost', profit: 'Calculate profit', compare: 'Compare locations', residents: 'View suggestions' };

// form for one evaluation (cost, profit, compare or residents)
function EvaluationForm({ item, comparisons, minimums, onSaved }) {
    const [operation, setOperation] = useState('cost');
    const [values, setValues] = useState(item);
    const [locations, setLocations] = useState([]);
    const [error, setError] = useState('');
    const [sending, setSending] = useState(false);

    function changeValue(event) {
        setValues({ ...values, [event.target.name]: event.target.value });
    }

    function toggleLocation(id) {
        if (locations.includes(id)) {
            setLocations(locations.filter(entry => entry !== id));
        } else {
            setLocations([...locations, id]);
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();
        const amounts = {};
        Object.keys(inputs[operation] ?? {}).forEach(name => {
            amounts[name] = values[name] ?? '';
        });
        setSending(true);
        try {
            const data = await sendJson('business.php?action=evaluate', 'POST', { id: item.id, operation, values: amounts, locations });
            onSaved(data.recordId);
        } catch (problem) {
            setError(problem.message);
            setSending(false);
        }
    }

    return (
        <form className="nio-form" onSubmit={handleSubmit}>
            <label>Evaluation
                <select value={operation} onChange={event => { setOperation(event.target.value); setError(''); }}>
                    {Object.entries(actions).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
                </select>
            </label>
            <Message type="error" text={error} />
            {inputs[operation] && (
                <div className="form-grid">
                    {Object.entries(inputs[operation]).map(([name, label]) => (
                        <Field key={name} label={label + ' (SAR)'} name={name} type="number" min={minimums[name] ?? 0} step="0.01"
                            value={values[name] ?? ''} onChange={changeValue}
                            hint={minimums[name] ? `Minimum ${sar(minimums[name])}` : ''} />
                    ))}
                </div>
            )}
            {operation === 'compare' && (
                <fieldset>
                    <legend>{`Compare ${item.areaName} with other locations`}</legend>
                    {comparisons.map(entry => (
                        <label className="inline-field" key={entry.id}>
                            <input type="checkbox" checked={locations.includes(entry.id)} onChange={() => toggleLocation(entry.id)} /> {entry.areaName}
                        </label>
                    ))}
                    {comparisons.length === 0 && <p>No other locations are available for this business.</p>}
                </fieldset>
            )}
            {(operation !== 'compare' || comparisons.length > 0) && (
                <div><button className="button" disabled={sending}>{buttons[operation]}</button></div>
            )}
        </form>
    );
}

//evaluate the saved opportunities
export function Evaluate() {
    const { id } = useParams();
    const [saved, setSaved] = useState(null);
    const [chosen, setChosen] = useState(null);
    const [minimums, setMinimums] = useState({});
    const [error, setError] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        const fetchData = async () => {
            setError('');
            try {
                if (id) {
                    const options = await getJson('lists.php');
                    setMinimums(options.minimums);
                    setChosen(await getJson('business.php?action=evaluate&id=' + encodeURIComponent(id)));
                } else {
                    const data = await getJson('business.php?action=saved');
                    setSaved(data.saved);
                }
            } catch (problem) {
                setError(problem.message);
            }
        };
        fetchData();
    }, [id]);

    async function handleRemove(itemId) {
        try {
            const data = await sendJson('business.php?action=saved&id=' + encodeURIComponent(itemId), 'DELETE');
            setSaved(data.saved);
        } catch (problem) {
            setError(problem.message);
        }
    }

    if (!id) {
        return (
            <div className="evaluate-workspace">
                <div className="workspace-intro"><h1>Evaluate an opportunity</h1></div>
                <Message type="error" text={error} />
                {!saved && !error && <p role="status">Loading…</p>}
                {saved && saved.length === 0 && (
                    <p>Find an opportunity in Discover and press “Evaluate opportunity”. <Link className="button" to="/business/discover">Go to Discover</Link></p>
                )}
                {saved && saved.length > 0 && <p>Choose a saved opportunity to evaluate.</p>}
                <div className="opportunity-list">
                    {saved && saved.map(item => <SavedCard key={item.id} item={item} onRemove={handleRemove} />)}
                </div>
            </div>
        );
    }

    return (
        <div className="evaluate-workspace">
            <div className="workspace-intro"><h1>Evaluate an opportunity</h1></div>
            <Message type="error" text={error} />
            {!chosen && !error && <p role="status">Loading…</p>}
            {chosen && chosen.item.id === id && (
                <>
                    <BusinessCard item={chosen.item} />
                    <p><Link className="button action-link" to="/business/evaluate">Choose another saved opportunity</Link></p>
                    <p className="notice">Financial and business assumptions are illustrative and can be edited.</p>
                    <EvaluationForm key={id} item={chosen.item} comparisons={chosen.comparisons} minimums={minimums}
                        onSaved={recordId => navigate('/business/history/' + recordId, { state: { saved: true } })} />
                </>
            )}
            {error && <p><Link to="/business/evaluate">Choose another saved opportunity</Link></p>}
        </div>
    );
}

// the result of one evaluation
function Record({ record }) {
    return (
        <>
            <h2>{record.label}</h2>
            {record.type === 'compare' && <CompareMap locations={record.locations} />}
            {record.type === 'compare' && (
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Neighborhood</th><th>Demand estimate (example data)</th><th>Residents interested</th>
                                <th>Competitors (example data)</th><th>Rent estimate</th><th>Startup estimate</th><th>Site</th>
                            </tr>
                        </thead>
                        <tbody>
                            {record.locations.map(item => (
                                <tr key={item.id}>
                                    <td>{item.areaName}</td><td>{item.sample}</td><td>{item.requests}</td><td>{item.competitionText}</td>
                                    <td>{item.rentText}</td><td>{item.costText}</td><td>{item.siteText}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            {record.type === 'residents' && record.suggestions.length === 0 && <p>No resident suggestions match this business and neighborhood.</p>}
            {record.type === 'residents' && (
                <div className="match-list suggestion-list">
                    {record.suggestions.map(item => <SuggestionCard key={item.id} suggestion={item} />)}
                </div>
            )}
            {record.rows && (
                <div className="result">
                    <dl className="details-list">
                        {record.rows.map(([label, amount]) => (
                            <div key={label}><dt>{label}</dt><dd>{amount}</dd></div>
                        ))}
                    </dl>
                </div>
            )}
            <Link className="button" to={'/business/evaluate/' + record.opportunityId}>Return to evaluation</Link>
        </>
    );
}

function HistoryCard({ entry, onDelete }) {
    return (
        <article className="opportunity-card history-card">
            <div className="card-tags">
                {entry.area && <span className="tag tag-area">{entry.area}</span>}
                <span className="tag">{entry.type}</span>
            </div>
            <h2 className="opportunity-title">{entry.category}</h2>
            <time className="history-date">{entry.date}</time>
            <dl className="match-metrics">
                <div><dt>{entry.summary[0]}</dt><dd>{entry.summary[1]}</dd></div>
                <div><dt>{entry.competitionLabel}</dt><dd className={'level-' + (entry.competitionLevel ?? 'none')}>{entry.competitionText}</dd></div>
            </dl>
            {entry.hasInputs && entry.changes.length === 0 && <p className="history-note">Example figures used</p>}
            {entry.changes.map(change => (
                <p className="history-note history-changed" key={change.label}>
                    ✎ {change.label}: <s>{change.before}</s> → <strong>{change.value}</strong>
                </p>
            ))}
            <div className="card-actions history-actions">
                <Link className="button card-button" to={'/business/history/' + entry.id}>View full result →</Link>
                <button type="button" className="button outline history-delete" onClick={() => onDelete(entry.id)}>Delete</button>
            </div>
        </article>
    );
}

//evaluation history
export function History() {
    const { id } = useParams();
    const location = useLocation();
    const [history, setHistory] = useState(null);
    const [record, setRecord] = useState(null);
    const [error, setError] = useState('');
    const [deleted, setDeleted] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            setError('');
            try {
                if (id) {
                    const data = await getJson('business.php?action=history&id=' + id);
                    setRecord(data.record);
                } else {
                    const data = await getJson('business.php?action=history');
                    setHistory(data.history);
                }
            } catch (problem) {
                setError(problem.message);
            }
        };
        fetchData();
    }, [id]);

    async function handleDelete(entryId) {
        if (!window.confirm('Delete this evaluation? This cannot be undone.')) {
            return;
        }
        try {
            const data = await sendJson('business.php?action=history', 'DELETE', { id: entryId });
            setHistory(history.filter(entry => entry.id !== entryId));
            setError('');
            setDeleted(data.message);
        } catch (problem) {
            setError(problem.message);
        }
    }

    if (id) {
        return (
            <>
                <h1>{record && String(record.id) === id ? record.title : 'Evaluation history'}</h1>
                {location.state?.saved && <Message type="success" text="Evaluation completed and saved." />}
                <Message type="error" text={error} />
                {record && String(record.id) === id && <Record record={record} />}
            </>
        );
    }

    return (
        <>
            <h1>Evaluation history</h1>
            <Message type="error" text={error} />
            <Message type="success" text={deleted} />
            {history && history.length === 0 && <p>Your completed evaluations will appear here.</p>}
            {history && history.length > 0 && (
                <div className="opportunity-list">
                    {history.map(entry => <HistoryCard key={entry.id} entry={entry} onDelete={handleDelete} />)}
                </div>
            )}
        </>
    );
}

function ChatMessage({ from, text }) {
    return (
        <div className={from === 'user' ? 'message from-user' : 'message from-assistant'}>
            <strong>{from === 'user' ? 'You' : 'Refad Assistant'}</strong>
            <p dir="auto">{text}</p>
        </div>
    );
}

// chatbot preview with example messages
export function Chatbot() {
    const [messages, setMessages] = useState([
        { from: 'assistant', text: 'Hi! Ask me about neighborhoods, costs, or business ideas in Jeddah.' },
        { from: 'user', text: 'What should I check before opening a café?' },
        { from: 'assistant', text: 'Start with local demand, competing cafés, and the cost of opening in each neighborhood.' },
    ]);
    const [text, setText] = useState('');

    function handleSubmit(event) {
        event.preventDefault();
        if (text.trim() === '') {
            return;
        }
        setMessages([...messages, { from: 'user', text: text.trim() }]);
        setText('');
    }

    return (
        <section className="chat-workspace">
            <header className="chat-heading">
                <span className="chat-avatar" aria-hidden="true">✦</span>
                <div><h1>Refad Assistant</h1><p>Conversation preview</p></div>
            </header>
            <div className="chat-thread" aria-live="polite" aria-label="Conversation">
                {messages.map((message, index) => <ChatMessage key={index} from={message.from} text={message.text} />)}
            </div>
            <form className="chat-composer" onSubmit={handleSubmit}>
                <label>Message <input value={text} onChange={e => setText(e.target.value)} required maxLength="1000" placeholder="Type a message" dir="auto" /></label>
                <button className="button">Send ↑</button>
            </form>
            <p className="notice chat-notice">Messages stay in this preview. Assistant replies are examples.</p>
        </section>
    );
}

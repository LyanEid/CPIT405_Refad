import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { getJson, sendJson, sar } from '../utils.js';
import { Message } from '../components/Layout.jsx';
import { Field, Select, TextArea } from '../components/Fields.jsx';
import { MiniMap } from '../components/Maps.jsx';

function OpportunityCard({ item }) {
    return (
        <Link className="opportunity-card" to={'/opportunities/' + item.id}>
            <span className="card-tags">
                <span className="tag tag-area">{item.area}</span>
                <span className="tag">{item.category}</span>
                {item.mine && <span className="tag tag-mine">Your publication</span>}
            </span>
            <strong className="opportunity-title" dir="auto">{item.title}</strong>
            <span className="opportunity-amount">Partner contribution: <b>{item.contribution}</b></span>
            <span className="button card-button">View details →</span>
        </Link>
    );
}

//list of co-investment opportunities
export function Opportunities() {
    const [opportunities, setOpportunities] = useState(null);
    const [alert, setAlert] = useState(null);
    const [error, setError] = useState('');
    const location = useLocation();

    useEffect(() => {
        const fetchData = async () => {
            try {
                const data = await getJson('opportunities.php');
                setOpportunities(data.opportunities);
                setAlert(data.alert);
            } catch (problem) {
                setError(problem.message);
            }
        };
        fetchData();
    }, []);

    return (
        <>
            <h1>Co-Investment Opportunities</h1>
            <Message type="success" text={location.state?.message} />
            {alert && (
                <p className="success" role="status">
                    {alert.message} · <span dir="auto">{alert.title}</span> <Link to="/opportunities/requests">Partnership requests</Link>
                </p>
            )}
            <div className="actions">
                <Link className="button" to="/opportunities/new">Publish opportunity</Link>
                <Link className="button outline" to="/opportunities/requests">Partnership requests</Link>
            </div>
            {error && <p className="notice" role="alert">{error}</p>}
            {!opportunities && !error && <p role="status">Loading…</p>}
            {opportunities && opportunities.length === 0 && <p>No opportunities have been published yet.</p>}
            <div className="opportunity-list">
                {opportunities && opportunities.map(item => <OpportunityCard key={item.id} item={item} />)}
            </div>
        </>
    );
}

// send a partnership request
function ApplyForm({ opportunityId, minimum, onSent }) {
    const [form, setForm] = useState({ ProposedContributionSAR: '', ContactDetails: '', Introduction: '' });
    const [error, setError] = useState('');
    const [sending, setSending] = useState(false);

    function change(event) {
        setForm({ ...form, [event.target.name]: event.target.value });
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setSending(true);
        try {
            const data = await sendJson('opportunities.php?action=requests', 'POST', { opportunityId, ...form });
            setError('');
            onSent(data.message);
        } catch (problem) {
            setError(problem.message);
        }
        setSending(false);
    }

    return (
        <form className="nio-form" onSubmit={handleSubmit}>
            <h2>Apply for partnership</h2>
            <Message type="error" text={error} />
            <Field label="Proposed contribution (SAR)" name="ProposedContributionSAR" type="number" min={minimum} step="0.01"
                value={form.ProposedContributionSAR} onChange={change} hint={`Minimum ${sar(minimum)}`} />
            <Field label="Your contact details (shown to the publisher only if they accept)" name="ContactDetails"
                maxLength="100" value={form.ContactDetails} onChange={change} />
            <TextArea label="Introduction" name="Introduction" rows="4" value={form.Introduction} onChange={change} />
            <div><button className="button" disabled={sending}>Send partnership request</button></div>
        </form>
    );
}

//one opportunity page
export function Opportunity() {
    const { id } = useParams();
    const location = useLocation();
    const [item, setItem] = useState(null);
    const [minimum, setMinimum] = useState(0);
    const [error, setError] = useState('');
    const [message, setMessage] = useState(location.state?.message ?? '');
    const [reload, setReload] = useState(0);
    const [deleting, setDeleting] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchData = async () => {
            try {
                const options = await getJson('lists.php');
                const data = await getJson('opportunities.php?id=' + encodeURIComponent(id));
                setMinimum(options.minimums.ProposedContributionSAR);
                setItem(data.opportunity);
                setError('');
            } catch (problem) {
                setError(problem.message);
            }
        };
        fetchData();
    }, [id, reload]);

    function handleSent(text) {
        setMessage(text);
        setReload(reload + 1);
    }

    async function handleDelete() {
        if (!window.confirm('Delete this opportunity and its partnership requests? This cannot be undone.')) {
            return;
        }
        setDeleting(true);
        try {
            const data = await sendJson('opportunities.php?id=' + encodeURIComponent(id), 'DELETE');
            navigate('/opportunities', { state: { message: data.message } });
        } catch (problem) {
            setMessage('');
            setError(problem.message);
            setDeleting(false);
        }
    }

    if (error) {
        return (
            <>
                <p><Link to="/opportunities">← Back to Co-Investment</Link></p>
                <h1>Opportunity unavailable</h1>
                <Message type="error" text={error} />
            </>
        );
    }
    if (!item) {
        return <p role="status">Loading…</p>;
    }
    const canApply = !item.mine && (!item.status || item.status === 'Rejected');

    return (
        <>
            <p><Link to="/opportunities">← Back to Co-Investment</Link></p>
            <Message type="success" text={message} />
            <h1 dir="auto">{item.title}</h1>
            <div className="card-tags">
                <span className="tag tag-area">{item.area}</span>
                <span className="tag">{item.category}</span>
            </div>
            <p dir="auto" className="pre-line">{item.description}</p>
            <div className="opportunity-map">
                <MiniMap mapId={'opportunity-map-' + item.id} areaId={item.areaId} area={item.area} coordinates={item.coordinates} />
            </div>
            <div className="result">
                <h3>Partnership requirements</h3>
                <p dir="auto" className="pre-line">{item.requirements}</p>
                <dl className="details-list">
                    <div><dt>Estimated startup capital</dt><dd>{item.capital}</dd></div>
                    <div><dt>Available budget</dt><dd>{item.budget}</dd></div>
                    <div><dt>Desired partner contribution</dt><dd>{item.contribution}</dd></div>
                    <div><dt>Business stage</dt><dd>{item.stage}</dd></div>
                    {item.opening && <div><dt>Planned opening</dt><dd>{item.opening}</dd></div>}
                </dl>
            </div>
            {item.contact && (
                <div className="result">
                    <h3>Publisher contact</h3>
                    <dl className="details-list">
                        <div><dt>Contact name</dt><dd dir="auto">{item.contact.name}</dd></div>
                        <div><dt>Mobile number</dt><dd>{item.contact.phone}</dd></div>
                        <div><dt>Contact email</dt><dd>{item.contact.email}</dd></div>
                        {item.contact.method && <div><dt>Preferred contact method</dt><dd>{item.contact.method}</dd></div>}
                    </dl>
                </div>
            )}
            {item.status && <p role="status">Partnership request: {item.statusText}</p>}
            {item.mine && (
                <div className="actions">
                    <Link className="button outline" to="/opportunities/requests">Manage partnership requests</Link>
                    <Link className="button outline" to={'/opportunities/' + item.id + '/edit'}>Edit</Link>
                    <button type="button" className="button outline danger" onClick={handleDelete} disabled={deleting}>Delete</button>
                </div>
            )}
            {canApply && <ApplyForm opportunityId={item.id} minimum={minimum} onSent={handleSent} />}
        </>
    );
}

const emptyForm = {
    Title: '', NeighborhoodID: '', BusinessCategoryID: '', BusinessStage: '', PlannedOpeningDate: '',
    Description: '', EstimatedStartupCapitalSAR: '', AvailableBudgetSAR: '', DesiredPartnerContributionSAR: '',
    PartnershipRequirements: '', ContactName: '', ContactPhone: '', ContactEmail: '', ContactMethod: '',
};

// publish a new opportunity or edit one
export function Publish() {
    const { id } = useParams();
    const [options, setOptions] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [error, setError] = useState('');
    const [sending, setSending] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchData = async () => {
            try {
                const loaded = await getJson('lists.php');
                if (id) {
                    const data = await getJson('opportunities.php?id=' + encodeURIComponent(id));
                    if (!data.opportunity.form) {
                        throw new Error('You can only change your own opportunities.');
                    }
                    setForm({ ...emptyForm, ...data.opportunity.form });
                }
                setOptions(loaded);
            } catch (problem) {
                setError(problem.message);
            }
        };
        fetchData();
    }, [id]);

    function change(event) {
        setForm({ ...form, [event.target.name]: event.target.value });
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setSending(true);
        try {
            const data = id
                ? await sendJson('opportunities.php?id=' + encodeURIComponent(id), 'PUT', form)
                : await sendJson('opportunities.php', 'POST', form);
            navigate('/opportunities/' + data.id, { state: { message: data.message } });
        } catch (problem) {
            setError(problem.message);
            setSending(false);
        }
    }

    if (!options) {
        return error ? <Message type="error" text={error} /> : <p role="status">Loading…</p>;
    }
    const minimum = name => `Minimum ${sar(options.minimums[name])}`;

    return (
        <>
            <h1>{id ? 'Edit Co-Investment Opportunity' : 'Publish Co-Investment Opportunity'}</h1>
            <Message type="error" text={error} />
            <form className="nio-form" onSubmit={handleSubmit}>
                <Field label="Title" name="Title" maxLength="120" value={form.Title} onChange={change} />
                <div className="form-grid">
                    <Select label="Neighborhood" name="NeighborhoodID" options={options.neighborhoods} required value={form.NeighborhoodID} onChange={change}
                        searchLabel="Search neighborhoods" />
                    <Select label="Business category" name="BusinessCategoryID" options={options.categories} required value={form.BusinessCategoryID} onChange={change}
                        searchLabel="Search business categories" />
                    <Select label="Business stage" name="BusinessStage" options={options.stageNames} required value={form.BusinessStage} onChange={change} />
                    <Field label="Planned opening date" name="PlannedOpeningDate" type="date" value={form.PlannedOpeningDate} onChange={change} />
                </div>
                <TextArea label="Project description" name="Description" value={form.Description} onChange={change} />
                <div className="form-grid">
                    <Field label="Estimated startup capital (SAR)" name="EstimatedStartupCapitalSAR" type="number" min={options.minimums.EstimatedStartupCapitalSAR} step="0.01"
                        value={form.EstimatedStartupCapitalSAR} onChange={change} hint={minimum('EstimatedStartupCapitalSAR')} />
                    <Field label="Available budget (SAR)" name="AvailableBudgetSAR" type="number" min={options.minimums.AvailableBudgetSAR} step="0.01"
                        value={form.AvailableBudgetSAR} onChange={change} hint={minimum('AvailableBudgetSAR')} />
                    <Field label="Desired partner contribution (SAR)" name="DesiredPartnerContributionSAR" type="number" min={options.minimums.DesiredPartnerContributionSAR} step="0.01"
                        value={form.DesiredPartnerContributionSAR} onChange={change} hint={minimum('DesiredPartnerContributionSAR')} />
                </div>
                <TextArea label="Partnership requirements" name="PartnershipRequirements" value={form.PartnershipRequirements} onChange={change} />
                <p>Only accepted partners can see these contact details.</p>
                <div className="form-grid">
                    <Field label="Contact name" name="ContactName" maxLength="100" value={form.ContactName} onChange={change} />
                    <Field label="Mobile number" name="ContactPhone" type="tel" maxLength="24" value={form.ContactPhone} onChange={change} />
                    <Field label="Contact email" name="ContactEmail" type="email" maxLength="254" value={form.ContactEmail} onChange={change} />
                    <Select label="Preferred contact method" name="ContactMethod" options={options.methodNames} required value={form.ContactMethod} onChange={change} />
                </div>
                <div><button className="button" disabled={sending}>{id ? 'Save changes' : 'Publish opportunity'}</button></div>
            </form>
        </>
    );
}

function RequestCard({ item, onDecide }) {
    return (
        <article className="opportunity-card request-card">
            <div className="card-tags">
                <span className={'tag status-' + item.status.toLowerCase()}>{item.statusText}</span>
                <span className="tag">{item.received ? 'Received' : 'Sent'}</span>
            </div>
            <h3 className="opportunity-title" dir="auto"><Link to={'/opportunities/' + item.opportunityId}>{item.title}</Link></h3>
            <time className="history-date">{item.date}</time>
            <dl className="match-metrics">
                <div><dt>Proposed contribution</dt><dd>{item.amount}</dd></div>
                <div><dt>{item.received ? 'From' : 'Sent to'}</dt><dd dir="auto">{item.person}</dd></div>
            </dl>
            <p dir="auto" className="pre-line request-intro">{item.introduction}</p>
            {item.contact && <p className="request-contact">Partner contact: <strong dir="auto">{item.contact}</strong></p>}
            {onDecide && (
                <div className="card-actions request-actions">
                    <button type="button" className="button" onClick={() => onDecide(item.id, 'Accepted')}>Accept</button>
                    <button type="button" className="button outline" onClick={() => onDecide(item.id, 'Rejected')}>Reject</button>
                </div>
            )}
        </article>
    );
}

//requests you sent and requests you got
export function Requests() {
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [reload, setReload] = useState(0);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setData(await getJson('opportunities.php?action=requests'));
            } catch (problem) {
                setError(problem.message);
            }
        };
        fetchData();
    }, [reload]);

    async function decide(id, decision) {
        try {
            const answer = await sendJson('opportunities.php?action=requests', 'PUT', { id, decision });
            setMessage(answer.message);
            setError('');
        } catch (problem) {
            setError(problem.message);
            setMessage('');
        }
        setReload(reload + 1);
    }

    const groups = [['Received requests', true], ['Sent requests', false]];

    return (
        <>
            <p><Link to="/opportunities">← Back to Co-Investment</Link></p>
            <h1>Partnership Requests</h1>
            <Message type="error" text={error} />
            <Message type="success" text={message} />
            {!data && !error && <p role="status">Loading…</p>}
            {data && data.alerts.length > 0 && (
                <ul className="request-alerts">
                    {data.alerts.map((alert, index) => <li key={index}>{alert.message} · <strong dir="auto">{alert.title}</strong></li>)}
                </ul>
            )}
            {data && groups.map(([heading, received]) => {
                const items = data.requests.filter(item => item.received === received);
                return (
                    <section key={heading}>
                        <h2>{heading}</h2>
                        {items.length === 0 && <p>No requests yet.</p>}
                        <div className="opportunity-list">
                            {items.map(item => (
                                <RequestCard key={item.id} item={item}
                                    onDecide={received && item.status === 'Pending' ? decide : null} />
                            ))}
                        </div>
                    </section>
                );
            })}
        </>
    );
}

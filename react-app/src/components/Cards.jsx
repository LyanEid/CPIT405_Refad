import { useState } from 'react';
import { Link } from 'react-router';
import { MiniMap, MapDialog } from './Maps.jsx';
import PulseHeart from './PulseHeart.jsx';

//card for one business
export function BusinessCard({ item, children }) {
    return (
        <article className="match-card">
            <MiniMap mapId={'biz-' + item.id} areaId={item.area} area={item.areaName} coordinates={item.coordinates} />
            <div className="match-body">
                <div className="card-tags"><span className="tag tag-area">{item.areaName}</span></div>
                <h3>{item.categoryName}</h3>
                <p className="match-summary">{item.siteText}</p>
                <dl className="match-metrics">
                    <div><dt>Estimated startup</dt><dd>{item.costText}</dd></div>
                    <div><dt>Residents interested</dt><dd>{item.requests}</dd></div>
                    <div><dt>Demand estimate (example data)</dt><dd>{item.sample}</dd></div>
                    <div><dt>Competitors (example data)</dt><dd className={'competition-value level-' + (item.competitionLevel ?? 'none')}>{item.competitionText}</dd></div>
                </dl>
                {children && <div className="card-actions">{children}</div>}
            </div>
        </article>
    );
}

// card for one suggestion with support, edit and delete
export function SuggestionCard({ suggestion, onSupport, onDelete }) {
    const [sending, setSending] = useState(false);
    const [open, setOpen] = useState(false);
    const [heartKey, setHeartKey] = useState(0);

    async function handleSupport() {
        const saved = await onSupport(suggestion.id);
        if (saved === false) {
            setHeartKey(heartKey + 1);
        }
    }

    const heart = onSupport && !suggestion.mine;

    async function handleDelete() {
        if (window.confirm('Delete this suggestion? This cannot be undone.')) {
            setSending(true);
            await onDelete(suggestion.id);
            setSending(false);
        }
    }

    function openFromCard(event) {
        if (!event.target.closest('a, button')) {
            setOpen(true);
        }
    }

    const tags = (
        <div className="card-tags">
            <span className="tag tag-area">{suggestion.area}</span>
            <span className="tag">{suggestion.category}</span>
        </div>
    );

    return (
        <article className="match-card suggestion-card clickable-card" onClick={openFromCard}>
            <MiniMap mapId={'map-' + suggestion.id} areaId={suggestion.areaId} area={suggestion.area} coordinates={suggestion.coordinates} />
            <div className="match-body">
                {tags}
                <h3 dir="auto">{suggestion.title}</h3>
                <p className="match-summary card-text pre-line" dir="auto">{suggestion.description}</p>
                <dl className="match-metrics">
                    <div><dt>Community support</dt><dd className="support-count">
                        {heart ? (
                            <PulseHeart key={heartKey} count={suggestion.count} liked={!suggestion.canSupport} disabled={!suggestion.canSupport}
                                label="Support" size={34} pillColor="#fff3f0" textColor="#442d37" idleColor="#a08a90" likedColor="#e0405f"
                                onChange={(next) => next && handleSupport()} />
                        ) : suggestion.count}
                    </dd></div>
                </dl>
                <div className="card-actions">
                    <button type="button" className="button card-button" onClick={() => setOpen(true)}>View details →</button>
                    {suggestion.mine && (
                        <>
                            <Link className="button outline" to={'/suggestions/' + suggestion.id + '/edit'}>Edit</Link>
                            {onDelete && <button type="button" className="button outline danger" onClick={handleDelete} disabled={sending}>Delete</button>}
                        </>
                    )}
                </div>
            </div>
            {open && (
                <MapDialog title={suggestion.title} areaId={suggestion.areaId} area={suggestion.area}
                    coordinates={suggestion.coordinates} onClose={() => setOpen(false)}>
                    <div className="details-copy">
                        {tags}
                        <p className="pre-line" dir="auto">{suggestion.description}</p>
                        <p>Community support: <strong>{suggestion.count}</strong></p>
                    </div>
                </MapDialog>
            )}
        </article>
    );
}

import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router';
import L from 'leaflet';
import { useAuth } from '../auth.jsx';
import { getJson } from '../utils.js';
import { Message } from './Layout.jsx';

const JEDDAH = [21.547, 39.183];

let boundaries = null;

// load the neighborhood outlines one time only
async function loadBoundaries() {
    if (boundaries === null) {
        try {
            const response = await fetch(import.meta.env.BASE_URL + 'assets/data/jeddah-boundaries.json');
            boundaries = await response.json();
        } catch {
            boundaries = {};
        }
    }
    return boundaries;
}

function addTiles(map) {
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
    }).addTo(map);
}

function pin(coordinates, title) {
    return L.marker(coordinates, {
        title,
        alt: title,
        icon: L.divIcon({ className: 'map-pin', html: '<span></span>', iconSize: [28, 34], iconAnchor: [14, 33] }),
    });
}

//draw a neighborhood outline on the map
function outlineArea(map, shapes, areaId, name, coordinates) {
    const style = { color: '#8a2846', weight: 3, fillColor: '#c0587a', fillOpacity: 0.18 };
    let layer = null;
    if (shapes[areaId]) {
        layer = L.polygon(shapes[areaId], style).addTo(map);
        map.fitBounds(layer.getBounds(), { padding: [18, 18], animate: false });
    } else if (coordinates) {
        layer = L.circle(coordinates, { ...style, radius: 900 }).addTo(map);
        map.setView(coordinates, 14, { animate: false });
    }
    if (layer) {
        layer.bindTooltip(name, { permanent: true, direction: 'center', className: 'area-label' });
    }
    return layer;
}

// small map on a card
export function MiniMap({ mapId, areaId, area, coordinates }) {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const map = L.map(mapId, {
            zoomControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false,
            keyboard: false, touchZoom: false, boxZoom: false, attributionControl: true,
        }).setView(coordinates ?? JEDDAH, coordinates ? 14 : 11);
        addTiles(map);

        let stopped = false;
        const drawOutline = async () => {
            const shapes = await loadBoundaries();
            if (stopped) {
                return;
            }
            const layer = outlineArea(map, shapes, areaId, area, coordinates);
            if (!layer && coordinates) {
                pin(coordinates, area).addTo(map);
            }
        };
        drawOutline();

        return () => {
            stopped = true;
            map.remove();
        };
    }, [mapId, areaId]);

    function expand(event) {
        event.stopPropagation();
        setOpen(true);
    }

    return (
        <div className="match-location suggestion-location">
            <div className="match-map" id={mapId} aria-label={`Map of ${area}`} onClick={expand}></div>
            <span className="match-map-link">{area}</span>
            <button type="button" className="map-expand" onClick={expand}>⤢ Expand map</button>
            {open && <MapDialog title={area} areaId={areaId} area={area} coordinates={coordinates} onClose={() => setOpen(false)} />}
        </div>
    );
}

//pop up with a big map
export function MapDialog({ title, areaId, area, coordinates, children, onClose }) {
    useEffect(() => {
        const map = L.map('dialog-map').setView(coordinates ?? JEDDAH, coordinates ? 14 : 11);
        addTiles(map);
        let stopped = false;
        const drawOutline = async () => {
            const shapes = await loadBoundaries();
            if (!stopped) {
                outlineArea(map, shapes, areaId, area, coordinates);
            }
        };
        drawOutline();
        return () => {
            stopped = true;
            map.remove();
        };
    }, []);

    useEffect(() => {
        const closeOnEscape = event => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        document.addEventListener('keydown', closeOnEscape);
        return () => document.removeEventListener('keydown', closeOnEscape);
    }, []);

    function stop(event) {
        event.stopPropagation();
    }

    return createPortal(
        <div className="map-dialog-backdrop" onClick={event => { stop(event); onClose(); }}>
            <div className="map-dialog" role="dialog" aria-modal="true" aria-label={title} onClick={stop}>
                <div className="map-dialog-head">
                    <h2 dir="auto">{title}</h2>
                    <button type="button" className="button outline" onClick={onClose} autoFocus>Close ✕</button>
                </div>
                {children && <div className="map-dialog-details">{children}</div>}
                <div className="map-dialog-map" id="dialog-map"></div>
            </div>
        </div>,
        document.body
    );
}

const levelColors = { low: '#2f7a4b', medium: '#c98a2b', high: '#9b2335' };

// map that compares locations, colored by competition
export function CompareMap({ locations }) {
    const mapId = 'compare-map-' + useId().replace(/:/g, '');

    useEffect(() => {
        const map = L.map(mapId, { scrollWheelZoom: false }).setView(JEDDAH, 11);
        addTiles(map);

        let stopped = false;
        const draw = async () => {
            const shapes = await loadBoundaries();
            if (stopped) {
                return;
            }
            const all = L.featureGroup().addTo(map);
            locations.forEach((item, index) => {
                const color = levelColors[item.competitionLevel] ?? '#5a6470';
                const style = { color, weight: index === 0 ? 5 : 3, fillColor: color, fillOpacity: 0.22 };
                let layer = null;
                if (shapes[item.area]) {
                    layer = L.polygon(shapes[item.area], style);
                } else if (item.coordinates) {
                    layer = L.circle(item.coordinates, { ...style, radius: 900 });
                }
                if (!layer) {
                    return;
                }
                layer.bindTooltip(item.areaName, { permanent: true, direction: 'center', className: 'area-label' });
                const popup = document.createElement('div');
                [
                    [item.areaName, true],
                    ['Competitors (example data): ' + item.competitionText],
                    ['Residents interested: ' + item.requests],
                    ['Startup estimate: ' + item.costText],
                ].forEach(([text, bold]) => {
                    const line = document.createElement(bold ? 'strong' : 'div');
                    line.textContent = text;
                    popup.appendChild(line);
                });
                layer.bindPopup(popup);
                all.addLayer(layer);
            });
            if (all.getLayers().length > 0) {
                map.fitBounds(all.getBounds(), { padding: [30, 30], animate: false });
            }
        };
        draw();

        return () => {
            stopped = true;
            map.remove();
        };
    }, [mapId, locations]);

    return (
        <div className="compare-map-wrap">
            <div className="compare-map" id={mapId} aria-label="Map of the compared neighborhoods"></div>
            <ul className="compare-legend">
                <li><span style={{ background: levelColors.low }}></span>Low competition</li>
                <li><span style={{ background: levelColors.medium }}></span>Medium competition</li>
                <li><span style={{ background: levelColors.high }}></span>High competition</li>
                <li><span className="legend-thick"></span>Thick outline: the location you evaluated</li>
            </ul>
        </div>
    );
}

const FIRST_SHOWN = 10;

//home page map with search and neighborhood buttons
export function MapExplorer() {
    const [areas, setAreas] = useState(null);
    const [error, setError] = useState('');
    const [selected, setSelected] = useState(-1);
    const [map, setMap] = useState(null);
    const [expanded, setExpanded] = useState(false);
    const [search, setSearch] = useState('');
    const [showAll, setShowAll] = useState(false);
    const [searchParams] = useSearchParams();
    const { user } = useAuth();
    const investor = user?.Role === 'Investor';

    useEffect(() => {
        const fetchData = async () => {
            try {
                const data = await getJson('lists.php?action=map');
                setAreas(data.areas);
                const requested = data.areas.findIndex(area => String(area.id) === searchParams.get('area'));
                setSelected(requested >= 0 ? requested : data.areas.length > 0 ? 0 : -1);
            } catch (problem) {
                setError(problem.message);
            }
        };
        fetchData();
    }, []);

    useEffect(() => {
        if (areas === null) {
            return;
        }
        const newMap = L.map('map', { scrollWheelZoom: false }).setView(JEDDAH, 11);
        addTiles(newMap);
        areas.forEach((area, index) => {
            const marker = pin(area.coordinates, area.area).addTo(newMap);
            marker.bindTooltip(area.area + ' · ' + (area.options[0]?.category ?? 'View neighborhood'), { direction: 'top', offset: [0, -34] });
            marker.on('click', () => setSelected(index));
        });
        setMap(newMap);
        return () => newMap.remove();
    }, [areas]);

    useEffect(() => {
        if (!map || selected < 0) {
            return;
        }
        let layer = null;
        let stopped = false;
        const draw = async () => {
            const area = areas[selected];
            const shapes = await loadBoundaries();
            if (!stopped) {
                layer = outlineArea(map, shapes, area.id, area.area, area.coordinates);
            }
        };
        draw();
        return () => {
            stopped = true;
            if (layer) {
                layer.remove();
            }
        };
    }, [map, selected]);

    useEffect(() => {
        document.body.classList.toggle('map-open', expanded);
        if (map) {
            map.invalidateSize();
        }
        const closeOnEscape = event => {
            if (event.key === 'Escape') {
                setExpanded(false);
            }
        };
        document.addEventListener('keydown', closeOnEscape);
        return () => {
            document.removeEventListener('keydown', closeOnEscape);
            document.body.classList.remove('map-open');
        };
    }, [expanded, map]);

    const area = areas?.[selected];

    const query = search.trim().toLocaleLowerCase();
    const found = (areas ?? [])
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => item.searchText.toLocaleLowerCase().includes(query));
    const shown = showAll || query !== '' ? found : found.slice(0, FIRST_SHOWN);

    function typeSearch(event) {
        const text = event.target.value;
        setSearch(text);
        const left = (areas ?? []).filter(item => item.searchText.toLocaleLowerCase().includes(text.trim().toLocaleLowerCase()));
        if (text.trim() !== '' && left.length === 1) {
            setSelected(areas.indexOf(left[0]));
        }
    }

    return (
        <>
            <Message type="error" text={error} />
            <div className={expanded ? 'map-explorer map-expanded' : 'map-explorer'}>
                <div className="map-frame">
                    <div id="map" aria-label="Map of Jeddah neighborhoods"></div>
                    <button type="button" className="button map-expand-main" aria-pressed={expanded} onClick={() => setExpanded(!expanded)}>
                        {expanded ? '✕ Close full screen' : '⤢ Expand map'}
                    </button>
                </div>
                <div className="neighborhood-panel">
                    {areas !== null && areas.length === 0 && <p>No resident suggestions yet.</p>}
                    {areas !== null && areas.length > 0 && (
                        <label className="neighborhood-search">Search neighborhoods
                            <input type="search" autoComplete="off" value={search} onChange={typeSearch}
                                placeholder="Search by English or Arabic name" />
                        </label>
                    )}
                    {query !== '' && found.length === 0 && <p>No neighborhood matches your search.</p>}
                    <nav aria-label="Jeddah neighborhoods" className="neighborhood-list">
                        {shown.map(({ item, index }) => (
                            <button key={item.id} className="area-button" type="button" aria-pressed={index === selected}
                                onClick={() => setSelected(index)}>{item.area}</button>
                        ))}
                        {query === '' && found.length > FIRST_SHOWN && (
                            <button type="button" className="area-button show-more" onClick={() => setShowAll(!showAll)}>
                                {showAll ? 'Show fewer' : `Show all (${found.length})`}
                            </button>
                        )}
                    </nav>
                    <div id="area-card" aria-live="polite">
                        {area && (
                            <>
                                <h3>{area.area}</h3>
                                {area.options.length === 0 && <p>No business requests yet.</p>}
                                {area.options.map(option => (
                                    <article key={option.category}>
                                        <strong>{option.category}</strong>
                                        <p>{option.residents}</p>
                                        {option.costText && <p>{option.costText}</p>}
                                    </article>
                                ))}
                                <Link className="button card-button" to={'/suggestions?area=' + area.id}>See resident suggestions →</Link>
                            </>
                        )}
                    </div>
                </div>
            </div>
            <p className="notice">{investor
                ? 'Map outlines are approximate. Startup costs are example estimates. Resident counts come from suggestions and support on Refad.'
                : 'Map outlines are approximate. Resident counts come from suggestions and support on Refad.'}</p>
        </>
    );
}

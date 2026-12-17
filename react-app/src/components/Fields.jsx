import { useEffect, useId, useRef, useState } from 'react';

//input with a label
export function Field({ label, name, type = 'text', min, step, maxLength, value, onChange, hint, required = true, placeholder, autoComplete }) {
    return (
        <label>{label}
            <input required={required} name={name} type={type} min={min} step={step} maxLength={maxLength} value={value}
                onChange={onChange} dir="auto" placeholder={placeholder} autoComplete={autoComplete} />
            {hint && <small className="field-hint">{hint}</small>}
        </label>
    );
}

export function TextArea({ label, name, value, onChange, maxLength = 2000, rows = 3 }) {
    return (
        <label>{label}
            <textarea name={name} rows={rows} maxLength={maxLength} required value={value} onChange={onChange} dir="auto" />
        </label>
    );
}

// dropdown with a search box
export function SearchSelect({ label, name, options, empty, required, value, onChange }) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);
    const boxRef = useRef(null);
    const listRef = useRef(null);
    const listId = useId();

    const words = query.trim().toLocaleLowerCase();
    const found = Object.entries(options)
        .sort((a, b) => a[1].localeCompare(b[1]))
        .filter(([, text]) => text.toLocaleLowerCase().includes(words));
    const rows = !required && empty !== undefined && words === '' ? [['', empty], ...found] : found;

    function close() {
        setOpen(false);
        setQuery('');
    }

    function choose(id) {
        onChange({ target: { name, value: id } });
        close();
    }

    useEffect(() => {
        const closeOutside = event => {
            if (boxRef.current && !boxRef.current.contains(event.target)) {
                close();
            }
        };
        document.addEventListener('mousedown', closeOutside);
        return () => document.removeEventListener('mousedown', closeOutside);
    }, []);

    useEffect(() => {
        if (open) {
            listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
        }
    }, [active, open]);

    function handleKeyDown(event) {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setOpen(true);
            setActive(Math.min(active + 1, rows.length - 1));
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActive(Math.max(active - 1, 0));
        } else if (event.key === 'Enter' && open && rows[active]) {
            event.preventDefault();
            choose(rows[active][0]);
        } else if (event.key === 'Escape' || event.key === 'Tab') {
            close();
        }
    }

    const chosenText = value !== '' && options[value] !== undefined ? options[value] : '';
    const placeholder = open ? 'Type to search' : empty ?? 'Choose';

    return (
        <div className="search-select" ref={boxRef}>
            <label>{label}
                <span className="search-select-field">
                    <input type="text" role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list"
                        autoComplete="off" dir="auto" required={required} placeholder={placeholder}
                        value={open ? query : chosenText}
                        onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
                        onChange={event => { setQuery(event.target.value); setOpen(true); setActive(0); }}
                        onKeyDown={handleKeyDown} />
                    <span className="search-select-arrow" aria-hidden="true">▾</span>
                </span>
            </label>
            {open && (
                <ul className="search-select-list" id={listId} role="listbox" ref={listRef}>
                    {rows.map(([id, text], index) => (
                        <li key={id === '' ? 'none' : id} role="option" aria-selected={String(id) === String(value)}
                            className={index === active ? 'active' : undefined}
                            onMouseEnter={() => setActive(index)} onClick={() => choose(id)}>{text}</li>
                    ))}
                    {rows.length === 0 && <li className="search-select-empty" role="presentation">No matches</li>}
                </ul>
            )}
        </div>
    );
}

//normal dropdown, or SearchSelect when searchLabel is given
export function Select({ label, name, options, empty, required, value, onChange, searchLabel, keepOrder }) {
    if (searchLabel) {
        return <SearchSelect label={label} name={name} options={options} empty={empty} required={required}
            value={value} onChange={onChange} />;
    }
    const sorted = keepOrder ? Object.entries(options) : Object.entries(options).sort((a, b) => a[1].localeCompare(b[1]));
    return (
        <label>{label}
            <select name={name} required={required} value={value} onChange={onChange}>
                <option value="">{empty ?? 'Choose'}</option>
                {sorted.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
            </select>
        </label>
    );
}

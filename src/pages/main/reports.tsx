import { useEffect, useState } from 'react';
import { standalone_routes } from '@/components/shared';

// Reports are Deriv's own pages for the account that is logged in on Deriv.
const LINKS: [string, string][] = [
    ['Open positions', standalone_routes.positions],
    ['Trade table', standalone_routes.profit],
    ['Statement', standalone_routes.statement],
];
const item = { display: 'block', padding: '1.6rem', marginBottom: '1rem', borderRadius: '1.4rem', border: '1px solid var(--border-normal)', background: 'var(--general-section-1)', color: 'var(--text-general)', fontWeight: 700, textDecoration: 'none', width: '100%', boxSizing: 'border-box' as const, textAlign: 'left' as const, cursor: 'pointer' };

const Reports = () => {
    const [open, setOpen] = useState(false);
    useEffect(() => {
        const show = () => setOpen(true);
        window.addEventListener('pp:reports', show);
        return () => window.removeEventListener('pp:reports', show);
    }, []);
    if (!open) return null;

    return (
        <div role='dialog' aria-modal='true' aria-label='Reports' style={{ position: 'fixed', inset: 0, zIndex: 100000, background: '#000b', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.6rem' }}>
            <div style={{ width: '100%', maxWidth: '44rem', background: 'var(--general-main-1)', color: 'var(--text-general)', borderRadius: '2rem', padding: '2rem' }}>
                <h2 style={{ marginTop: 0 }}>Reports</h2>
                {LINKS.map(([name, url]) => (
                    <a key={name} href={url} target='_blank' rel='noopener noreferrer' style={item}>
                        {name} ↗
                    </a>
                ))}
                <p>Opens on Deriv. Check that Deriv is showing the same account.</p>
                <button type='button' style={{ ...item, marginBottom: 0 }} onClick={() => setOpen(false)}>Close</button>
            </div>
        </div>
    );
};

export default Reports;

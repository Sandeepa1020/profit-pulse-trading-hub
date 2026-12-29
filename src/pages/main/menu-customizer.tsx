import { useEffect, useState } from 'react';
import { useStore } from '@/hooks/useStore';

type TItem = { id: string; on: boolean };
const NAMES: Record<string, string> = {
    'id-dbot-dashboard': 'Dashboard',
    'id-bot-builder': 'Bot Builder',
    'id-charts': 'Charts',
    'id-tutorials': 'Tutorials',
    'id-free-bots': 'Free Bots',
    'id-pro-tools': 'Pro Tools',
    'id-analysis': 'Analysis',
    'id-bulk-trader': 'Bulk Trader',
    'id-trading-plan': 'Trading Plan',
    'id-manual-trade': 'Manual Trade',
};
const defaults = (): TItem[] => Object.keys(NAMES).map(id => ({ id, on: true }));
const read = (key: string): TItem[] => {
    try {
        const saved: TItem[] = JSON.parse(localStorage.getItem(key) || '[]').filter((i: TItem) => NAMES[i.id]);
        return [...saved, ...defaults().filter(d => !saved.some(s => s.id === d.id))];
    } catch {
        return defaults();
    }
};
const button = { padding: '0.8rem 1.2rem', borderRadius: '1rem', border: '1px solid var(--border-normal)', background: 'var(--general-section-1)', color: 'var(--text-general)', fontWeight: 700, cursor: 'pointer' };

const MenuCustomizer = () => {
    const { client } = useStore();
    const key = `pp_menu_${client.loginid || 'guest'}`;
    const [, setVersion] = useState(0);
    const [draft, setDraft] = useState<TItem[] | null>(null);
    const items = read(key);

    useEffect(() => {
        const show = () => setDraft(read(key));
        window.addEventListener('pp:menu', show);
        return () => window.removeEventListener('pp:menu', show);
    }, [key]);

    const move = (index: number, step: number) => {
        const next = [...(draft as TItem[])];
        [next[index], next[index + step]] = [next[index + step], next[index]];
        setDraft(next);
    };
    const save = () => {
        try {
            localStorage.setItem(key, JSON.stringify(draft));
        } catch {
            window.alert('Could not save the menu on this device.');
        }
        setDraft(null);
        setVersion(v => v + 1);
        window.dispatchEvent(new Event('pp:menu-changed'));
    };

    return (
        <>
            <style>{items.map((item, i) => `li#${item.id}{order:${i}${item.on ? '' : ';display:none !important'}}`).join('')}</style>
            {window.innerWidth >= 1280 && <button type='button' style={{ ...button, position: 'fixed', left: '1rem', bottom: '13rem', zIndex: 5 }} onClick={() => setDraft(items)}>
                ☰ Menu
            </button>}
            {draft && (
                <div role='dialog' aria-modal='true' aria-label='Customize your menu' style={{ position: 'fixed', inset: 0, background: '#000b', zIndex: 100000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                    <div style={{ background: 'var(--general-main-1)', color: 'var(--text-general)', borderRadius: '2rem', padding: '2rem', width: '100%', maxWidth: '50rem', maxHeight: '90vh', overflowY: 'auto' }}>
                        <h2>Customize your menu</h2>
                        <p>Saved for this account on this device</p>
                        {draft.map((item, i) => (
                            <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', padding: '0.6rem 0', borderBottom: '1px solid var(--border-normal)' }}>
                                <strong style={{ flex: 1 }}>{NAMES[item.id]}</strong>
                                {item.id === 'id-dbot-dashboard' ? (
                                    <span>always shown</span>
                                ) : (
                                    <input type='checkbox' aria-label={`Show ${NAMES[item.id]}`} checked={item.on} onChange={() => setDraft(draft.map(d => (d.id === item.id ? { ...d, on: !d.on } : d)))} style={{ width: '2.2rem', height: '2.2rem', accentColor: '#0f9d6e' }} />
                                )}
                                <button type='button' aria-label='Move up' style={button} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                                <button type='button' aria-label='Move down' style={button} disabled={i === draft.length - 1} onClick={() => move(i, 1)}>↓</button>
                            </div>
                        ))}
                        <div style={{ display: 'flex', gap: '0.8rem', marginTop: '1.6rem' }}>
                            <button type='button' style={{ ...button, marginRight: 'auto' }} onClick={() => setDraft(defaults())}>Reset to default</button>
                            <button type='button' style={button} onClick={() => setDraft(null)}>Cancel</button>
                            <button type='button' style={{ ...button, border: 0, color: '#fff', background: 'linear-gradient(135deg,#ff1f55,#ff7a1a)' }} onClick={save}>Save</button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default MenuCustomizer;

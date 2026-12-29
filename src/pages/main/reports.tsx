import { useEffect, useState } from 'react';
import { api_base } from '@/external/bot-skeleton';
import { useStore } from '@/hooks/useStore';

const VIEWS = {
    'Trade table': { request: { profit_table: 1, limit: 50, sort: 'DESC', description: 1 }, pick: (d: any) => d.profit_table?.transactions },
    Statement: { request: { statement: 1, limit: 50, description: 1 }, pick: (d: any) => d.statement?.transactions },
    'Open positions': { request: { portfolio: 1 }, pick: (d: any) => d.portfolio?.contracts },
};
type TView = keyof typeof VIEWS;
const when = (epoch: number) => (epoch ? new Date(epoch * 1000).toLocaleString() : '');
const card = { background: 'var(--general-section-1)', border: '1px solid var(--border-normal)', borderRadius: '1.4rem', padding: '1.2rem', marginBottom: '0.8rem' };
const button = { ...card, marginBottom: 0, flex: 1, color: 'var(--text-general)', fontWeight: 700, cursor: 'pointer' };

const Reports = () => {
    const { client } = useStore();
    const [open, setOpen] = useState(false);
    const [view, setView] = useState<TView>('Trade table');
    const [rows, setRows] = useState<any[]>([]);
    const [status, setStatus] = useState('');
    const [reload, setReload] = useState(0);

    useEffect(() => {
        const show = () => {
            setOpen(true);
            setReload(n => n + 1);
        };
        window.addEventListener('pp:reports', show);
        return () => window.removeEventListener('pp:reports', show);
    }, []);

    useEffect(() => {
        if (!open) return undefined;
        let current = true;
        setRows([]);
        if (!client.is_logged_in || !api_base.api) {
            setStatus('Log in with Deriv to see your reports.');
            return undefined;
        }
        setStatus('Loading…');
        Promise.resolve(api_base.api.send(VIEWS[view].request))
            .then((data: any) => {
                if (!current) return;
                const list = VIEWS[view].pick(data) || [];
                setRows(list);
                setStatus(list.length ? '' : 'Nothing to show yet.');
            })
            .catch((e: any) => current && setStatus(e?.error?.message || 'Could not load the report.'));
        return () => {
            current = false;
        };
    }, [open, view, reload, client.loginid, client.is_logged_in]);

    if (!open) return null;
    const profit = (r: any) => Number(r.sell_price) - Number(r.buy_price);
    const total = view === 'Trade table' ? rows.reduce((sum, r) => sum + profit(r), 0) : 0;

    return (
        <div role='dialog' aria-modal='true' aria-label='Reports' style={{ position: 'fixed', inset: 0, zIndex: 100000, overflowY: 'auto', background: 'var(--general-main-1)', color: 'var(--text-general)', padding: '1.6rem' }}>
            <div style={{ maxWidth: '72rem', margin: '0 auto' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1.2rem' }}>
                    <h2 style={{ flex: 1, margin: 0 }}>Reports</h2>
                    <button type='button' style={{ ...button, flex: 'none' }} onClick={() => setReload(n => n + 1)}>Refresh</button>
                    <button type='button' style={{ ...button, flex: 'none' }} onClick={() => setOpen(false)}>Close</button>
                </div>
                <div style={{ display: 'flex', gap: '0.8rem', marginBottom: '1.2rem' }}>
                    {(Object.keys(VIEWS) as TView[]).map(name => (
                        <button key={name} type='button' style={{ ...button, ...(name === view ? { background: 'linear-gradient(135deg,#ff1f55,#ff7a1a)', color: '#fff' } : {}) }} onClick={() => setView(name)}>
                            {name}
                        </button>
                    ))}
                </div>
                {view === 'Trade table' && rows.length > 0 && (
                    <div style={card}>
                        Last {rows.length} trades: <strong style={{ color: total >= 0 ? '#0fbf80' : '#ff4d5e' }}>{total.toFixed(2)} {client.currency}</strong>
                    </div>
                )}
                <p role='status'>{status}</p>
                {rows.map((r, i) => (
                    <div key={r.transaction_id || r.contract_id || i} style={card}>
                        <strong>{r.shortcode || r.contract_type || r.action_type}</strong>
                        <div>{r.longcode}</div>
                        <div>{when(r.sell_time || r.transaction_time || r.purchase_time)}</div>
                        {view === 'Trade table' && (
                            <div>Buy {r.buy_price} | Sell {r.sell_price} | <strong style={{ color: profit(r) >= 0 ? '#0fbf80' : '#ff4d5e' }}>{profit(r).toFixed(2)}</strong></div>
                        )}
                        {view === 'Statement' && <div>{r.action_type}: {r.amount} | Balance {r.balance_after}</div>}
                        {view === 'Open positions' && <div>Buy {r.buy_price} | Possible payout {r.payout}</div>}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Reports;

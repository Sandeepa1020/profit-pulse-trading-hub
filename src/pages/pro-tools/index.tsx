import { useEffect, useState } from 'react';
import { api_base } from '@/external/bot-skeleton';
import { useStore } from '@/hooks/useStore';

export const MARKETS: Record<string, string> = {
    'R_10': 'Volatility 10 Index',
    'R_25': 'Volatility 25 Index',
    'R_50': 'Volatility 50 Index',
    'R_75': 'Volatility 75 Index',
    'R_100': 'Volatility 100 Index',
    '1HZ10V': 'Volatility 10 (1s) Index',
    '1HZ25V': 'Volatility 25 (1s) Index',
    '1HZ50V': 'Volatility 50 (1s) Index',
    '1HZ75V': 'Volatility 75 (1s) Index',
    '1HZ100V': 'Volatility 100 (1s) Index',
    'JD10': 'Jump 10 Index',
    'JD25': 'Jump 25 Index',
    'JD50': 'Jump 50 Index',
    'JD75': 'Jump 75 Index',
    'JD100': 'Jump 100 Index',
};
const CSS = `
.pro{max-width:72rem;margin:0 auto;padding:1.6rem;height:calc(100vh - 16rem);overflow-y:auto;color:var(--text-general)}
.pro button,.pro select,.pro input{padding:1rem;border-radius:.8rem;border:1px solid #ffb020;background:transparent;color:inherit;min-width:0}
.pro option{color:#000}.pro .on{background:#ffb020;color:#121130;font-weight:700}
.pro .row{display:flex;gap:.8rem;flex-wrap:wrap;margin:1.2rem 0;align-items:center}
.pro .bars{display:grid;grid-template-columns:repeat(10,1fr);gap:.4rem;align-items:end;height:16rem;text-align:center}
.pro .bars i{display:block;background:#ffb020;border-radius:.4rem .4rem 0 0}
.pro table{width:100%;text-align:right;border-collapse:collapse}.pro td,.pro th{padding:.6rem;border-bottom:1px solid #8884}
.pro h2{margin:0 0 1.2rem;padding:1.6rem;border-radius:1.6rem;color:#fff;background:linear-gradient(135deg,#ff1f55,#ff7a1a)}
.pro .row,.pro table,.pro .bars{background:var(--general-section-1);border:1px solid var(--border-normal);border-radius:1.6rem;padding:1.2rem;box-sizing:border-box}
.pro .row>*{flex:1 1 12rem}
.pro button,.pro select,.pro input{border-color:var(--border-normal);border-radius:1.2rem;min-height:4.4rem}
.pro button{font-weight:700;cursor:pointer}.pro button:disabled{opacity:.5}
.pro .on{background:linear-gradient(135deg,#ff1f55,#ff7a1a);color:#fff;border-color:transparent}
.pro .bars i{background:linear-gradient(135deg,#ff1f55,#ff7a1a)}
.pro tr:nth-child(even){background:#8881}
`;

const Plan = () => {
    const [balance, setBalance] = useState(100);
    const [rate, setRate] = useState(2);
    const [days, setDays] = useState(10);
    const rows = [];
    let current = balance;
    for (let day = 1; day <= Math.min(days, 3650); day++) {
        const target = (current * rate) / 100;
        current += target;
        rows.push(
            <tr key={day}>
                <td>{day}</td>
                <td>{target.toFixed(2)}</td>
                <td>{current.toFixed(2)}</td>
            </tr>
        );
    }
    const field = (label: string, value: number, set: (v: number) => void) => (
        <label>
            {label} <input type='number' value={value} onChange={e => set(Number(e.target.value))} />
        </label>
    );

    return (
        <>
            <div className='row'>
                {field('Start balance (USD)', balance, setBalance)}
                {field('Daily target %', rate, setRate)}
                {field('Days (up to 3650)', days, setDays)}
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Day</th>
                        <th>Target</th>
                        <th>Balance</th>
                    </tr>
                </thead>
                <tbody>{rows}</tbody>
            </table>
            <p>These are targets, not expected earnings. A losing day can erase many winning days.</p>
        </>
    );
};

const Bulk = () => {
    const { client } = useStore();
    const [symbol, setSymbol] = useState('R_100');
    const [type, setType] = useState('DIGITOVER');
    const [digit, setDigit] = useState(1);
    const [stake, setStake] = useState(0.35);
    const [count, setCount] = useState(2);
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState('');
    const needsDigit = /OVER|UNDER|MATCH|DIFF/.test(type);
    const size = Math.max(1, Math.min(10, Math.floor(count) || 1));
    const total = (stake * size).toFixed(2);

    const buy = async () => {
        const api = api_base.api;
        if (!client.is_logged_in || !api) return setResult('Log in with Deriv first.');
        if (!(stake > 0)) return setResult('Enter a stake.');
        if (!window.confirm(`Buy ${size} contracts, total ${total} ${client.currency}, on ${client.loginid}?`)) return;
        setBusy(true);
        setResult('Sending…');
        const request = {
            proposal: 1,
            amount: stake,
            basis: 'stake',
            contract_type: type,
            currency: client.currency,
            duration: 1,
            duration_unit: 't',
            underlying_symbol: symbol,
            ...(needsDigit ? { barrier: String(digit) } : {}),
        };
        const orders = await Promise.allSettled(
            Array.from({ length: size }, async () => {
                const { proposal } = (await api.send({ ...request })) as any;
                await api.send({ buy: proposal.id, price: Number(proposal.ask_price) });
            })
        );
        const failed = orders.filter(o => o.status === 'rejected') as PromiseRejectedResult[];
        const reason = failed[0]?.reason?.error?.message || '';
        setResult(`Confirmed ${size - failed.length} of ${size}. ${reason} Check Reports before sending again.`);
        setBusy(false);
    };

    return (
        <>
            <div className='row'>
                <select value={symbol} onChange={e => setSymbol(e.target.value)}>
                    {Object.entries(MARKETS).map(([code, name]) => (
                        <option key={code} value={code}>
                            {name}
                        </option>
                    ))}
                </select>
                <select value={type} onChange={e => setType(e.target.value)}>
                    {['DIGITOVER', 'DIGITUNDER', 'DIGITEVEN', 'DIGITODD', 'DIGITMATCH', 'DIGITDIFF'].map(x => (
                        <option key={x}>{x}</option>
                    ))}
                </select>
            </div>
            <div className='row'>
                {needsDigit && (
                    <label>
                        Digit{' '}
                        <input type='number' min='0' max='9' value={digit} onChange={e => setDigit(Number(e.target.value))} />
                    </label>
                )}
                <label>
                    Stake <input type='number' step='0.01' value={stake} onChange={e => setStake(Number(e.target.value))} />
                </label>
                <label>
                    Contracts (1-10){' '}
                    <input type='number' min='1' max='10' value={count} onChange={e => setCount(Number(e.target.value))} />
                </label>
            </div>
            <button className='on' disabled={busy} onClick={buy}>
                Buy {size} now (total {total})
            </button>
            <p role='status'>{result}</p>
            <p>All contracts can lose together. Test on a demo account first.</p>
        </>
    );
};

const Scanner = () => {
    const [mode, setMode] = useState('Even');
    const [rows, setRows] = useState<Record<string, { pip: number; prices: number[] }>>({});

    useEffect(() => {
        const ws = new WebSocket('wss://api.derivws.com/trading/v1/options/ws/public');
        ws.onopen = () =>
            Object.keys(MARKETS).forEach(s =>
                ws.send(JSON.stringify({ ticks_history: s, count: 100, end: 'latest', style: 'ticks', subscribe: 1 }))
            );
        ws.onmessage = event => {
            const m = JSON.parse(event.data);
            if (m.history) {
                const prices = m.history.prices.map(Number);
                setRows(all => ({ ...all, [m.echo_req.ticks_history]: { pip: m.pip_size, prices } }));
            }
            if (m.tick) {
                const { symbol, quote, pip_size } = m.tick;
                setRows(all => ({
                    ...all,
                    [symbol]: { pip: pip_size, prices: [...(all[symbol]?.prices || []), Number(quote)].slice(-100) },
                }));
            }
        };
        return () => ws.close();
    }, []);

    const percent = ({ pip, prices }: { pip: number; prices: number[] }) => {
        if (mode === 'Rise') {
            const ups = prices.slice(1).filter((p, i) => p > prices[i]).length;
            return (ups / Math.max(prices.length - 1, 1)) * 100;
        }
        const digits = prices.map(p => Number(p.toFixed(pip).slice(-1)));
        const hit = digits.filter(d => (mode === 'Even' ? d % 2 === 0 : d > 4)).length;
        return (hit / Math.max(digits.length, 1)) * 100;
    };
    const ranked = Object.entries(rows)
        .map(([code, data]) => ({ code, value: percent(data) }))
        .sort((a, b) => Math.abs(b.value - 50) - Math.abs(a.value - 50));

    return (
        <>
            <h3>Market Scanner</h3>
            <div className='row'>
                {['Even', 'Over 4', 'Rise'].map(x => (
                    <button key={x} className={x === mode ? 'on' : ''} onClick={() => setMode(x)}>
                        {x}
                    </button>
                ))}
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Market</th>
                        <th>{mode} % (last 100)</th>
                    </tr>
                </thead>
                <tbody>
                    {ranked.map(row => (
                        <tr key={row.code}>
                            <td>{MARKETS[row.code]}</td>
                            <td>{row.value.toFixed(1)}%</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <p>Markets furthest from 50% are listed first. This is past data, not a trade signal.</p>
        </>
    );
};

const ProTools = ({ only }: { only?: 'bulk' | 'plan' }) => {
    return (
        <div className='pro'>
            <style>{CSS}</style>
            {only && <h2>{only === 'bulk' ? 'Bulk Trader' : 'Trading Plan'}</h2>}
            {only === 'bulk' && <Bulk />}
            {only === 'plan' && <Plan />}
            {!only && <Scanner />}
        </div>
    );
};

export default ProTools;

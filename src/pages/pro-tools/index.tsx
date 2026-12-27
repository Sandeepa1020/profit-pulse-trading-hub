import { useEffect, useState } from 'react';
import { api_base } from '@/external/bot-skeleton';
import { useStore } from '@/hooks/useStore';

const SYMBOLS = ['R_10', 'R_25', 'R_50', 'R_75', 'R_100', '1HZ10V', '1HZ25V', '1HZ50V', '1HZ75V', '1HZ100V'];
const CSS = `
.pro{max-width:72rem;margin:0 auto;padding:1.6rem;height:calc(100vh - 16rem);overflow-y:auto;color:var(--text-general)}
.pro button,.pro select,.pro input{padding:1rem;border-radius:.8rem;border:1px solid #ffb020;background:transparent;color:inherit;min-width:0}
.pro option{color:#000}.pro .on{background:#ffb020;color:#121130;font-weight:700}
.pro .row{display:flex;gap:.8rem;flex-wrap:wrap;margin:1.2rem 0;align-items:center}
.pro .bars{display:grid;grid-template-columns:repeat(10,1fr);gap:.4rem;align-items:end;height:16rem;text-align:center}
.pro .bars i{display:block;background:#ffb020;border-radius:.4rem .4rem 0 0}
.pro table{width:100%;text-align:right;border-collapse:collapse}.pro td,.pro th{padding:.6rem;border-bottom:1px solid #8884}
`;

const Analysis = () => {
    const [symbol, setSymbol] = useState('R_100');
    const [price, setPrice] = useState('Connecting…');
    const [digits, setDigits] = useState<number[]>([]);

    useEffect(() => {
        setDigits([]);
        setPrice('Connecting…');
        const ws = new WebSocket('wss://api.derivws.com/trading/v1/options/ws/public');
        ws.onopen = () => ws.send(JSON.stringify({ ticks: symbol, subscribe: 1 }));
        ws.onmessage = event => {
            const { tick } = JSON.parse(event.data);
            if (!tick) return;
            const quote = Number(tick.quote).toFixed(tick.pip_size);
            setPrice(quote);
            setDigits(list => [...list, Number(quote.slice(-1))].slice(-120));
        };
        ws.onclose = () => setPrice('Disconnected. Pick the market again.');
        return () => {
            ws.onclose = null;
            ws.close();
        };
    }, [symbol]);

    const share = (test: (d: number) => boolean) =>
        digits.length ? ((digits.filter(test).length / digits.length) * 100).toFixed(1) : '0.0';

    return (
        <>
            <div className='row'>
                <select value={symbol} onChange={e => setSymbol(e.target.value)}>
                    {SYMBOLS.map(s => (
                        <option key={s}>{s}</option>
                    ))}
                </select>
                <strong>{price}</strong>
            </div>
            <div className='bars'>
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => (
                    <div key={d}>
                        <i style={{ height: `${Math.min(Number(share(x => x === d)) * 4, 100)}px` }} />
                        {d}
                        <br />
                        {share(x => x === d)}%
                    </div>
                ))}
            </div>
            <p>
                Even {share(x => x % 2 === 0)}% | Odd {share(x => x % 2 === 1)}% | Over 4 {share(x => x > 4)}% | Under 5{' '}
                {share(x => x < 5)}%
            </p>
            <p>{digits.length} of 120 ticks. Past digits do not predict the next one.</p>
        </>
    );
};

const Plan = () => {
    const [balance, setBalance] = useState(100);
    const [rate, setRate] = useState(2);
    const [days, setDays] = useState(10);
    const rows = [];
    let current = balance;
    for (let day = 1; day <= Math.min(days, 60); day++) {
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
                {field('Days (max 60)', days, setDays)}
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
                    {SYMBOLS.map(x => (
                        <option key={x}>{x}</option>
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

const Risk = () => (
    <>
        <h3>Risk Disclaimer</h3>
        <p>Deriv offers complex derivatives such as options. They may not be suitable for everyone.</p>
        <p>You may lose some or all of the money you put into a trade. Bots and signals do not guarantee profit.</p>
        <p>Never trade with borrowed money or money you cannot afford to lose.</p>
    </>
);

const ProTools = () => {
    const [tool, setTool] = useState(() => sessionStorage.getItem('pp_tool') || 'Analysis');
    useEffect(() => {
        const open = (e: Event) => setTool(current => (e as CustomEvent).detail || current);
        window.addEventListener('pp-nav', open);
        return () => window.removeEventListener('pp-nav', open);
    }, []);
    return (
        <div className='pro'>
            <style>{CSS}</style>
            <div className='row'>
                {['Analysis', 'Bulk Trader', 'Trading Plan', 'Risk Disclaimer'].map(t => (
                    <button key={t} className={t === tool ? 'on' : ''} onClick={() => setTool(t)}>
                        {t}
                    </button>
                ))}
            </div>
            {tool === 'Analysis' && <Analysis />}
            {tool === 'Bulk Trader' && <Bulk />}
            {tool === 'Trading Plan' && <Plan />}
            {tool === 'Risk Disclaimer' && <Risk />}
        </div>
    );
};

export default ProTools;

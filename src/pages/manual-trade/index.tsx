import { useEffect, useState } from 'react';
import { api_base } from '@/external/bot-skeleton';
import { useStore } from '@/hooks/useStore';
import { MARKETS } from '../pro-tools';
import Engine from './engine';
import Scanner from './scanner';

const METHODS: Record<string, [string, string, string][]> = {
    'Even/Odd': [['DIGITEVEN', 'Even', ''], ['DIGITODD', 'Odd', '']],
    'Matches/Differs': [['DIGITMATCH', 'Matches', 'd'], ['DIGITDIFF', 'Differs', 'd']],
    'Rise/Fall': [['CALL', 'Rise', ''], ['PUT', 'Fall', '']],
    'Over/Under': [['DIGITOVER', 'Over', 'd'], ['DIGITUNDER', 'Under', 'd']],
};
const CSS = `
.mt{max-width:72rem;margin:0 auto;padding:1.6rem;height:calc(100vh - 16rem);overflow-y:auto;color:var(--text-general)}
.mt section{background:var(--general-section-1);border:1px solid var(--border-normal);border-radius:1.6rem;padding:1.4rem;margin-bottom:1.2rem}
.mt label{display:block;margin-bottom:.8rem}.mt select,.mt input[type=number]{width:100%;padding:1.1rem;border-radius:1rem;border:1px solid var(--border-normal);background:var(--general-main-1);color:inherit}
.mt .row{display:flex;flex-wrap:wrap;gap:.8rem}.mt button{flex:1;min-width:9rem;padding:1.2rem;border-radius:1.2rem;border:1px solid var(--border-normal);background:transparent;color:inherit;font-weight:700;cursor:pointer}
.mt button.on,.mt button.go{background:linear-gradient(135deg,#ff1f55,#ff7a1a);color:#fff;border:0}.mt button:disabled{opacity:.5}
.mt button.card{display:flex;gap:1.4rem;align-items:center;text-align:left;width:100%;border:0;padding:.4rem}
.mt .icon{flex:none;display:flex;align-items:center;justify-content:center;width:6.4rem;height:6.4rem;border-radius:1.6rem;background:linear-gradient(135deg,#ff1f55,#ff7a1a);color:#fff;font-size:2.8rem}
`;

const TOOLS = [
    ['trade', 'Manual Trader', 'Pick a market and method, read the live stats and place one trade.', '↗'],
    ['scan', 'Signal Scanner', 'Scan every market and trade a past-tick skew with one tap.', '◎'],
    ['engine', 'Auto Engine', 'Trades for you inside your take profit, stop loss and trade limits.', '⚙'],
] as const;
type TTool = 'home' | (typeof TOOLS)[number][0];

const wins = (type: string, digit: number, d: number, price: number, prev: number) =>
    ({
        DIGITEVEN: d % 2 === 0,
        DIGITODD: d % 2 === 1,
        DIGITMATCH: d === digit,
        DIGITDIFF: d !== digit,
        DIGITOVER: d > digit,
        DIGITUNDER: d < digit,
        CALL: price > prev,
        PUT: price < prev,
    })[type];

const chance = (type: string, digit: number) =>
    ({ DIGITMATCH: 10, DIGITDIFF: 90, DIGITOVER: (9 - digit) * 10, DIGITUNDER: digit * 10 })[type] ?? 50;

const ManualTrade = () => {
    const { client } = useStore();
    const [tool, setTool] = useState<TTool>('home');
    const [symbol, setSymbol] = useState('R_100');
    const [method, setMethod] = useState('Even/Odd');
    const [digit, setDigit] = useState(4);
    const [count, setCount] = useState(200);
    const [duration, setDuration] = useState(1);
    const [stake, setStake] = useState(0.5);
    const [ask, setAsk] = useState(true);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    const [feed, setFeed] = useState<{ pip: number; prices: number[] }>({ pip: 2, prices: [] });

    useEffect(() => {
        setFeed({ pip: 2, prices: [] });
        let closed = false;
        let timer: number;
        let ws: WebSocket;
        const connect = () => {
            ws = new WebSocket('wss://api.derivws.com/trading/v1/options/ws/public');
            ws.onopen = () =>
                ws.send(JSON.stringify({ ticks_history: symbol, count: 1000, end: 'latest', style: 'ticks', subscribe: 1 }));
            ws.onmessage = event => {
                const m = JSON.parse(event.data);
                if (m.history) setFeed({ pip: m.pip_size, prices: m.history.prices.map(Number) });
                if (m.tick)
                    setFeed(f => ({ pip: m.tick.pip_size, prices: [...f.prices, Number(m.tick.quote)].slice(-1000) }));
            };
            ws.onclose = () => {
                setFeed({ pip: 2, prices: [] });
                if (!closed) timer = window.setTimeout(connect, 3000);
            };
        };
        connect();
        return () => {
            closed = true;
            window.clearTimeout(timer);
            ws.close();
        };
    }, [symbol]);

    const analyse = (prices: number[], pip: number) => {
        const recent = prices.slice(-count - 1);
        const sides = METHODS[method].map(([type, name, needs]) => {
            const hits = recent.slice(1).filter((p, i) => wins(type, digit, Number(p.toFixed(pip).slice(-1)), p, recent[i])).length;
            const seen = recent.length > 1 ? (hits / (recent.length - 1)) * 100 : 0;
            const natural = chance(type, digit);
            return { type, name, needs, seen, natural, lead: seen - natural };
        });
        const signal = recent.length > 20 ? [...sides].filter(s => s.natural > 0).sort((a, b) => b.lead - a.lead)[0] : undefined;
        return { recent, sides, signal };
    };
    const { recent, sides, signal } = analyse(feed.prices, feed.pip);

    const buy = async (type: string, name: string, needs: string, market = symbol) => {
        const api = api_base.api;
        if (!client.is_logged_in || !api) return setMessage('Log in with Deriv first.');
        if (!(stake > 0)) return setMessage('Enter a stake.');
        if (ask && !window.confirm(`Buy ${name} on ${MARKETS[market as keyof typeof MARKETS]} for ${stake} ${client.currency} on ${client.loginid}?`)) return;
        setBusy(true);
        setMessage('Sending…');
        try {
            const { proposal } = (await api.send({
                proposal: 1,
                amount: stake,
                basis: 'stake',
                contract_type: type,
                currency: client.currency,
                duration,
                duration_unit: 't',
                underlying_symbol: market,
                ...(needs ? { barrier: String(digit) } : {}),
            })) as any;
            await api.send({ buy: proposal.id, price: Number(proposal.ask_price) });
            setMessage(`Bought ${name}. Payout if it wins: ${proposal.payout} ${client.currency}. See Reports for the result.`);
        } catch (e: any) {
            setMessage(e?.error?.message || 'The trade was not confirmed. Check Reports before trying again.');
        }
        setBusy(false);
    };

    const number = (label: string, value: number, set: (n: number) => void, min: number, max: number, step = 1) => (
        <label>
            {label}
            <input type='number' value={value} min={min} max={max} step={step} onChange={e => set(Number(e.target.value))} />
        </label>
    );

    if (tool === 'home')
        return (
            <div className='mt'>
                <style>{CSS}</style>
                <h2 style={{ textAlign: 'center' }}>Choose a tool</h2>
                <p style={{ textAlign: 'center', opacity: 0.7 }}>Live on your Deriv account</p>
                {TOOLS.map(([id, title, text, icon]) => (
                    <section key={id}>
                        <button type='button' className='card' onClick={() => setTool(id)}>
                            <span className='icon' aria-hidden='true'>{icon}</span>
                            <span>
                                <strong>{title}</strong>
                                <br />
                                <small>{text}</small>
                            </span>
                        </button>
                    </section>
                ))}
            </div>
        );

    return (
        <div className='mt'>
            <style>{CSS}</style>
            <div className='row' style={{ marginBottom: '1.2rem' }}>
                <button type='button' onClick={() => setTool('home')}>← All tools</button>
            </div>
            <section>
                <label>
                    Market
                    <select value={symbol} onChange={e => setSymbol(e.target.value)}>
                        {Object.entries(MARKETS).map(([code, name]) => (
                            <option key={code} value={code}>{name}</option>
                        ))}
                    </select>
                </label>
                <div className='row'>
                    {Object.keys(METHODS).map(m => (
                        <button key={m} className={m === method ? 'on' : ''} onClick={() => setMethod(m)}>{m}</button>
                    ))}
                </div>
            </section>
            <section>
                {number('Stake', stake, setStake, 0.35, 10000, 0.1)}
                {number('Duration (ticks)', duration, setDuration, 1, 10)}
                {METHODS[method][0][2] && number('Digit prediction', digit, n => setDigit(Math.min(9, Math.max(0, n))), 0, 9)}
                {number('Ticks to analyse', count, setCount, 50, 999, 50)}
                <label>
                    <input type='checkbox' checked={ask} onChange={e => setAsk(e.target.checked)} /> Confirm before buying
                </label>
            </section>
            {tool === 'trade' && (
                <>
            <section>
                <h3>Signal</h3>
                <p>
                    {signal
                        ? `${signal.name}: seen ${signal.seen.toFixed(1)}% in the last ${recent.length - 1} ticks, normal chance ${signal.natural}%.`
                        : 'Waiting for live ticks…'}
                </p>
                {signal && (
                    <button className='go' disabled={busy} onClick={() => buy(signal.type, signal.name, signal.needs)}>
                        Trade this signal: {signal.name}
                    </button>
                )}
                <p>Past frequency is not a prediction. Test on a demo account first.</p>
            </section>
            <section>
                <div className='row'>
                    {sides.map(s => (
                        <button key={s.type} disabled={busy || !recent.length} onClick={() => buy(s.type, s.name, s.needs)}>
                            {s.name} {s.seen.toFixed(0)}%
                        </button>
                    ))}
                </div>
            </section>
                </>
            )}
            <p role='status'>{message}</p>
            {tool === 'scan' && (
            <Scanner
                method={method}
                digit={digit}
                count={count}
                evaluate={(prices, pip) => analyse(prices, pip).signal}
                onPick={market => {
                    setSymbol(market);
                    setTool('trade');
                }}
                busy={busy}
                onTrade={row => buy(row.type, row.name, row.needs, row.symbol)}
            />
            )}
            {tool === 'engine' && (
            <Engine
                signal={signal}
                stake={stake}
                loginid={client.is_logged_in ? client.loginid : ''}
                currency={client.currency}
                params={{
                    basis: 'stake',
                    currency: client.currency,
                    duration,
                    duration_unit: 't',
                    underlying_symbol: symbol,
                    ...(signal?.needs ? { barrier: String(digit) } : {}),
                }}
            />
            )}
        </div>
    );
};

export default ManualTrade;

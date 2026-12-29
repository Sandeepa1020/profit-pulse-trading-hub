import { useEffect, useState } from 'react';
import { MARKETS } from '../pro-tools';

type TSignal = { type: string; name: string; needs: string; seen: number; natural: number; lead: number };
type TRow = TSignal & { symbol: string; market: string };

// How unusual the past sample is compared with pure chance. It is not a win probability.
const strength = (row: TRow, count: number) => {
    const p = row.natural / 100;
    const z = row.lead / 100 / Math.sqrt((p * (1 - p)) / count || 1);
    return z >= 2.5 ? 'Strong skew' : z >= 1.5 ? 'Moderate skew' : 'Weak (normal noise)';
};
type TProps = {
    method: string;
    digit: number;
    count: number;
    evaluate: (prices: number[], pip: number) => TSignal | undefined;
    onTrade: (row: TSignal & { symbol: string }) => void;
    busy: boolean;
    onPick: (symbol: string) => void;
};

const Scanner = ({ method, digit, count, evaluate, onPick, onTrade, busy }: TProps) => {
    const [rows, setRows] = useState<TRow[]>([]);
    const [status, setStatus] = useState('');
    const [scan, setScan] = useState(0);

    const [auto, setAuto] = useState(false);

    useEffect(() => {
        if (!auto) return undefined;
        setScan(s => s + 1);
        const timer = window.setInterval(() => setScan(s => s + 1), 30000);
        return () => window.clearInterval(timer);
    }, [auto]);

    useEffect(() => {
        setRows([]);
        setStatus('');
    }, [method, digit, count]);

    useEffect(() => {
        if (!scan) return undefined;
        const markets = Object.entries(MARKETS);
        const found: TRow[] = [];
        let answered = 0;
        const ws = new WebSocket('wss://api.derivws.com/trading/v1/options/ws/public');
        const finish = () => {
            window.clearTimeout(timer);
            const best = [...found].sort((a, b) => b.lead - a.lead).slice(0, 5);
            setRows(best);
            if (auto && best[0] && strength(best[0], count) === 'Strong skew') navigator.vibrate?.(200);
            setStatus(`Scanned ${found.length} of ${markets.length} markets at ${new Date().toLocaleTimeString()}`);
            ws.onclose = null;
            ws.close();
        };
        const timer = window.setTimeout(finish, 10000);
        setStatus('Scanning…');
        ws.onopen = () =>
            markets.forEach(([symbol], i) =>
                ws.send(JSON.stringify({ ticks_history: symbol, count: count + 1, end: 'latest', style: 'ticks', req_id: i + 1 }))
            );
        ws.onmessage = event => {
            const message = JSON.parse(event.data);
            const market = markets[message.req_id - 1];
            if (!market) return;
            answered += 1;
            const best = message.history && evaluate(message.history.prices.map(Number), message.pip_size);
            if (best) found.push({ ...best, symbol: market[0], market: String(market[1]) });
            if (answered === markets.length) finish();
        };
        ws.onclose = finish;
        return () => {
            window.clearTimeout(timer);
            ws.onclose = null;
            ws.close();
        };
    }, [scan, method, digit, count]);

    return (
        <section>
            <h3>Market scanner</h3>
            <div className='row'>
                <button className='go' disabled={status === 'Scanning…'} onClick={() => setScan(s => s + 1)}>
                    Scan all markets: {method}
                </button>
            </div>
            <label>
                <input type='checkbox' checked={auto} onChange={e => setAuto(e.target.checked)} /> Auto signals (rescan every 30
                seconds)
            </label>
            <p role='status'>{status}</p>
            {rows.map(row => (
                <div key={row.symbol} style={{ border: '1px solid var(--border-normal)', borderRadius: '1.4rem', padding: '1rem', marginBottom: '0.8rem' }}>
                    <p>
                        <strong>{row.market}: {row.name}</strong>
                        <br />
                        Seen {row.seen.toFixed(1)}% of past ticks (chance {row.natural}%) · {strength(row, count)}
                    </p>
                    <div className='row'>
                        <button className='go' disabled={busy} onClick={() => onTrade(row)}>Trade {row.name}</button>
                        <button onClick={() => onPick(row.symbol)}>Open market</button>
                    </div>
                </div>
            ))}
            {rows.length > 0 && <p role='note'>Strength describes past ticks only. It does not raise your chance of winning.</p>}
        </section>
    );
};

export default Scanner;

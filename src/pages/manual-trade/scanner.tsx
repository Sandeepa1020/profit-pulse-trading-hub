import { useEffect, useState } from 'react';
import { MARKETS } from '../pro-tools';

type TRow = { symbol: string; name: string; side: string; seen: number; lead: number };
type TProps = {
    method: string;
    digit: number;
    count: number;
    evaluate: (prices: number[], pip: number) => { name: string; seen: number; lead: number } | undefined;
    onPick: (symbol: string) => void;
};

const Scanner = ({ method, digit, count, evaluate, onPick }: TProps) => {
    const [rows, setRows] = useState<TRow[]>([]);
    const [status, setStatus] = useState('');
    const [scan, setScan] = useState(0);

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
            setRows([...found].sort((a, b) => b.lead - a.lead).slice(0, 5));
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
            if (best) found.push({ symbol: market[0], name: String(market[1]), side: best.name, seen: best.seen, lead: best.lead });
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
            <p role='status'>{status}</p>
            {rows.map(row => (
                <div className='row' key={row.symbol}>
                    <button onClick={() => onPick(row.symbol)}>
                        {row.name}: {row.side} seen {row.seen.toFixed(1)}% ({row.lead >= 0 ? '+' : ''}
                        {row.lead.toFixed(1)} vs chance)
                    </button>
                </div>
            ))}
        </section>
    );
};

export default Scanner;

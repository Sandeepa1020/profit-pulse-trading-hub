import { useEffect, useState } from 'react';
import { MARKETS } from '../pro-tools';

type TData = { pip: number; prices: number[] };
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const CSS = `
.an{max-width:110rem;margin:0 auto;padding:1.2rem;height:calc(100vh - 16rem);overflow-y:auto;color:var(--text-general)}
.an select{width:100%;padding:1.2rem;border-radius:1.2rem;border:1px solid #22d3ee;background:transparent;color:inherit}.an option{color:#000}
.an .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(26rem,1fr));gap:1.2rem;margin-top:1.2rem}
.an section{border-radius:1.6rem;padding:1.4rem;background:linear-gradient(145deg,#22d3ee1f,#a855f71f);border:1px solid #8884}
.an .digits{display:grid;grid-template-columns:repeat(5,1fr);gap:.8rem;text-align:center}
.an .digits div{border-radius:1rem;padding:.8rem 0;border:2px solid #8884}.an .digits .now{background:#f59e0b;color:#111}
.an .digits .top{border-color:#10b981}.an .digits .low{border-color:#f43f5e}
.an meter{width:100%;height:1.6rem}.an table{width:100%;text-align:center}
`;
const last = (price: number, pip: number) => Number(price.toFixed(pip).slice(-1));
const stats = (d: TData) => {
    const list = d.prices.map(p => last(p, d.pip));
    const counts = DIGITS.map(n => list.filter(x => x === n).length);
    return { list, counts, top: counts.indexOf(Math.max(...counts)), low: counts.indexOf(Math.min(...counts)) };
};

const Analysis = () => {
    const [data, setData] = useState<Record<string, TData>>({});
    const [symbol, setSymbol] = useState('R_100');
    const [barrier, setBarrier] = useState(4);
    const [online, setOnline] = useState(false);

    useEffect(() => {
        let ws: WebSocket;
        let timer: number;
        const connect = () => {
            ws = new WebSocket('wss://api.derivws.com/trading/v1/options/ws/public');
            ws.onopen = () => {
                setOnline(true);
                Object.keys(MARKETS).forEach(s =>
                    ws.send(JSON.stringify({ ticks_history: s, count: 120, end: 'latest', style: 'ticks', subscribe: 1 }))
                );
            };
            ws.onmessage = event => {
                const m = JSON.parse(event.data);
                if (m.history) {
                    const prices = m.history.prices.map(Number);
                    setData(all => ({ ...all, [m.echo_req.ticks_history]: { pip: m.pip_size, prices } }));
                }
                if (m.tick) {
                    const { symbol: s, quote, pip_size } = m.tick;
                    setData(all => ({
                        ...all,
                        [s]: { pip: pip_size, prices: [...(all[s]?.prices || []), Number(quote)].slice(-120) },
                    }));
                }
            };
            ws.onclose = () => {
                setOnline(false);
                timer = window.setTimeout(connect, 3000);
            };
        };
        connect();
        return () => {
            clearTimeout(timer);
            ws.onclose = null;
            ws.close();
        };
    }, []);

    const current = data[symbol];
    const view = current && stats(current);
    const total = view?.list.length || 0;
    const pct = (n: number) => (total ? (n / total) * 100 : 0);
    const share = (test: (d: number) => boolean) => pct(view?.list.filter(test).length || 0);
    const moves = current?.prices.slice(1).map((p, i) => Math.sign(p - current.prices[i])) || [];
    const move = (sign: number) => (moves.length ? (moves.filter(x => x === sign).length / moves.length) * 100 : 0);
    const bar = (label: string, value: number) => (
        <p>
            {label}: <b>{value.toFixed(1)}%</b>
            <meter min={0} max={100} value={value} />
        </p>
    );

    return (
        <div className='an'>
            <style>{CSS}</style>
            <select value={symbol} onChange={e => setSymbol(e.target.value)}>
                {Object.entries(MARKETS).map(([code, name]) => (
                    <option key={code} value={code}>
                        {name}
                    </option>
                ))}
            </select>
            <div className='grid'>
                <section>
                    <h3>
                        {online ? '🟢' : '🔴'} {current ? current.prices.at(-1)?.toFixed(current.pip) : 'Loading…'}
                    </h3>
                    <div className='digits'>
                        {DIGITS.map(n => (
                            <div
                                key={n}
                                className={`${view?.list.at(-1) === n ? 'now' : ''} ${view?.top === n ? 'top' : ''} ${view?.low === n ? 'low' : ''}`}
                            >
                                <b>{n}</b>
                                <br />
                                {view?.counts[n] || 0} | {pct(view?.counts[n] || 0).toFixed(1)}%
                            </div>
                        ))}
                    </div>
                    <p>Last {total} ticks. Green: most frequent. Red: least. Orange: latest.</p>
                </section>
                <section>
                    <h3>Even / Odd</h3>
                    {bar('Even', share(d => d % 2 === 0))}
                    {bar('Odd', share(d => d % 2 === 1))}
                </section>
                <section>
                    <h3>
                        Digit{' '}
                        <input type='number' min={0} max={9} value={barrier} onChange={e => setBarrier(Number(e.target.value))} />
                    </h3>
                    {bar(`Over ${barrier}`, share(d => d > barrier))}
                    {bar(`Under ${barrier}`, share(d => d < barrier))}
                    {bar(`Matches ${barrier}`, share(d => d === barrier))}
                    {bar(`Differs ${barrier}`, share(d => d !== barrier))}
                </section>
                <section>
                    <h3>Rise / Fall</h3>
                    {bar('Rise', move(1))}
                    {bar('Fall', move(-1))}
                </section>
            </div>
            <section>
                <h3>All markets</h3>
                <table>
                    <thead>
                        <tr>
                            <th>Market</th>
                            <th>Last</th>
                            <th>Most</th>
                            <th>Least</th>
                        </tr>
                    </thead>
                    <tbody>
                        {Object.entries(MARKETS).map(([code, name]) => {
                            const s = data[code] && stats(data[code]);
                            return (
                                <tr key={code} onClick={() => setSymbol(code)}>
                                    <td>{name}</td>
                                    <td>{s?.list.at(-1) ?? '…'}</td>
                                    <td>{s?.top ?? '…'}</td>
                                    <td>{s?.low ?? '…'}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </section>
            <p>Past ticks do not predict the next one.</p>
        </div>
    );
};

export default Analysis;

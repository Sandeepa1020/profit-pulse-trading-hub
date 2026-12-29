import { useEffect, useState } from 'react';
import { MARKETS } from '../pro-tools';

type TData = { pip: number; prices: number[] };
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const CSS = `
.an{max-width:110rem;margin:0 auto;padding:1.2rem;height:calc(100vh - 16rem);overflow-y:auto;color:var(--text-general)}
.an select{width:100%;padding:1.2rem;border-radius:1.2rem;border:1px solid #f5b301;background:transparent;color:inherit}.an option{color:#000}
.an .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(26rem,1fr));gap:1.2rem;margin-top:1.2rem}
.an section{border-radius:1.6rem;padding:1.4rem;background:linear-gradient(145deg,#f5b3011f,#9b1de81f);border:1px solid #8884}
.an .digits{display:grid;grid-template-columns:repeat(5,1fr);gap:.8rem;text-align:center}
.an .digits div{border-radius:1rem;padding:.8rem 0;border:2px solid #8884}.an .digits .now{background:#f59e0b;color:#111}
.an .digits .top{border-color:#10b981}.an .digits .low{border-color:#f43f5e}
.an .pick{display:flex;flex-wrap:wrap;gap:.6rem;margin:.8rem 0}
.an button{padding:.8rem 1.2rem;border-radius:1rem;border:1px solid #f5b301;background:transparent;color:inherit}
.an button.on{background:linear-gradient(135deg,#f5b301,#9b1de8);color:#fff}
.an .tape{display:grid;grid-template-columns:repeat(10,1fr);gap:.4rem}
.an .tape span{border-radius:.6rem;padding:.5rem 0;text-align:center;background:#8883;font-weight:700}
.an .tape .hit{background:#10b981;color:#fff}.an .tape .new{outline:2px solid #f5b301}.an table{width:100%;text-align:center}
.an section{background:var(--general-section-1);border:1px solid var(--border-normal);box-shadow:0 .8rem 2.4rem #0003}
.an h3{margin:0 0 1rem;padding-left:1rem;border-left:4px solid #ff1f55}
.an select{border-color:var(--border-normal);background:var(--general-section-1)}
.an button{border-color:var(--border-normal);font-weight:700;cursor:pointer}
.an button.on{background:linear-gradient(135deg,#ff1f55,#ff7a1a);border-color:transparent}
.an .digits div{border-radius:50%;aspect-ratio:1;display:flex;flex-direction:column;justify-content:center;padding:0}
.an .tape span{border-radius:50%}
@media(max-width:600px){.an{padding:.8rem}.an .grid{grid-template-columns:1fr}}
.an .live{text-align:center;grid-column:1/-1;font-variant-numeric:tabular-nums}
.an .live-price{display:flex;justify-content:center;align-items:center;gap:.6rem;font-size:clamp(2.4rem,8vw,4rem);font-weight:800;margin:1rem 0}
.an .live-price b{display:inline-flex;justify-content:center;align-items:center;width:1.7em;height:1.7em;border-radius:50%;background:linear-gradient(135deg,#ff1f55,#ff7a1a);color:#fff;box-shadow:0 0 2.4rem #ff1f5588;animation:pp-pop .25s ease-out}
.an .live-strip{display:flex;justify-content:center;flex-wrap:wrap;gap:.5rem;margin-bottom:.8rem}
.an .live-strip span{width:2.6rem;height:2.6rem;line-height:2.6rem;border-radius:50%;color:#fff;font-weight:700}
.an .live-strip .even{background:#0f9d6e}.an .live-strip .odd{background:#7e3ff2}
@keyframes pp-pop{from{transform:scale(.7)}to{transform:scale(1)}}
@media(prefers-reduced-motion:reduce){.an .live-price b{animation:none}}
`;
const last = (price: number, pip: number) => Number(price.toFixed(pip).slice(-1));
const stats = (d: TData) => {
    const list = d.prices.map(p => last(p, d.pip));
    const counts = DIGITS.map(n => list.filter(x => x === n).length);
    return { list, counts, top: counts.indexOf(Math.max(...counts)), low: counts.indexOf(Math.min(...counts)) };
};

type TItem = { key: string; text: string };
const Tape = ({ title, sides, items, children }: { title: string; sides: [string, string][]; items: TItem[]; children?: React.ReactNode }) => {
    const [side, setSide] = useState(0);
    const recent = items.slice(-50);
    const count = (key: string) => recent.filter(i => i.key === key).length;
    return (
        <section>
            <h3>{title}</h3>
            {children}
            <div className='pick'>
                {sides.map(([key, name], i) => (
                    <button key={key} className={side === i ? 'on' : ''} onClick={() => setSide(i)}>
                        {name}: {count(key)} ({recent.length ? ((count(key) / recent.length) * 100).toFixed(0) : 0}%)
                    </button>
                ))}
            </div>
            <div className='tape'>
                {recent.map((item, i) => (
                    <span key={i} className={`${item.key === sides[side][0] ? 'hit' : ''} ${i === recent.length - 1 ? 'new' : ''}`}>
                        {item.text}
                    </span>
                ))}
            </div>
        </section>
    );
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
    const digits = view?.list || [];
    const moves = current?.prices.slice(1).map((p, i) => Math.sign(p - current.prices[i])) || [];
    const picker = (
        <div className='pick'>
            {DIGITS.map(n => (
                <button key={n} className={n === barrier ? 'on' : ''} onClick={() => setBarrier(n)}>
                    {n}
                </button>
            ))}
        </div>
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
                <section className='live' aria-label='Live last digit'>
                    <small>{MARKETS[symbol as keyof typeof MARKETS]} · {online ? '● LIVE' : 'Reconnecting…'}</small>
                    {current && online && total > 0 ? (
                        <>
                            <div className='live-price'>
                                {current.prices[current.prices.length - 1].toFixed(current.pip).slice(0, -1)}
                                <b key={current.prices.length + '-' + current.prices[current.prices.length - 1]}>{digits[total - 1]}</b>
                            </div>
                            <div className='live-strip'>
                                {digits.slice(-12).map((d, n) => (
                                    <span key={n} className={d % 2 ? 'odd' : 'even'}>{d}</span>
                                ))}
                            </div>
                            <small>{digits[total - 1] % 2 ? 'Odd' : 'Even'} · {digits[total - 1] > barrier ? 'Over' : digits[total - 1] < barrier ? 'Under' : 'Equals'} {barrier}</small>
                        </>
                    ) : (
                        <div className='live-price'>Waiting for ticks…</div>
                    )}
                </section>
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
                <Tape
                    title='Matches / Differs'
                    sides={[['M', `Matches ${barrier}`], ['D', `Differs ${barrier}`]]}
                    items={digits.map(d => ({ key: d === barrier ? 'M' : 'D', text: d === barrier ? 'M' : 'D' }))}
                >
                    {picker}
                </Tape>
                <Tape
                    title='Over / Under'
                    sides={[['O', `Over ${barrier}`], ['U', `Under ${barrier}`]]}
                    items={digits.map(d => ({ key: d > barrier ? 'O' : d < barrier ? 'U' : 'E', text: d > barrier ? 'O' : d < barrier ? 'U' : '=' }))}
                >
                    {picker}
                </Tape>
                <Tape
                    title='Even / Odd'
                    sides={[['E', 'Even'], ['O', 'Odd']]}
                    items={digits.map(d => ({ key: d % 2 ? 'O' : 'E', text: d % 2 ? 'O' : 'E' }))}
                />
                <Tape
                    title='Rise / Fall'
                    sides={[['R', 'Rise'], ['F', 'Fall']]}
                    items={moves.map(m => ({ key: m > 0 ? 'R' : m < 0 ? 'F' : 'S', text: m > 0 ? '▲' : m < 0 ? '▼' : '=' }))}
                />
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

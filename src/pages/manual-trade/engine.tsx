import { useEffect, useRef, useState } from 'react';
import { api_base } from '@/external/bot-skeleton';

type TProps = {
    signal?: { type: string; name: string; needs: string; lead: number };
    params: Record<string, unknown>;
    stake: number;
    loginid: string;
    currency: string;
};
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const Engine = (props: TProps) => {
    const latest = useRef(props);
    latest.current = props;
    const run = useRef(0);
    const [running, setRunning] = useState(false);
    const [limits, setLimits] = useState({ target: 5, loss: 5, max: 10, edge: 2 });
    const [log, setLog] = useState({ trades: 0, wins: 0, profit: 0, status: 'Stopped' });

    useEffect(() => () => void (run.current += 1), []);

    const stop = (status: string) => {
        run.current += 1;
        setRunning(false);
        setLog(l => ({ ...l, status }));
    };

    const start = async () => {
        const { loginid, currency, stake } = latest.current;
        const api = api_base.api;
        const { target, loss, max, edge } = limits;
        if (!loginid || !api) return setLog(l => ({ ...l, status: 'Log in with Deriv first.' }));
        if (!(stake > 0 && target > 0 && loss >= stake && max >= 1))
            return setLog(l => ({ ...l, status: 'Check limits. Stop loss must be at least one stake.' }));
        if (!window.confirm(`Start auto trading on ${loginid}? Up to ${max} trades, stop loss ${loss} ${currency}.`)) return;
        const id = ++run.current;
        const total = { trades: 0, wins: 0, profit: 0 };
        setRunning(true);
        setLog({ ...total, status: 'Running' });
        try {
            while (run.current === id) {
                const now = latest.current;
                if (now.loginid !== loginid) return stop('Stopped: account changed.');
                if (total.trades >= max) return stop('Stopped: trade limit reached.');
                if (total.profit >= target) return stop('Stopped: take profit reached.');
                if (total.profit - now.stake < -loss) return stop('Stopped: stop loss limit.');
                const s = now.signal;
                if (!s || s.lead < edge) {
                    await wait(1000);
                    continue;
                }
                const { proposal } = (await api.send({
                    proposal: 1,
                    ...now.params,
                    amount: now.stake,
                    contract_type: s.type,
                    ...(s.needs ? {} : { barrier: undefined }),
                })) as any;
                if (run.current !== id) return;
                const { buy } = (await api.send({ buy: proposal.id, price: Number(proposal.ask_price) })) as any;
                let contract: any;
                for (let i = 0; i < 60 && !contract?.is_sold; i++) {
                    await wait(1000);
                    const data = (await api.send({ proposal_open_contract: 1, contract_id: buy.contract_id })) as any;
                    contract = data.proposal_open_contract;
                }
                if (!contract?.is_sold) return stop('Stopped: result not confirmed. Check Reports.');
                const profit = Number(contract.profit);
                total.trades += 1;
                total.wins += profit > 0 ? 1 : 0;
                total.profit += profit;
                setLog(l => ({ ...total, status: l.status }));
            }
        } catch (e: any) {
            stop(e?.error?.message || 'Stopped: request failed. Check Reports.');
        }
    };

    const field = (label: string, key: keyof typeof limits) => (
        <label>
            {label}
            <input type='number' min={0} disabled={running} value={limits[key]} onChange={e => setLimits({ ...limits, [key]: Number(e.target.value) })} />
        </label>
    );

    return (
        <section>
            <h3>Auto Trade Engine</h3>
            {field('Take profit', 'target')}
            {field('Stop loss', 'loss')}
            {field('Maximum trades', 'max')}
            {field('Trade only when signal is above normal chance by (%)', 'edge')}
            <div className='row'>
                <button className={running ? '' : 'go'} onClick={running ? () => stop('Stopped by you.') : start}>
                    {running ? 'Stop engine' : 'Start engine'}
                </button>
            </div>
            <p role='status'>
                {log.status} | Trades {log.trades} | Wins {log.wins} | P/L {log.profit.toFixed(2)} {props.currency}
            </p>
        </section>
    );
};

export default Engine;

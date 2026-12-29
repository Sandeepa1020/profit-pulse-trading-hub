import { useEffect, useState } from 'react';
import { DBOT_TABS } from '@/constants/bot-contents';
import { load, save_types } from '@/external/bot-skeleton';
import { useStore } from '@/hooks/useStore';
import dalembert from '@/xml/dalembert.xml';
import martingale from '@/xml/martingale.xml';
import oscars from '@/xml/oscars_grind.xml';
import reverse from '@/xml/reverse_martingale.xml';
import Premium from './premium';
import './free-bots.scss';

type TBot = { name: string; tier: string; note: string; xml?: string; file?: string; released?: boolean; download?: boolean; category?: string; method?: string; id?: string; badge?: string; video?: string; locked?: boolean };

const BUILT_IN: TBot[] = [
    { name: 'Martingale', tier: 'Free', note: 'Raises the stake after a loss. Losses can grow fast.', xml: martingale },
    { name: 'D’Alembert', tier: 'Free', note: 'Raises the stake in small steps after a loss.', xml: dalembert },
    { name: 'Reverse Martingale', tier: 'Free', note: 'Raises the stake after a win.', xml: reverse },
    { name: 'Oscar’s Grind', tier: 'Free', note: 'Slow stake steps aiming for one unit per cycle.', xml: oscars },
];

const FreeBots = () => {
    const { dashboard } = useStore();
    const [extra, setExtra] = useState<TBot[]>([]);
    const [premium, setPremium] = useState<TBot[]>([]);
    const [tier, setTier] = useState('Free');
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('All');

    useEffect(() => {
        fetch('/bots/bots.json', { cache: 'no-store' })
            .then(r => r.json())
            .then(setExtra)
            .catch(() => setExtra([]));
    }, []);

    const [online, setOnline] = useState<TBot[]>([]);
    const [locked, setLocked] = useState<TBot[]>([]);
    useEffect(() => {
        const refresh = () =>
            fetch('/api/pp', { method: 'POST', body: JSON.stringify({ action: 'bots' }) })
                .then(r => r.json())
                .then(data => {
                    setOnline(data.bots || []);
                    setLocked(data.locked || []);
                })
                .catch(() => {});
        refresh();
        const timer = setInterval(refresh, 30000);
        return () => clearInterval(timer);
    }, []);

    const open = async (bot: TBot) => {
        if (bot.locked) {
            setError(`${bot.name} is locked. Enter your active PPP ID and press Unlock premium.`);
            document.getElementById('pp-code')?.scrollIntoView({ block: 'center' });
            document.getElementById('pp-code')?.focus();
            return;
        }
        try {
            setError('');
            let xml = bot.xml;
            if (!xml) {
                const response = await fetch(`/bots/${bot.file}`);
                if (!response.ok) throw new Error('missing');
                xml = await response.text();
            }
            dashboard.setActiveTab(DBOT_TABS.BOT_BUILDER);
            await load({
                block_string: xml,
                file_name: bot.name,
                workspace: window.Blockly?.derivWorkspace,
                from: save_types.UNSAVED,
                drop_event: {},
                strategy_id: null,
                showIncompatibleStrategyDialog: false,
            });
        } catch {
            setError(`Could not load ${bot.name}. Try again.`);
        }
    };

    const list = [...BUILT_IN, ...extra, ...online, ...premium, ...locked.filter(l => !premium.some(p => p.id === l.id))].filter(
        b =>
            b.tier === tier &&
            b.released !== false &&
            (category === 'All' || (b.category || 'Mixed') === category) &&
            `${b.name} ${b.method || ''}`.toLowerCase().includes(search.trim().toLowerCase())
    );

    return (
        <div className='free-bots' data-tier={tier}>
            <h2>Profit Pulse bots</h2>
            <div className='free-bots__tiers'>
                {['Free', 'Premium', 'Bot Store'].map(t => (
                    <button key={t} className={t === tier ? 'is-active' : ''} onClick={() => setTier(t)}>
                        {t}
                    </button>
                ))}
            </div>
            <input
                className='free-bots__search'
                placeholder='Search bots'
                value={search}
                onChange={e => setSearch(e.target.value)}
            />
            <div className='free-bots__chips'>
                {['All', 'Over/Under', 'Even/Odd', 'Matches/Differs', 'Rise/Fall', 'Accumulators', 'Mixed'].map(c => (
                    <button key={c} className={c === category ? 'is-active' : ''} onClick={() => setCategory(c)}>
                        {c}
                    </button>
                ))}
            </div>
            <h3>
                {tier} bots: ({list.length})
            </h3>
            {error && <p role='alert'>{error}</p>}
            {tier === 'Premium' && <Premium onBots={setPremium} />}
            {!list.length && <p>No bots match here yet.</p>}
            {list.map(bot => (
                <button key={bot.id || bot.name} className='free-bots__card' onClick={() => open(bot)}>
                    {bot.badge && <em>{bot.badge}</em>}
                    <strong>
                        {bot.locked ? '🔒 ' : ''}
                        {bot.name}
                    </strong>
                    <span>{bot.note}</span>
                    {bot.method && <span>Method: {bot.method}</span>}
                </button>
            ))}
            {list
                .filter(b => b.video?.startsWith('https://'))
                .map(b => (
                    <p key={b.name}>
                        <a href={b.video} target='_blank' rel='noreferrer'>
                            ▶ Watch {b.name} video
                        </a>
                    </p>
                ))}
            {list
                .filter(b => b.file && b.download)
                .map(b => (
                    <p key={b.name}>
                        <a href={`/bots/${b.file}`} download>
                            Save {b.name}
                        </a>
                    </p>
                ))}
            <p>Trading can lose all your money. Test every bot on demo first.</p>
        </div>
    );
};

export default FreeBots;

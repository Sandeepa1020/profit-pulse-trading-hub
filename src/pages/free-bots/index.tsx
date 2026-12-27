import { useEffect, useState } from 'react';
import { DBOT_TABS } from '@/constants/bot-contents';
import { load, save_types } from '@/external/bot-skeleton';
import { useStore } from '@/hooks/useStore';
import dalembert from '@/xml/dalembert.xml';
import martingale from '@/xml/martingale.xml';
import oscars from '@/xml/oscars_grind.xml';
import reverse from '@/xml/reverse_martingale.xml';
import './free-bots.scss';

type TBot = { name: string; tier: string; note: string; xml?: string; file?: string };

const BUILT_IN: TBot[] = [
    { name: 'Martingale', tier: 'Free', note: 'Raises the stake after a loss. Losses can grow fast.', xml: martingale },
    { name: 'D’Alembert', tier: 'Free', note: 'Raises the stake in small steps after a loss.', xml: dalembert },
    { name: 'Reverse Martingale', tier: 'Free', note: 'Raises the stake after a win.', xml: reverse },
    { name: 'Oscar’s Grind', tier: 'Free', note: 'Slow stake steps aiming for one unit per cycle.', xml: oscars },
];

const FreeBots = () => {
    const { dashboard } = useStore();
    const [extra, setExtra] = useState<TBot[]>([]);
    const [tier, setTier] = useState('Free');
    const [error, setError] = useState('');

    useEffect(() => {
        fetch('/bots/bots.json', { cache: 'no-store' })
            .then(r => r.json())
            .then(setExtra)
            .catch(() => setExtra([]));
    }, []);

    const open = async (bot: TBot) => {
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

    const list = [...BUILT_IN, ...extra].filter(b => b.tier === tier);

    return (
        <div className='free-bots'>
            <h2>Profit Pulse bots</h2>
            <div className='free-bots__tiers'>
                {['Free', 'Premium', 'Bot Store'].map(t => (
                    <button key={t} className={t === tier ? 'is-active' : ''} onClick={() => setTier(t)}>
                        {t}
                    </button>
                ))}
            </div>
            {error && <p role='alert'>{error}</p>}
            {!list.length && <p>No bots released here yet.</p>}
            {list.map(bot => (
                <button key={bot.name} className='free-bots__card' onClick={() => open(bot)}>
                    <strong>{bot.name}</strong>
                    <span>{bot.note}</span>
                </button>
            ))}
            <p>Trading can lose all your money. Test every bot on demo first.</p>
        </div>
    );
};

export default FreeBots;

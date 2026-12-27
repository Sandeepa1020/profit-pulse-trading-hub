import { useEffect, useState } from 'react';

type TPremium = { id: string; name: string; note: string; xml: string };

const Premium = ({ open }: { open: (bot: { name: string; tier: string; note: string; xml: string }) => void }) => {
    const [code, setCode] = useState(() => localStorage.getItem('pp_code') || '');
    const [bots, setBots] = useState<TPremium[] | null>(null);
    const [message, setMessage] = useState('');

    const unlock = async () => {
        if (!code) return;
        setMessage('Checking…');
        try {
            const response = await fetch('/api/pp', { method: 'POST', body: JSON.stringify({ action: 'redeem', code }) });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error);
            localStorage.setItem('pp_code', code);
            setBots(data.bots);
            setMessage(data.expires ? `Active until ${new Date(data.expires).toLocaleString()}` : 'Lifetime access');
        } catch (error) {
            setBots(null);
            setMessage((error as Error).message || 'Could not check the code.');
        }
    };

    useEffect(() => {
        unlock();
    }, []);

    return (
        <>
            <input
                className='free-bots__search'
                placeholder='PP code'
                value={code}
                onChange={e => setCode(e.target.value.trim().toUpperCase())}
            />
            <div className='free-bots__tiers'>
                <button className='is-active' onClick={unlock}>
                    Unlock premium
                </button>
            </div>
            <p role='status'>{message}</p>
            {bots?.map(bot => (
                <button key={bot.id} className='free-bots__card' onClick={() => open({ ...bot, tier: 'Premium' })}>
                    <strong>{bot.name}</strong>
                    <span>{bot.note}</span>
                </button>
            ))}
        </>
    );
};

export default Premium;

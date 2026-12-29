import { useEffect, useState } from 'react';

type TPremium = { id: string; name: string; note: string; xml: string; tier: string };

const Premium = ({ onBots }: { onBots: (bots: TPremium[]) => void }) => {
    const [code, setCode] = useState(() => localStorage.getItem('pp_code') || '');
    const [message, setMessage] = useState('');

    const unlock = async () => {
        if (!code) return;
        setMessage('Checking…');
        try {
            const response = await fetch('/api/pp', { method: 'POST', body: JSON.stringify({ action: 'redeem', code }) });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error);
            localStorage.setItem('pp_code', code);
            onBots(data.bots.map((b: TPremium) => ({ ...b, tier: 'Premium' })));
            setMessage(data.expires ? `Active until ${new Date(data.expires).toLocaleString()}` : 'Lifetime access');
        } catch (error) {
            onBots([]);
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
                id='pp-code'
                placeholder='PPP ID'
                value={code}
                onChange={e => setCode(e.target.value.trim().toUpperCase())}
            />
            <div className='free-bots__tiers'>
                <button className='is-active' onClick={unlock}>
                    Unlock premium
                </button>
            </div>
            <p role='status'>{message}</p>
        </>
    );
};

export default Premium;

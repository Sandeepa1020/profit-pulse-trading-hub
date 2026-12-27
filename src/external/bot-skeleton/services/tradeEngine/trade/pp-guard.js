import { observer as globalObserver } from '../../../utils/observer';

// Profit Pulse: daily loss limit and result sounds, kept on this device only.
const key = () => `pp_day_${window.ppAccount || ''}_${new Date().toDateString()}`;
const seen = new Set();
let audio;

const beep = won => {
    if (localStorage.getItem('pp_sound') === 'off') return;
    try {
        audio = audio || new AudioContext();
        const tone = audio.createOscillator();
        const gain = audio.createGain();
        tone.frequency.value = won ? 880 : 220;
        gain.gain.value = 0.08;
        tone.connect(gain).connect(audio.destination);
        tone.start();
        tone.stop(audio.currentTime + 0.15);
    } catch (e) {
        // Sound is optional
    }
};

let registered = false;
export const watchResults = account => {
    window.ppAccount = account;
    if (registered) return;
    registered = true;
    globalObserver.register('bot.contract', contract => {
        if (!contract?.is_sold || seen.has(contract.contract_id)) return;
        seen.add(contract.contract_id);
        const profit = Number(contract.profit) || 0;
        localStorage.setItem(key(), String((Number(localStorage.getItem(key())) || 0) + profit));
        beep(profit >= 0);
    });
};

export const limitReached = () => {
    const limit = Number(localStorage.getItem('pp_limit')) || 0;
    return limit > 0 && -(Number(localStorage.getItem(key())) || 0) >= limit;
};

import { useEffect, useState } from 'react';
import { THEME_CSS, themeCss } from './theme';
import { setPreviewAppName, setPreviewLogo } from '@/utils/live-branding-store';

type TSite = { theme?: string; notice?: string; hidden?: string[]; name?: string; logo?: string; accent?: string };
const RISKS = [
    ['Complex products', 'Deriv offers options and contracts for difference (CFDs). They may not be suitable for everyone.'],
    ['Loss of capital', 'You may lose some or all of the money you put into a trade.'],
    ['Currency conversion', 'If a trade involves currency conversion, exchange rates affect your profit and loss.'],
    ['Affordability', 'Never trade with borrowed money or money you cannot afford to lose.'],
];
const button = { padding: '0.8rem 1.4rem', borderRadius: '1.2rem', border: '1px solid var(--border-normal)', background: 'var(--general-section-1)', color: 'var(--text-general)', fontWeight: 700, cursor: 'pointer' };

const SiteControls = () => {
    const [site, setSite] = useState<TSite>({});
    const [open, setOpen] = useState(false);

    useEffect(() => {
        (window as any).ppHidden = site.hidden || [];
        window.dispatchEvent(new Event('pp:menu-changed'));
    }, [site.hidden]);

    useEffect(() => {
        setPreviewAppName(site.name || null);
        setPreviewLogo(site.logo || null);
    }, [site.name, site.logo]);

    useEffect(() => {
        const show = () => setOpen(true);
        window.addEventListener('pp:risk', show);
        return () => window.removeEventListener('pp:risk', show);
    }, []);

    useEffect(() => {
        const load = () =>
            fetch('/api/pp', { method: 'POST', body: JSON.stringify({ action: 'site' }) })
                .then(r => r.json())
                .then(d => d.site && setSite(d.site))
                .catch(() => {});
        load();
        const timer = setInterval(load, 20000);
        return () => clearInterval(timer);
    }, []);

    return (
        <>
            <style>{`.animation__run-button,.animation__stop-button{background:linear-gradient(135deg,#ff1f55,#ff7a1a)!important;border-radius:1.4rem!important;border:0!important}.controls__buttons .animation__wrapper{gap:.8rem}.controls__buttons .animation__container{border-radius:1.4rem;min-width:0}`}</style>
            <style>{THEME_CSS + themeCss(site.theme)}</style>
            {!!site.hidden?.length && <style>{site.hidden.map(id => `#${id}{display:none !important}`).join('')}</style>}
            {site.accent && (
                <style>{`.pro .on,.an button.on,.mt button.on,.mt button.go,.pro h2,.pro .bars i{background:${site.accent} !important}.an h3{border-color:${site.accent} !important}.dc-tabs__active{border-bottom-color:${site.accent} !important}`}</style>
            )}
            {site.notice && <div style={{ padding: '0.8rem', textAlign: 'center', background: site.accent || '#ff7a1a', color: '#fff', fontWeight: 700 }}>{site.notice}</div>}
            {window.innerWidth >= 1280 && <button type='button' style={{ ...button, position: 'fixed', left: '1rem', bottom: '8rem', zIndex: 5 }} onClick={() => setOpen(true)}>
                ⚠ Risk
            </button>}
            {open && (
                <div role='dialog' aria-modal='true' aria-label='Risk Disclaimer' style={{ position: 'fixed', inset: 0, background: '#000b', zIndex: 100000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                    <div style={{ background: 'var(--general-main-1)', color: 'var(--text-general)', borderRadius: '2rem 2rem 0 0', padding: '2rem', width: '100%', maxWidth: '60rem', maxHeight: '85vh', overflowY: 'auto' }}>
                        <h2>Risk Disclaimer</h2>
                        {RISKS.map(([title, text]) => (
                            <p key={title}><strong>{title}</strong><br />{text}</p>
                        ))}
                        <button type='button' style={{ ...button, width: '100%' }} onClick={() => setOpen(false)}>Close</button>
                    </div>
                </div>
            )}
        </>
    );
};

export default SiteControls;

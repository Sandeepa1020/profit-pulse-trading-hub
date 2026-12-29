import { localize } from '@deriv-com/translations';
import './app-logo.scss';

export const AppLogo = () => (
    <a href='/' className='app-header__logo' aria-label={localize('Home')}>
        <img src='/logo-pp.png' alt='Profit Pulse' style={{ height: '4.6rem', width: 'auto', maxWidth: '100%', objectFit: 'contain' }} />
    </a>
);

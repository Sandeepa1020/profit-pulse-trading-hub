import { localize } from '@deriv-com/translations';
import './app-logo.scss';

export const AppLogo = () => (
    <a href='/' className='app-header__logo' aria-label={localize('Home')}>
        <img src='/logo-header.png' alt='Profit Pulse' style={{ height: '3.6rem', width: 'auto' }} />
    </a>
);

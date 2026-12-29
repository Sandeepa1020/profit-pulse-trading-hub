// Updated to show a plain "Settings" title (matching other templates' drawer style)
import { ComponentProps } from 'react';
import { LabelPairedGlobeSmRegularIcon } from '@deriv/quill-icons';
import { useTranslations } from '@deriv-com/translations';
import { Text, useDevice } from '@deriv-com/ui';

type TMenuHeader = {
    hideLanguageSetting: boolean;
    // Using ComponentProps<'button'>['onClick'] for better type safety and consistency
    // with button onClick event handlers
    openLanguageSetting: ComponentProps<'button'>['onClick'];
};

const MenuHeader = ({ hideLanguageSetting, openLanguageSetting }: TMenuHeader) => {
    const { currentLang, localize } = useTranslations();
    const { isDesktop } = useDevice();

    return (
        <div className='mobile-menu__header'>
            <img src='/logo-pp-word.png' alt='Profit Pulse Pro' style={{ width: '100%', maxWidth: '16rem', height: 'auto', objectFit: 'contain', borderRadius: '0.6rem' }} />
            {['menu'].map(name => (
                <button key={name} type='button' aria-label={name === 'menu' ? 'Customize menu' : 'Risk Disclaimer'} style={{ background: 'none', border: 0, color: 'inherit', fontSize: '2rem', padding: '0.6rem' }} onClick={() => window.dispatchEvent(new Event(`pp:${name}`))}>
                    {name === 'menu' ? '⚙' : '⚠'}
                </button>
            ))}

            {!hideLanguageSetting && (
                <button
                    className='mobile-menu__header__language items-center'
                    onClick={openLanguageSetting}
                    aria-label={`${localize('Change language')} - ${localize('Current language')}: ${currentLang}`}
                    aria-expanded='false'
                    aria-haspopup='menu'
                >
                    <LabelPairedGlobeSmRegularIcon />
                    <Text className='ml-[0.4rem]' size={isDesktop ? 'xs' : 'sm'} weight='bold'>
                        {currentLang}
                    </Text>
                </button>
            )}
        </div>
    );
};

export default MenuHeader;

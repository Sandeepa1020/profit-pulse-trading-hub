import { ComponentProps, ReactNode, useEffect, useMemo, useState } from 'react';
import { DBOT_TABS } from '@/constants/bot-contents';
import { useStore } from '@/hooks/useStore';
import useThemeSwitcher from '@/hooks/useThemeSwitcher';
import RootStore from '@/stores/root-store';
import { LegacyLogout1pxIcon, LegacyTheme1pxIcon } from '@deriv/quill-icons/Legacy';
import { useTranslations } from '@deriv-com/translations';
import { ToggleSwitch } from '@deriv-com/ui';

export type TSubmenuSection = 'accountSettings' | 'cashier' | 'reports';

//IconTypes
type TMenuConfig = {
    LeftComponent: React.ElementType;
    RightComponent?: ReactNode;
    as: 'a' | 'button';
    href?: string;
    label: ReactNode;
    onClick?: () => void;
    removeBorderBottom?: boolean;
    submenu?: TSubmenuSection;
    target?: ComponentProps<'a'>['target'];
    isActive?: boolean;
}[];

const ICONS: Record<string, string> = {
    Dashboard: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    'Bot Builder': 'M5 8h14v12H5zM12 8V4M9 13v1M15 13v1',
    'Free Bots': 'M4 10h16v11H4zM3 6h18v4H3zM12 6v15M12 6c-6 0-4-6 0 0 4-6 6 0 0 0',
    'Pro Tools': 'M14 6a5 5 0 0 0-6 7l-5 5 3 3 5-5a5 5 0 0 0 7-6l-3 3-3-1-1-3z',
    Analysis: 'M4 4v16h16M8 16v-4M12 16V8M16 16v-6',
    'Bulk Trader': 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17l9 5 9-5',
    'Trading Plan': 'M5 4h14v17H5zM9 2v4M15 2v4M9 12l2 2 4-4',
    'Manual Trade': 'M7 17L17 7M9 7h8v8M5 21h14',
    Reports: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7',
    'Risk Disclaimer': 'M12 3l10 18H2zM12 10v5M12 18v.5',
};

// Put your full https:// links here. Empty ones stay hidden.
const SOCIAL: Record<string, string> = { Telegram: '', TikTok: '', YouTube: '', Facebook: '', WhatsApp: '' };

const useMobileMenuConfig = (
    client?: RootStore['client'],
    onLogout?: () => void,
    enableThemeToggle: boolean = true
) => {
    const { localize } = useTranslations();
    const store = useStore();
    const { is_dark_mode_on, toggleTheme } = useThemeSwitcher();

    const [version, setVersion] = useState(0);
    useEffect(() => {
        const changed = () => setVersion(v => v + 1);
        window.addEventListener('pp:menu-changed', changed);
        return () => window.removeEventListener('pp:menu-changed', changed);
    }, []);

    const menuConfig = useMemo((): TMenuConfig[] => {

        const go = (label: string, tab: number, tool?: string) => ({
            as: 'button' as const,
            label,
            LeftComponent: () => (
                <span style={{ display: 'inline-flex', marginRight: '1.4rem', padding: '0.6rem', borderRadius: '1rem', background: 'linear-gradient(135deg,#ff1f55,#ff7a1a)' }}>
                <svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='#fff' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
                    <path d={ICONS[label]} />
                </svg>
                </span>
            ),
            onClick: () => {
                if (tool) sessionStorage.setItem('pp_tool', tool);
                store?.dashboard.setActiveTab(tab);
                window.dispatchEvent(new CustomEvent('pp-nav', { detail: tool }));
            },
        });

        // The user's saved menu order and the tabs hidden from the admin panel.
        const arrange = (items: ReturnType<typeof go>[]) => {
            let saved: { id: string; on: boolean }[] = [];
            try {
                saved = JSON.parse(localStorage.getItem(`pp_menu_${client?.loginid || 'guest'}`) || '[]');
            } catch {
                saved = [];
            }
            const hidden: string[] = (window as any).ppHidden || [];
            const idOf = (label: unknown) =>
                label === 'Dashboard' ? 'id-dbot-dashboard' : `id-${String(label).toLowerCase().replace(/ /g, '-')}`;
            const rank = (label: unknown) => {
                const i = saved.findIndex(s => s.id === idOf(label));
                return i < 0 ? 100 : i;
            };
            return items
                .filter(item => !hidden.includes(idOf(item.label)) && saved.find(s => s.id === idOf(item.label))?.on !== false)
                .sort((a, b) => rank(a.label) - rank(b.label));
        };

        return [
            [
                ...arrange([
                go('Dashboard', DBOT_TABS.DASHBOARD),
                go('Bot Builder', DBOT_TABS.BOT_BUILDER),
                go('Free Bots', DBOT_TABS.FREE_BOTS),
                go('Pro Tools', DBOT_TABS.PRO_TOOLS, 'Pro Tools'),
                go('Analysis', DBOT_TABS.ANALYSIS),
                go('Trading Plan', DBOT_TABS.TRADING_PLAN),
                go('Bulk Trader', DBOT_TABS.BULK_TRADER),
                go('Manual Trade', DBOT_TABS.MANUAL_TRADE),
                ]),
                {
                    ...go('Reports', DBOT_TABS.DASHBOARD),
                    onClick: () => {
                        window.dispatchEvent(new CustomEvent('pp-nav'));
                        window.dispatchEvent(new Event('pp:reports'));
                    },
                },
                {
                    ...go('Risk Disclaimer', DBOT_TABS.DASHBOARD),
                    onClick: () => window.dispatchEvent(new Event('pp:risk')),
                },
                ...Object.entries(SOCIAL)
                    .filter(([, url]) => url)
                    .map(([label, url]) => ({
                        ...go(label, DBOT_TABS.DASHBOARD),
                        LeftComponent: () => <span>↗</span>,
                        onClick: () => window.open(url, '_blank', 'noopener'),
                    })),
            ],
            [
                // ========================================
                // CUSTOM MENU ITEMS PLACEHOLDER
                // ========================================
                //
                // Add your custom menu items here.
                //
                // EXAMPLE:
                // {
                //     as: 'a',
                //     label: localize('Your Page'),
                //     LeftComponent: YourIcon,
                //     href: '/your-page',
                // },
                //
                // For desktop menu items, see:
                // src/components/layout/header/header-config.tsx

                // Conditionally include theme toggle based on brand config
                enableThemeToggle && {
                    as: 'button',
                    label: localize('Dark theme'),
                    LeftComponent: LegacyTheme1pxIcon,
                    RightComponent: <ToggleSwitch value={is_dark_mode_on} onChange={toggleTheme} />,
                },
            ].filter(Boolean) as TMenuConfig,
            [
                client?.is_logged_in &&
                    onLogout && {
                        as: 'button',
                        label: localize('Log out'),
                        LeftComponent: LegacyLogout1pxIcon,
                        onClick: onLogout,
                        removeBorderBottom: true,
                    },
            ].filter(Boolean) as TMenuConfig,
        ].filter(section => section.length > 0);
    }, [version, 
        client,
        store,
        onLogout,
        is_dark_mode_on,
        toggleTheme,
        localize,
        enableThemeToggle, // [AI] Added to recalculate menu when theme toggle config changes
    ]);

    // [AI] Check if menu has any items to determine if mobile menu should be shown
    const hasMenuItems = menuConfig.some(section => section.length > 0);
    // [/AI]

    return {
        config: menuConfig,
        // [AI] Return flag indicating if menu has any items
        hasMenuItems,
        // [/AI]
    };
};

export default useMobileMenuConfig;

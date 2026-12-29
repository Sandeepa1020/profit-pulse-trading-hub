// Premium theme: overrides the shared colour variables, so every page that uses them follows.
export const THEME_CSS = `
body.theme--dark{
    --general-main-1:#0b0d17 !important;
    --general-main-2:#121526 !important;
    --general-section-1:#161a2e !important;
    --border-normal:#2c3352 !important;
}
body.theme--light{
    --general-main-2:#f6f7fb !important;
    --general-section-1:#eef0f8 !important;
    --border-normal:#d9ddec !important;
}
body .dc-tabs__item{font-weight:700}
body .dc-tabs__active{border-bottom:3px solid #ff1f55 !important}
body :is(.pro,.an,.mt,.free-bots) :is(input,select,button):focus-visible{outline:2px solid #ff7a1a;outline-offset:2px}
body :is(.pro,.an,.mt,.free-bots){scrollbar-width:thin}
/* Keep the last rows of every tab above the run bar on phones and tablets. */
@media (max-width:1279px){
    body :is(.pro,.an,.mt,.free-bots){box-sizing:border-box;padding-bottom:22rem !important}
    body .tab__dashboard__content{padding-bottom:22rem !important;box-sizing:border-box}
}
`;

// name: [background, surface, border, accent, second accent]
export const THEMES: Record<string, string[]> = {
    midnight: ['#0b0d17', '#161a2e', '#2c3352', '#ff1f55', '#ff7a1a'],
    ocean: ['#061420', '#0d2538', '#1d4663', '#0891b2', '#2563eb'],
    emerald: ['#06150f', '#0e2a1f', '#1f5a43', '#059669', '#65a30d'],
    royal: ['#0f0a1f', '#1d1440', '#3d2d7a', '#7c3aed', '#db2777'],
    gold: ['#120e05', '#241c0b', '#5c4a1c', '#b7791f', '#d97706'],
    crimson: ['#17070a', '#2b0f15', '#63222f', '#dc2626', '#9f1239'],
    graphite: ['#101113', '#1c1e22', '#373b43', '#64748b', '#334155'],
    sapphire: ['#070b1f', '#101a42', '#27397f', '#2563eb', '#4f46e5'],
    sunset: ['#190b10', '#2e1520', '#663047', '#ea580c', '#db2777'],
    aurora: ['#07131a', '#102630', '#245363', '#0d9488', '#7c3aed'],
    neon: ['#08080f', '#12121f', '#2e2e55', '#c026d3', '#0891b2'],
    forest: ['#0a120a', '#162416', '#2f4d2f', '#15803d', '#166534'],
    coffee: ['#140e0b', '#261b15', '#513a2d', '#b45309', '#92400e'],
    rose: ['#170a12', '#2b1422', '#5e2b4a', '#e11d48', '#c026d3'],
    arctic: ['#0a141c', '#152733', '#305064', '#0284c7', '#0d9488'],
    lava: ['#140805', '#2a120b', '#632a19', '#ea580c', '#dc2626'],
    plum: ['#140a17', '#26152c', '#522e5e', '#9333ea', '#be185d'],
    teal: ['#041415', '#0b2a2c', '#1a5a5e', '#0f766e', '#0369a1'],
    carbon: ['#000000', '#0f0f0f', '#2a2a2a', '#e11d48', '#ea580c'],
    steel: ['#0d1117', '#161b22', '#30363d', '#1f6feb', '#238636'],
};

export const themeCss = (name?: string) => {
    const theme = name && THEMES[name];
    if (!theme) return '';
    const [bg, surface, border, a, b] = theme;
    return `body.theme--dark{--general-main-1:${bg} !important;--general-main-2:${bg} !important;--general-section-1:${surface} !important;--border-normal:${border} !important}
body :is(.pro .on,.pro h2,.an button.on,.mt button.on,.mt button.go,.animation__run-button,.animation__stop-button){background:linear-gradient(135deg,${a},${b}) !important;color:#fff}
body .dc-tabs__active{border-bottom-color:${a} !important}`;
};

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
`;

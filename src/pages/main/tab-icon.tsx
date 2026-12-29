const PATHS: Record<string, string> = {
    'Free Bots': 'M4 10h16v11H4zM3 6h18v4H3zM12 6v15',
    'Pro Tools': 'M14 6a5 5 0 0 0-6 7l-5 5 3 3 5-5a5 5 0 0 0 7-6l-3 3-3-1-1-3z',
    Analysis: 'M4 4v16h16M8 16v-4M12 16V8M16 16v-6',
    'Bulk Trader': 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17l9 5 9-5',
    'Trading Plan': 'M5 4h14v17H5zM9 2v4M15 2v4M9 12l2 2 4-4',
    'Manual Trade': 'M7 17L17 7M9 7h8v8M5 21h14',
};

const TabIcon = ({ name }: { name: string }) => (
    <svg aria-hidden='true' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' style={{ marginRight: '0.6rem', verticalAlign: 'middle' }}>
        <path d={PATHS[name]} />
    </svg>
);

export default TabIcon;

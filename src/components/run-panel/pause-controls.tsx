import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useStore } from '@/hooks/useStore';

const style = {
    flex: 1,
    padding: '1.2rem',
    borderRadius: '1.4rem',
    border: '1px solid var(--border-normal)',
    background: 'var(--general-section-1)',
    color: 'inherit',
    fontWeight: 700,
    cursor: 'pointer',
};

export const ExecutionToggle = () => {
    const [fast, setFast] = useState(() => localStorage.getItem('pp_execution') === 'fast');
    return (
        <button
            type='button'
            role='switch'
            aria-checked={fast}
            style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', flexShrink: 0, padding: '0.6rem 1rem', borderRadius: '1.4rem', border: '1px solid var(--border-normal)', background: 'var(--general-section-1)', color: 'var(--text-general)', cursor: 'pointer' }}
            onClick={() => {
                localStorage.setItem('pp_execution', fast ? 'normal' : 'fast');
                setFast(!fast);
            }}
        >
            <span style={{ textAlign: 'left', lineHeight: 1.2 }}>
                Execution
                <br />
                <strong>{fast ? 'FAST' : 'NORMAL'}</strong>
            </span>
            <span style={{ width: '4.4rem', padding: '0.3rem', borderRadius: '2rem', background: fast ? '#0f9d6e' : '#555', display: 'flex', justifyContent: fast ? 'flex-end' : 'flex-start' }}>
                <span style={{ width: '1.8rem', height: '1.8rem', borderRadius: '50%', background: '#fff' }} />
            </span>
        </button>
    );
};

const PauseControls = observer(({ is_clear_disabled, onClear, show_execution }: { show_execution?: boolean; is_clear_disabled: boolean; onClear: () => void }) => {
    const { run_panel } = useStore();
    const [, refresh] = useState(0);
    const paused = !!(window as any).ppPaused && run_panel.is_running;

    return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.8rem', width: '100%', marginBottom: '0.8rem' }}>
            <label style={{ flexBasis: '100%', display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
                Daily loss limit
                <input
                    type='number'
                    min='0'
                    placeholder='Off'
                    defaultValue={localStorage.getItem('pp_limit') || ''}
                    onChange={e => localStorage.setItem('pp_limit', e.target.value)}
                    style={{ ...style, width: '8rem', minWidth: 0 }}
                />
                <input
                    type='checkbox'
                    defaultChecked={localStorage.getItem('pp_sound') !== 'off'}
                    onChange={e => localStorage.setItem('pp_sound', e.target.checked ? 'on' : 'off')}
                />
                Sound
            </label>
            {show_execution && <ExecutionToggle />}
            <button
                style={style}
                disabled={!run_panel.is_running}
                onClick={() => {
                    (window as any).ppPaused = !paused;
                    refresh(n => n + 1);
                }}
            >
                {paused ? 'Resume' : 'Pause'}
            </button>
            <button style={style} disabled={is_clear_disabled} onClick={onClear}>
                Reset
            </button>
        </div>
    );
});

export default PauseControls;

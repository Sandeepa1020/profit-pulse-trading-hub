import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useStore } from '@/hooks/useStore';

const style = { flex: 1, padding: '1rem', borderRadius: '1.2rem', border: '1px solid #f5b301', background: 'transparent', color: 'inherit', fontWeight: 700 };

const PauseControls = observer(({ is_clear_disabled, onClear }: { is_clear_disabled: boolean; onClear: () => void }) => {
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

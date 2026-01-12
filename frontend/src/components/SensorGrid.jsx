import React from 'react';

export function SensorGrid({ data }) {
    if (!data) return null;

    const sensors = Object.keys(data).filter(k => k.startsWith('sensor_')).sort((a, b) => {
        return parseInt(a.split('_')[1]) - parseInt(b.split('_')[1]);
    });

    const settings = Object.keys(data).filter(k => k.startsWith('op_setting_')).sort();

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="glass-panel glow-border p-6 rounded-2xl">
                <h4 className="text-xs font-bold text-trading-accent uppercase tracking-wider mb-4 border-b border-trading-border/50 pb-2">Operational Settings</h4>
                <div className="grid grid-cols-3 gap-3">
                    {settings.map(key => (
                        <div key={key} className="bg-white/[0.03] border border-white/[0.05] rounded-xl p-3 hover:bg-white/[0.06] hover:border-trading-accent/30 transition-all duration-300 group">
                            <div className="text-[10px] text-trading-textDim mb-1 uppercase group-hover:text-trading-accent transition-colors">{key.replace('op_', '')}</div>
                            <div className="text-white font-mono text-sm font-bold text-glow-subtle">{data[key].toFixed(4)}</div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="glass-panel glow-border p-6 rounded-2xl md:col-span-1">
                <h4 className="text-xs font-bold text-trading-accent uppercase tracking-wider mb-4 border-b border-trading-border/50 pb-2">Sensor Readings</h4>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {sensors.map(key => (
                        <div key={key} className="bg-white/[0.03] border border-white/[0.05] rounded-xl p-2.5 hover:bg-white/[0.06] hover:border-trading-accent/30 transition-all duration-300 group hover:shadow-purple-glow hover:-translate-y-0.5">
                            <div className="text-[9px] text-trading-textDim mb-1 uppercase truncate group-hover:text-trading-accent transition-colors" title={key}>{key.replace('_', ' ')}</div>
                            <div className="text-white font-mono text-xs font-bold">{data[key].toFixed(2)}</div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

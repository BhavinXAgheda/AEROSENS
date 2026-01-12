import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const STATUS_COLORS = {
    ok: '#10b981',
    warning: '#f59e0b',
    critical: '#ef4444'
};

const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        return (
            <div className="bg-black/80 backdrop-blur-md border border-white/10 rounded-xl px-3 py-2 shadow-glow">
                <p className="text-xs font-bold text-white">{data.label}</p>
                <p className="text-xs text-trading-textDim">{data.count} engines</p>
            </div>
        );
    }
    return null;
};

export function MaintenanceChart({ statusCounts }) {
    if (!statusCounts) {
        return (
            <div className="glass-panel glow-border rounded-2xl p-5 h-[250px] flex items-center justify-center">
                <span className="text-trading-textDim text-sm animate-pulse">Loading data...</span>
            </div>
        );
    }

    const chartData = [
        { status: 'ok', label: 'OK', count: statusCounts.ok || 0 },
        { status: 'warning', label: 'Warning', count: statusCounts.warning || 0 },
        { status: 'critical', label: 'Critical', count: statusCounts.critical || 0 }
    ];

    return (
        <div className="glass-panel glow-border rounded-2xl p-5 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-trading-accent/5 to-transparent pointer-events-none" />
            <h3 className="text-xs font-bold text-trading-textDim uppercase tracking-wider mb-4 text-glow-subtle relative z-10">
                Maintenance Status
            </h3>
            <div className="h-[200px] relative z-10">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
                        <defs>
                            <linearGradient id="grad-ok" x1="0" y1="0" x2="1" y2="0">
                                <stop offset="0%" stopColor="#10b981" stopOpacity={0.6} />
                                <stop offset="100%" stopColor="#34d399" stopOpacity={1} />
                            </linearGradient>
                            <linearGradient id="grad-warning" x1="0" y1="0" x2="1" y2="0">
                                <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.6} />
                                <stop offset="100%" stopColor="#fbbf24" stopOpacity={1} />
                            </linearGradient>
                            <linearGradient id="grad-critical" x1="0" y1="0" x2="1" y2="0">
                                <stop offset="0%" stopColor="#ef4444" stopOpacity={0.6} />
                                <stop offset="100%" stopColor="#f87171" stopOpacity={1} />
                            </linearGradient>
                            <filter id="glow-bar" height="130%">
                                <feGaussianBlur in="SourceAlpha" stdDeviation="2" result="blur" />
                                <feOffset in="blur" dx="0" dy="0" result="offsetBlur" />
                                <feFlood floodColor="white" floodOpacity="0.2" result="offsetColor" />
                                <feComposite in="offsetColor" in2="offsetBlur" operator="in" result="offsetBlur" />
                                <feMerge>
                                    <feMergeNode in="offsetBlur" />
                                    <feMergeNode in="SourceGraphic" />
                                </feMerge>
                            </filter>
                        </defs>
                        <XAxis type="number" hide />
                        <YAxis
                            type="category"
                            dataKey="label"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#9ca3af', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                            width={60}
                        />
                        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(165, 122, 255, 0.1)', radius: 4 }} />
                        <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={24} animationDuration={800}>
                            {chartData.map((entry) => (
                                <Cell
                                    key={entry.status}
                                    fill={`url(#grad-${entry.status})`}
                                    style={{ filter: `drop-shadow(0 0 4px ${STATUS_COLORS[entry.status]}80)` }}
                                />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
            <div className="flex justify-around mt-4 relative z-10">
                {chartData.map(d => (
                    <div key={d.status} className="text-center group cursor-default">
                        <div className="text-2xl font-mono font-bold transition-transform group-hover:scale-110 duration-300" style={{ color: STATUS_COLORS[d.status], textShadow: `0 0 10px ${STATUS_COLORS[d.status]}40` }}>
                            {d.count}
                        </div>
                        <div className="text-[10px] text-trading-textDim uppercase font-medium">{d.label}</div>
                    </div>
                ))}
            </div>
        </div>
    );
}

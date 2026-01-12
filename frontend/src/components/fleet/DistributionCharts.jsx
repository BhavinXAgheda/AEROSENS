import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

const HEALTH_COLORS = {
    '0-20': '#ef4444',    // Red - Critical
    '20-40': '#f97316',   // Orange - Poor
    '40-60': '#eab308',   // Yellow - Fair
    '60-80': '#22c55e',   // Green - Good
    '80-100': '#10b981',  // Emerald - Excellent
};

const RUL_COLORS = {
    '0-50': '#ef4444',
    '50-100': '#f97316',
    '100-150': '#eab308',
    '150-200': '#22c55e',
    '200+': '#10b981',
};

// Map ranges to safe ID strings for gradients
const toId = (str) => str.replace(/[^a-zA-Z0-9]/g, '-');

const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        return (
            <div className="bg-black/80 backdrop-blur-md border border-white/10 rounded-xl px-4 py-3 shadow-glow">
                <p className="text-xs font-bold text-white mb-1">{data.range}</p>
                <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: data.fill }}></span>
                    <p className="text-xs text-trading-textDim">{data.count} engines</p>
                </div>
            </div>
        );
    }
    return null;
};

const GradientDefs = ({ colors, prefix }) => (
    <defs>
        {Object.entries(colors).map(([key, color]) => (
            <linearGradient key={key} id={`${prefix}-grad-${toId(key)}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.8} />
                <stop offset="50%" stopColor={color} stopOpacity={1} />
                <stop offset="100%" stopColor={color} stopOpacity={0.6} />
            </linearGradient>
        ))}
        <filter id={`${prefix}-glow`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
    </defs>
);

export function HealthDistribution({ data }) {
    if (!data || data.length === 0) {
        return (
            <div className="glass-panel glow-border rounded-2xl p-5 h-[250px] flex items-center justify-center">
                <span className="text-trading-textDim text-sm animate-pulse">Loading...</span>
            </div>
        );
    }

    // Filter out zero-count entries for cleaner chart
    const chartData = data.filter(d => d.count > 0);

    return (
        <div className="glass-panel glow-border rounded-2xl p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-trading-accent/5 rounded-full blur-2xl pointer-events-none -translate-y-1/2 translate-x-1/2" />
            <h3 className="text-xs font-bold text-trading-textDim uppercase tracking-wider mb-4 text-glow-subtle relative z-10">
                Health Distribution
            </h3>
            <div className="h-[200px] relative z-10">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <GradientDefs colors={HEALTH_COLORS} prefix="health" />
                        <Pie
                            data={chartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={80}
                            paddingAngle={4}
                            dataKey="count"
                            nameKey="range"
                            style={{ filter: 'drop-shadow(0 0 5px rgba(0,0,0,0.5))' }}
                            stroke="none"
                        >
                            {chartData.map((entry) => (
                                <Cell
                                    key={entry.range}
                                    fill={`url(#health-grad-${toId(entry.range)})`}
                                    stroke="rgba(255,255,255,0.1)"
                                    strokeWidth={1}
                                />
                            ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-2 justify-center mt-2 relative z-10">
                {data.map(d => d.count > 0 && (
                    <div key={d.range} className="flex items-center gap-1.5 text-[10px]">
                        <div
                            className="w-2 h-2 rounded-full shadow-[0_0_5px_currentColor]"
                            style={{ backgroundColor: HEALTH_COLORS[d.range] }}
                        />
                        <span className="text-trading-textDim">{d.range}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

export function RULDistribution({ data }) {
    if (!data || data.length === 0) {
        return (
            <div className="glass-panel glow-border rounded-2xl p-5 h-[250px] flex items-center justify-center">
                <span className="text-trading-textDim text-sm animate-pulse">Loading...</span>
            </div>
        );
    }

    const chartData = data.filter(d => d.count > 0);

    return (
        <div className="glass-panel glow-border rounded-2xl p-5 relative overflow-hidden">
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-trading-accent/5 rounded-full blur-2xl pointer-events-none translate-y-1/2 -translate-x-1/2" />
            <h3 className="text-xs font-bold text-trading-textDim uppercase tracking-wider mb-4 text-glow-subtle relative z-10">
                RUL Distribution
            </h3>
            <div className="h-[200px] relative z-10">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <GradientDefs colors={RUL_COLORS} prefix="rul" />
                        <Pie
                            data={chartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={80}
                            paddingAngle={4}
                            dataKey="count"
                            nameKey="range"
                            style={{ filter: 'drop-shadow(0 0 5px rgba(0,0,0,0.5))' }}
                            stroke="none"
                        >
                            {chartData.map((entry) => (
                                <Cell
                                    key={entry.range}
                                    fill={`url(#rul-grad-${toId(entry.range)})`}
                                    stroke="rgba(255,255,255,0.1)"
                                    strokeWidth={1}
                                />
                            ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-2 justify-center mt-2 relative z-10">
                {data.map(d => d.count > 0 && (
                    <div key={d.range} className="flex items-center gap-1.5 text-[10px]">
                        <div
                            className="w-2 h-2 rounded-full shadow-[0_0_5px_currentColor]"
                            style={{ backgroundColor: RUL_COLORS[d.range] }}
                        />
                        <span className="text-trading-textDim">{d.range}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

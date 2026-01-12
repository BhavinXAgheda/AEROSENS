import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';

// Custom Tooltip for dark mode
const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-black/80 backdrop-blur-md border border-trading-accent/30 p-3 rounded-xl shadow-glow">
                <p className="text-trading-textDim text-xs font-mono mb-2">Cycle: {label}</p>
                {payload.map((entry, index) => (
                    <div key={index} className="flex items-center gap-2 mb-1 last:mb-0">
                        <span className="w-2 h-2 rounded-full shadow-[0_0_5px_currentColor]" style={{ backgroundColor: entry.color, color: entry.color }}></span>
                        <span className="text-white font-mono text-sm font-bold">
                            {entry.name}: {Number(entry.value).toFixed(2)}
                        </span>
                    </div>
                ))}
            </div>
        );
    }
    return null;
};

export function RulChart({ data }) {
    return (
        <div className="h-full w-full">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                        <linearGradient id="colorRul" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#a57aff" stopOpacity={0.6} />
                            <stop offset="95%" stopColor="#a57aff" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorBound" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#c4a6ff" stopOpacity={0.15} />
                            <stop offset="95%" stopColor="#c4a6ff" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(165, 122, 255, 0.1)" vertical={false} />
                    <XAxis
                        dataKey="cycle"
                        stroke="#6b7280"
                        tick={{ fill: '#9ca3af', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                        tickLine={false}
                        axisLine={false}
                    />
                    <YAxis
                        stroke="#6b7280"
                        tick={{ fill: '#9ca3af', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                        tickLine={false}
                        axisLine={false}
                        domain={[0, 'auto']}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(165, 122, 255, 0.4)', strokeWidth: 1, strokeDasharray: '4 4' }} />

                    <Area
                        type="monotone"
                        dataKey="rul_upper"
                        stroke="none"
                        fill="url(#colorBound)"
                        fillOpacity={1}
                        name="Upper Bound"
                    />
                    <Area
                        type="monotone"
                        dataKey="rul_lower"
                        stroke="none"
                        fill="url(#colorBound)"
                        fillOpacity={1}
                        name="Lower Bound"
                    />
                    <Area
                        type="monotone"
                        dataKey="rul"
                        stroke="#a57aff"
                        strokeWidth={2}
                        fill="url(#colorRul)"
                        name="Predicted RUL"
                        isAnimationActive={false} // smoother updates
                        style={{ filter: 'drop-shadow(0 0 8px rgba(165, 122, 255, 0.4))' }}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}

export function SensorChart({ data, activeSensors }) {
    const colors = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899"];

    return (
        <div className="h-full w-full">
            <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis
                        dataKey="cycle"
                        stroke="#6b7280"
                        tick={{ fill: '#9ca3af', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                        tickLine={false}
                        axisLine={false}
                    />
                    <YAxis
                        stroke="#6b7280"
                        tick={{ fill: '#9ca3af', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                        tickLine={false}
                        axisLine={false}
                        domain={['auto', 'auto']}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.2)', strokeWidth: 1 }} />
                    <Legend iconType="circle" />
                    {activeSensors.map((sensor, idx) => (
                        <Line
                            key={sensor}
                            type="monotone"
                            dataKey={`sensors.${sensor}`}
                            name={sensor}
                            stroke={colors[idx % colors.length]}
                            strokeWidth={2}
                            dot={false}
                            isAnimationActive={false}
                            style={{ filter: `drop-shadow(0 0 4px ${colors[idx % colors.length]})` }}
                        />
                    ))}
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}

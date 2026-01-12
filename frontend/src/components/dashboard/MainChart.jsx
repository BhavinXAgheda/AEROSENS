import React from 'react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { Maximize2, MoreHorizontal } from 'lucide-react';

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-black/80 backdrop-blur-md border border-trading-accent/30 p-3 rounded-xl shadow-glow">
                <p className="text-trading-textDim text-xs font-mono mb-1">Cycle: {label}</p>
                {payload.map((entry, index) => (
                    <div key={index} className="flex items-center gap-2 text-xs font-medium font-mono">
                        <span
                            className="w-2 h-2 rounded-full shadow-[0_0_8px_currentColor]"
                            style={{ backgroundColor: entry.color, color: entry.color }}
                        />
                        <span className="text-white/90">{entry.name}:</span>
                        <span className="text-white font-bold">{Number(entry.value).toFixed(2)}</span>
                    </div>
                ))}
            </div>
        );
    }
    return null;
};

export function MainChart({ data, unitId }) {
    if (!data || data.length === 0) {
        return (
            <div className="glass-panel p-6 rounded-2xl h-[400px] flex items-center justify-center text-trading-textDim">
                No data available for chart.
            </div>
        );
    }

    return (
        <div className="glass-panel glow-border p-6 rounded-2xl mb-8 relative group">
            <div className="absolute inset-0 bg-gradient-to-t from-trading-accent/5 to-transparent opacity-50 pointer-events-none" />

            {/* Header */}
            <div className="flex justify-between items-center mb-6 relative z-10">
                <div>
                    <h2 className="text-lg font-bold text-white text-glow">RUL Trajectory Analysis</h2>
                    <p className="text-xs text-white/50 font-medium">Unit {unitId} • Real-time Prediction Stream</p>
                </div>

                {/* Controls */}
                <div className="flex items-center gap-3">
                    <div className="flex bg-white/5 border border-white/10 rounded-lg p-0.5">
                        <button className="px-3 py-1 text-xs font-bold text-white bg-trading-accent/20 rounded-md shadow-purple-glow animate-pulse-slow">Live</button>
                        <button className="px-3 py-1 text-xs font-medium text-white/50 hover:text-white transition-colors hover:bg-white/5 rounded-md">1H</button>
                        <button className="px-3 py-1 text-xs font-medium text-white/50 hover:text-white transition-colors hover:bg-white/5 rounded-md">4H</button>
                    </div>
                    <button className="p-2 text-white/50 hover:text-white rounded-lg hover:bg-white/10 transition-colors hover:shadow-purple-glow">
                        <Maximize2 size={16} />
                    </button>
                    <button className="p-2 text-white/50 hover:text-white rounded-lg hover:bg-white/10 transition-colors hover:shadow-purple-glow">
                        <MoreHorizontal size={16} />
                    </button>
                </div>
            </div>

            {/* Chart */}
            <div className="h-[400px] w-full relative z-10">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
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
                            tick={{ fontSize: 10, fontFamily: 'JetBrains Mono', fill: '#9ca3af' }}
                            tickLine={false}
                            axisLine={false}
                            minTickGap={30}
                        />

                        <YAxis
                            stroke="#6b7280"
                            tick={{ fontSize: 10, fontFamily: 'JetBrains Mono', fill: '#9ca3af' }}
                            tickLine={false}
                            axisLine={false}
                            domain={[0, 'auto']}
                        />

                        <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(165, 122, 255, 0.4)', strokeWidth: 1, strokeDasharray: '4 4' }} />

                        <Area
                            type="monotone"
                            dataKey="rul_upper"
                            stroke="transparent"
                            fill="url(#colorBound)"
                            name="Upper CI"
                        />
                        <Area
                            type="monotone"
                            dataKey="rul_lower"
                            stroke="transparent"
                            fill="transparent"
                            name="Lower CI"
                        />

                        <Area
                            type="monotone"
                            dataKey="rul"
                            stroke="#a57aff"
                            strokeWidth={3}
                            fill="url(#colorRul)"
                            name="RUL Prediction"
                            animationDuration={500}
                            style={{ filter: 'drop-shadow(0 0 10px rgba(165, 122, 255, 0.4))' }}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}

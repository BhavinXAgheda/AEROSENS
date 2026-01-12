import React from 'react';
import { Activity, Cpu, Gauge, AlertTriangle, TrendingDown } from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer, LineChart, Line } from 'recharts';
import clsx from 'clsx';

// Tiny Sparkline Component for Cards
const Sparkline = ({ data, color, type = "area" }) => {
    // Generate dummy data if none provided for visual consistency
    const chartData = data && data.length > 0
        ? data
        : Array.from({ length: 20 }, (_, i) => ({ value: 50 + Math.random() * 20 }));

    return (
        <div className="h-[40px] w-full mt-2 opacity-50">
            <ResponsiveContainer width="100%" height="100%">
                {type === "area" ? (
                    <AreaChart data={chartData}>
                        <defs>
                            <linearGradient id={`grad-${color}`} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={color} stopOpacity={0.4} />
                                <stop offset="100%" stopColor={color} stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <Area
                            type="monotone"
                            dataKey={data && data.length > 0 && data[0].rul ? "rul" : "value"}
                            stroke={color}
                            fill={`url(#grad-${color})`}
                            strokeWidth={2}
                        />
                    </AreaChart>
                ) : (
                    <LineChart data={chartData}>
                        <Line
                            type="monotone"
                            dataKey="value"
                            stroke={color}
                            strokeWidth={2}
                            dot={false}
                        />
                    </LineChart>
                )}
            </ResponsiveContainer>
        </div>
    );
};

const HeroCard = ({ title, value, unit, subtext, icon: Icon, span = 1, color = "#8b5cf6", history = [] }) => {
    return (
        <div
            className={clsx(
                "glass-panel rounded-2xl p-6 relative overflow-hidden group hover:translate-y-[-4px] transition-transform duration-300",
                span === 2 ? "col-span-1 md:col-span-2" : "col-span-1"
            )}
            style={{
                background: `linear-gradient(135deg, ${color}0D 0%, rgba(26, 27, 35, 0.7) 100%)`,
                borderColor: `${color}33`
            }}
        >
            {/* Glow Effect */}
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-gradient-to-br from-white/10 to-transparent rounded-full blur-2xl opacity-0 group-hover:opacity-20 transition-opacity" />

            <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-bold text-trading-textDim uppercase tracking-wider">{title}</span>
                {Icon && <Icon size={18} className="text-trading-textDim group-hover:text-trading-text transition-colors" />}
            </div>

            <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl md:text-5xl font-mono font-bold text-trading-text tracking-tighter">
                    {typeof value === 'number' ? value.toFixed(unit ? 1 : 0) : value}
                </span>
                {unit && <span className="text-xs font-bold text-trading-textDim">{unit}</span>}
            </div>

            {subtext && (
                <div className="mt-2 text-xs font-medium text-trading-textDim flex items-center gap-1">
                    {subtext}
                </div>
            )}

            {/* Micro Chart */}
            <div className="absolute bottom-0 left-0 right-0 h-[60px] pointer-events-none">
                <Sparkline data={history} color={color} />
            </div>
        </div>
    );
};

export function HeroGrid({ rul, cycle, healthScore, activeEngines, history }) {
    // Determine status color
    let statusColor = "#10b981"; // Green
    if (rul < 50) statusColor = "#ef4444"; // Red
    else if (rul < 100) statusColor = "#f59e0b"; // Yellow

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <HeroCard
                title="Remaining Useful Life"
                value={rul}
                unit="CYCLES"
                span={2}
                history={history}
                subtext={
                    <span className={clsx(
                        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
                        rul < 50 ? "bg-trading-danger/20 text-trading-danger" : "bg-trading-success/20 text-trading-success"
                    )}>
                        {rul < 50 ? <AlertTriangle size={10} /> : <Activity size={10} />}
                        {rul < 50 ? "Critical Condition" : "Stable Operation"}
                    </span>
                }
                color={statusColor}
            />

            <HeroCard
                title="Current Cycle"
                value={cycle}
                icon={Activity}
                color="#60a5fa" // Blue
            />

            <HeroCard
                title="Health Score"
                value={healthScore}
                unit="%"
                icon={Gauge}
                color={healthScore > 80 ? "#10b981" : "#f59e0b"}
            />

            {/* 
            <HeroCard 
                title="Active Engines" 
                value={activeEngines || 0} 
                icon={Cpu} 
                color="#a78bfa" 
            /> 
            */}
        </div>
    );
}

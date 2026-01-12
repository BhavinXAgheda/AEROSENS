import React from 'react';
import { Activity, Heart, Clock, AlertTriangle, TrendingDown, Gauge, X } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import clsx from 'clsx';

const MetricCard = ({ label, value, unit, icon: Icon, color }) => (
    <div className="bg-white/[0.03] backdrop-blur-sm rounded-xl p-3 border border-white/[0.05] hover:border-trading-accent/30 transition-colors">
        <div className="flex justify-between items-start mb-1">
            <span className="text-[10px] font-bold text-white/40 uppercase">{label}</span>
            {Icon && <Icon size={14} className={color || "text-white/40"} />}
        </div>
        <div className="flex items-baseline gap-1">
            <span className={clsx("text-lg font-mono font-bold", color || "text-white/90")}>
                {typeof value === 'number' ? value.toFixed(1) : value}
            </span>
            {unit && <span className="text-[10px] text-white/40">{unit}</span>}
        </div>
    </div>
);

const StatusBadge = ({ status }) => {
    const config = {
        ok: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', label: 'Operational' },
        warning: { bg: 'bg-amber-500/10', text: 'text-amber-400', label: 'Maintenance' },
        critical: { bg: 'bg-red-500/10', text: 'text-red-400', label: 'Critical' }
    };
    const c = config[status] || config.ok;

    return (
        <div className={clsx("px-3 py-1.5 rounded-full text-xs font-bold", c.bg, c.text)}>
            {c.label}
        </div>
    );
};

export function InsightsPanel({ engine, history, onClose }) {
    if (!engine) {
        return (
            <div className="glass-panel rounded-2xl p-6 h-full flex flex-col items-center justify-center text-center">
                <Activity size={48} className="text-trading-textDim/30 mb-4" />
                <p className="text-sm text-trading-textDim">Select an engine from the fleet table to view detailed insights</p>
            </div>
        );
    }

    // Prepare RUL history for chart
    const rulHistory = (history || []).slice(-30).map((h, i) => ({
        cycle: h.cycle || i,
        rul: h.rul,
        health: h.health_score || (h.rul / 150) * 100
    }));

    return (
        <div className="glass-panel glow-border rounded-2xl p-5 h-full flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex justify-between items-start mb-4">
                <div>
                    <h3 className="text-xl font-bold text-white font-mono text-glow">
                        UNIT-{String(engine.unit_id || engine.id).padStart(3, '0')}
                    </h3>
                    <p className="text-xs text-white/50">Cycle: {engine.cycle}</p>
                </div>
                <div className="flex items-center gap-2">
                    <StatusBadge status={engine.maintenance_status} />
                    {onClose && (
                        <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-full transition-colors">
                            <X size={16} className="text-white/70 hover:text-white" />
                        </button>
                    )}
                </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 gap-3 mb-4">
                <MetricCard
                    label="Health Score"
                    value={engine.health_score}
                    unit="%"
                    icon={Heart}
                    color={engine.health_score >= 70 ? "text-trading-success" : engine.health_score >= 50 ? "text-trading-warning" : "text-trading-danger"}
                />
                <MetricCard
                    label="RUL"
                    value={engine.rul}
                    unit="cycles"
                    icon={Clock}
                    color={engine.rul >= 80 ? "text-trading-success" : engine.rul >= 40 ? "text-trading-warning" : "text-trading-danger"}
                />
                <MetricCard
                    label="Anomaly Score"
                    value={engine.anomaly_score}
                    icon={AlertTriangle}
                    color={engine.anomaly_score > 0.5 ? "text-trading-danger" : "text-white/50"}
                />
                <MetricCard
                    label="Degradation"
                    value={engine.degradation_rate}
                    unit="/cycle"
                    icon={TrendingDown}
                    color="text-blue-400"
                />
            </div>

            {/* RUL Trend Chart */}
            {rulHistory.length > 0 && (
                <div className="flex-1 min-h-[120px] bg-white/[0.02] rounded-xl p-2 border border-white/[0.05]">
                    <h4 className="text-[10px] font-bold text-white/50 uppercase mb-2">RUL Trend</h4>
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={rulHistory}>
                            <defs>
                                <linearGradient id="rulGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#a57aff" stopOpacity={0.3} />
                                    <stop offset="100%" stopColor="#a57aff" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <XAxis
                                dataKey="cycle"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#6b7280', fontSize: 10 }}
                            />
                            <YAxis
                                hide
                                domain={['auto', 'auto']}
                            />
                            <Tooltip
                                contentStyle={{
                                    background: 'rgba(0,0,0,0.8)',
                                    backdropFilter: 'blur(8px)',
                                    border: '1px solid rgba(255,255,255,0.1)',
                                    borderRadius: '8px',
                                    padding: '8px'
                                }}
                                labelStyle={{ color: '#9ca3af', fontSize: 10 }}
                                itemStyle={{ color: '#f3f4f6', fontSize: 11 }}
                            />
                            <Area
                                type="monotone"
                                dataKey="rul"
                                stroke="#a57aff"
                                fill="url(#rulGrad)"
                                strokeWidth={2}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            )}

            {/* Key Sensors */}
            {engine.sensors && (
                <div className="mt-4 pt-4 border-t border-white/10">
                    <h4 className="text-[10px] font-bold text-white/40 uppercase mb-2">Key Sensors</h4>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                        {['sensor_2', 'sensor_3', 'sensor_4', 'sensor_11', 'sensor_12', 'sensor_15'].map(key => (
                            <div key={key} className="bg-white/5 rounded px-2 py-1 border border-white/5">
                                <span className="text-white/40 text-[10px]">{key.replace('sensor_', 'S')}</span>
                                <span className="block font-mono text-white/90">{engine.sensors[key]?.toFixed(2) || '—'}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

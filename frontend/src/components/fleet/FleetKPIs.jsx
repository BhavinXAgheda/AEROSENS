import React from 'react';
import { Activity, Heart, Clock, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import clsx from 'clsx';

const KPICard = ({ title, value, unit, icon: Icon, color, subtitle }) => (
    <div className="glass-card p-5 relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-trading-accent/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

        <div className="flex justify-between items-start mb-3 relative z-10">
            <span className="text-xs font-bold text-trading-textDim uppercase tracking-wider">{title}</span>
            {Icon && <Icon size={18} className={clsx("transition-colors duration-300", color || "text-trading-textDim", "group-hover:text-white group-hover:drop-shadow-[0_0_8px_rgba(165,122,255,0.5)]")} />}
        </div>

        <div className="flex items-baseline gap-2 relative z-10">
            <span className={clsx("text-3xl font-mono font-bold tracking-tight text-glow-subtle transition-all duration-300 group-hover:scale-105 origin-left", color || "text-trading-text")}>
                {typeof value === 'number' ? value.toLocaleString() : value}
            </span>
            {unit && <span className="text-xs font-bold text-trading-textDim">{unit}</span>}
        </div>

        {subtitle && (
            <div className="mt-2 text-xs text-trading-textDim relative z-10">{subtitle}</div>
        )}
    </div>
);

const StatusBadge = ({ count, status, color }) => (
    <div className={clsx(
        "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold shadow-glow-sm transition-all duration-300 hover:shadow-glow-md hover:scale-105 cursor-default",
        color
    )}>
        {status === 'ok' && <CheckCircle size={12} className="text-emerald-400 drop-shadow-[0_0_5px_rgba(52,211,153,0.5)]" />}
        {status === 'warning' && <AlertTriangle size={12} className="text-amber-400 drop-shadow-[0_0_5px_rgba(251,191,36,0.5)]" />}
        {status === 'critical' && <XCircle size={12} className="text-red-400 drop-shadow-[0_0_5px_rgba(248,113,113,0.5)]" />}
        <span className="text-white/90">{count}</span>
    </div>
);

export function FleetKPIs({ data }) {
    if (!data) {
        return (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map(i => (
                    <div key={i} className="glass-panel p-5 rounded-2xl animate-pulse">
                        <div className="h-4 bg-white/5 rounded w-1/2 mb-3"></div>
                        <div className="h-8 bg-white/5 rounded w-3/4"></div>
                    </div>
                ))}
            </div>
        );
    }

    const { total_engines, avg_health, avg_rul, status_counts } = data;

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <KPICard
                    title="Total Engines"
                    value={total_engines}
                    unit="ACTIVE"
                    icon={Activity}
                    color="text-trading-accent"
                />
                <KPICard
                    title="Avg Health"
                    value={avg_health?.toFixed(1)}
                    unit="%"
                    icon={Heart}
                    color={avg_health >= 70 ? "text-trading-success" : avg_health >= 50 ? "text-trading-warning" : "text-trading-danger"}
                />
                <KPICard
                    title="Avg RUL"
                    value={avg_rul?.toFixed(0)}
                    unit="CYCLES"
                    icon={Clock}
                    color="text-blue-400"
                />
                <div className="glass-card p-5 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-trading-accent/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                    <span className="text-xs font-bold text-white/50 uppercase tracking-wider block mb-3 relative z-10">
                        Maintenance Status
                    </span>
                    <div className="flex flex-wrap gap-2 relative z-10">
                        <StatusBadge count={status_counts?.ok || 0} status="ok" color="bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20" />
                        <StatusBadge count={status_counts?.warning || 0} status="warning" color="bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/20" />
                        <StatusBadge count={status_counts?.critical || 0} status="critical" color="bg-red-500/10 border border-red-500/20 hover:bg-red-500/20" />
                    </div>
                </div>
            </div>
        </div>
    );
}

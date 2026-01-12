import React, { useState } from 'react';
import { Search, Filter, AlertTriangle, CheckCircle, XCircle, ChevronRight, Activity } from 'lucide-react';
import clsx from 'clsx';

const StatusIcon = ({ status }) => {
    if (status === 'ok') return <CheckCircle size={14} className="text-emerald-400 drop-shadow-[0_0_5px_rgba(52,211,153,0.5)]" />;
    if (status === 'warning') return <AlertTriangle size={14} className="text-amber-400 drop-shadow-[0_0_5px_rgba(251,191,36,0.5)]" />;
    if (status === 'critical') return <XCircle size={14} className="text-red-400 drop-shadow-[0_0_5px_rgba(248,113,113,0.5)]" />;
    return <Activity size={14} className="text-trading-textDim" />;
};

const StatusBadge = ({ status }) => {
    const colors = {
        ok: 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]',
        warning: 'bg-amber-500/10 text-amber-300 border border-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.1)]',
        critical: 'bg-red-500/10 text-red-300 border border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.1)]'
    };
    return (
        <span className={clsx(
            "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
            colors[status] || 'bg-white/5 text-trading-textDim border border-white/10'
        )}>
            {status}
        </span>
    );
};

const HealthBar = ({ health }) => (
    <div className="w-full max-w-[100px]">
        <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden backdrop-blur-sm border border-white/5">
            <div
                className={clsx("h-full rounded-full transition-all duration-500 relative",
                    health >= 70 ? "bg-emerald-500" :
                        health >= 50 ? "bg-amber-500" : "bg-red-500"
                )}
                style={{ width: `${Math.min(100, health)}%`, boxShadow: '0 0 10px currentColor' }}
            >
                <div className="absolute inset-0 bg-white/20 animate-shimmer-bg" />
            </div>
        </div>
        <span className="text-[10px] text-trading-textDim mt-1 block font-mono">{health?.toFixed(1)}%</span>
    </div>
);

export function EngineFleetTable({ engines, selectedEngine, onSelectEngine, loading }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    // Filter engines
    const filteredEngines = (engines || []).filter(engine => {
        const matchesSearch = engine.id.toString().includes(searchTerm);
        const matchesStatus = statusFilter === 'all' || engine.maintenance_status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    if (loading) {
        return (
            <div className="glass-panel rounded-2xl p-6 h-full flex items-center justify-center">
                <div className="animate-pulse flex flex-col items-center gap-3">
                    <div className="w-8 h-8 rounded-full border-2 border-trading-accent border-t-transparent animate-spin" />
                    <div className="text-trading-textDim text-xs font-mono">Loading fleet data...</div>
                </div>
            </div>
        );
    }


    return (
        <div className="glass-panel glow-border rounded-2xl p-6 h-full flex flex-col relative overflow-hidden">
            <div className="absolute top-0 right-0 p-32 bg-trading-accent/5 rounded-full blur-3xl pointer-events-none translate-x-1/2 -translate-y-1/2" />

            <div className="flex justify-between items-center mb-6 relative z-10">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider text-glow flex items-center gap-2">
                    Engine Fleet <span className="px-2 py-0.5 rounded-full bg-white/5 text-[10px] text-white/70">{engines?.length || 0}</span>
                </h3>
                <div className="flex gap-2">
                    <div className="relative group">
                        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/40 group-hover:text-white/70 transition-colors" />
                        <input
                            type="text"
                            placeholder="Search ID..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="bg-black/20 text-xs text-white border border-white/10 rounded-lg pl-8 pr-3 py-1.5 w-32 focus:outline-none focus:border-trading-accent/50 focus:bg-black/40 focus:shadow-purple-glow transition-all placeholder:text-white/20"
                        />
                    </div>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="bg-black/20 text-xs text-white border border-white/10 rounded-lg px-2 py-1.5 focus:outline-none focus:border-trading-accent/50 focus:bg-black/40 transition-all cursor-pointer hover:border-white/20"
                    >
                        <option value="all" className="bg-trading-card text-white">All Status</option>
                        <option value="ok" className="bg-trading-card text-white">OK</option>
                        <option value="warning" className="bg-trading-card text-white">Warning</option>
                        <option value="critical" className="bg-trading-card text-white">Critical</option>
                    </select>
                </div>
            </div>

            <div className="overflow-x-auto flex-1 custom-scrollbar relative z-10">
                <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-[#0e0f16]/95 backdrop-blur-md z-10 shadow-sm">
                        <tr className="border-b border-white/10 text-[10px] font-bold text-trading-textDim uppercase tracking-wider">
                            <th className="py-3 pl-4">Engine</th>
                            <th className="py-3">Status</th>
                            <th className="py-3">Health</th>
                            <th className="py-3">RUL</th>
                            <th className="py-3 text-right pr-4">Cycle</th>
                        </tr>
                    </thead>
                    <tbody className="text-xs font-mono">
                        {filteredEngines.map((engine) => (
                            <tr
                                key={engine.id}
                                onClick={() => onSelectEngine(engine.id)}
                                className={clsx(
                                    "border-b border-white/[0.03] cursor-pointer transition-all duration-200 group relative",
                                    selectedEngine === engine.id
                                        ? "bg-trading-accent/10 border-l-2 border-l-trading-accent shadow-[inset_0_0_20px_rgba(165,122,255,0.05)]"
                                        : "hover:bg-white/[0.03] border-l-2 border-l-transparent"
                                )}
                            >
                                <td className="py-3 pl-4">
                                    <div className="flex items-center gap-3">
                                        <StatusIcon status={engine.maintenance_status} />
                                        <span className={clsx(
                                            "font-medium transition-colors",
                                            selectedEngine === engine.id ? "text-trading-accent text-glow" : "text-white/90 group-hover:text-white"
                                        )}>
                                            UNIT-{String(engine.id).padStart(3, '0')}
                                        </span>
                                    </div>
                                </td>
                                <td className="py-3">
                                    <StatusBadge status={engine.maintenance_status} />
                                </td>
                                <td className="py-3 pr-4">
                                    <HealthBar health={engine.health_score} />
                                </td>
                                <td className="py-3">
                                    <span className={clsx(
                                        "font-bold",
                                        engine.rul >= 80 ? "text-emerald-400 drop-shadow-[0_0_3px_rgba(52,211,153,0.5)]" :
                                            engine.rul >= 40 ? "text-amber-400 drop-shadow-[0_0_3px_rgba(251,191,36,0.5)]" : "text-red-400 drop-shadow-[0_0_3px_rgba(248,113,113,0.5)]"
                                    )}>
                                        {engine.rul?.toFixed(0)}
                                    </span>
                                </td>
                                <td className="py-3 pr-4 text-right">
                                    <span className="text-white/40 group-hover:text-white/60 transition-colors">{engine.cycle}</span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

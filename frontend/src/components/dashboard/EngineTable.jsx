import React from 'react';
import { Search, Filter, AlertTriangle, CheckCircle, XCircle, Activity } from 'lucide-react';
import clsx from 'clsx';

export function EngineTable({ units, currentUnit, onSelect }) {
    // Mock data generation for demo purposes since we only have IDs mostly
    // In a real app this would come from a comprehensive "multi-unit" state
    const tableData = units.map(id => ({
        id: id,
        status: id === currentUnit ? "Active" : ["Healthy", "Warning", "Active"][id % 3], // Pseudo-random status
        lastUpdate: "Just now",
        health: Math.floor(Math.random() * 30) + 70, // Pseudo random health
        cycles: 100 + (id * 5)
    }));

    return (
        <div className="glass-panel glow-border rounded-2xl p-6 h-full flex flex-col relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-trading-accent/5 rounded-full blur-3xl pointer-events-none -translate-y-1/2 translate-x-1/2" />

            <div className="flex justify-between items-center mb-6 relative z-10">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider text-glow">Active Engines</h3>
                <div className="flex gap-2">
                    <button className="p-2 hover:bg-white/10 rounded-lg text-trading-textDim hover:text-white transition-all duration-300 hover:shadow-purple-glow">
                        <Search size={16} />
                    </button>
                    <button className="p-2 hover:bg-white/10 rounded-lg text-trading-textDim hover:text-white transition-all duration-300 hover:shadow-purple-glow">
                        <Filter size={16} />
                    </button>
                </div>
            </div>

            <div className="overflow-x-auto flex-1 custom-scrollbar relative z-10">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="border-b border-white/10 text-xs font-bold text-trading-textDim uppercase tracking-wider">
                            <th className="py-3 pl-2">Engine Unit</th>
                            <th className="py-3">Status</th>
                            <th className="py-3">Health</th>
                            <th className="py-3 text-right pr-2">Cycles</th>
                        </tr>
                    </thead>
                    <tbody className="text-sm font-mono">
                        {tableData.map((row) => (
                            <tr
                                key={row.id}
                                onClick={() => onSelect(row.id)}
                                className={clsx(
                                    "border-b border-white/[0.03] last:border-0 cursor-pointer transition-all duration-300 group hover:bg-white/[0.04] relative",
                                    currentUnit === row.id
                                        ? "bg-trading-accent/10 shadow-[inset_0_0_20px_rgba(165,122,255,0.1)] border-l-2 border-l-trading-accent"
                                        : "border-l-2 border-l-transparent"
                                )}
                            >
                                <td className="py-3 pl-2 font-medium text-white/80 group-hover:text-white transition-colors">
                                    <span className={clsx(currentUnit === row.id && "text-trading-accent text-glow")}>
                                        UNIT-{String(row.id).padStart(3, '0')}
                                    </span>
                                </td>
                                <td className="py-3">
                                    <div className="flex items-center gap-2">
                                        {row.status === "Healthy" && <CheckCircle size={14} className="text-emerald-400 drop-shadow-[0_0_5px_rgba(52,211,153,0.5)]" />}
                                        {row.status === "Warning" && <AlertTriangle size={14} className="text-amber-400 drop-shadow-[0_0_5px_rgba(251,191,36,0.5)]" />}
                                        {(row.status === "Active" || row.status === "Critical") && <ActivityIcon status={row.status} />}
                                        <span className={clsx(
                                            "text-xs font-bold uppercase tracking-wider",
                                            row.status === "Healthy" ? "text-emerald-400" :
                                                row.status === "Warning" ? "text-amber-400" : "text-white"
                                        )}>
                                            {row.status}
                                        </span>
                                    </div>
                                </td>
                                <td className="py-3">
                                    <div className="w-24 h-1.5 bg-white/10 rounded-full overflow-hidden backdrop-blur-sm">
                                        <div
                                            className={clsx("h-full rounded-full transition-all duration-500 relative",
                                                row.health > 80 ? "bg-emerald-500" :
                                                    row.health > 50 ? "bg-amber-500" : "bg-red-500"
                                            )}
                                            style={{ width: `${row.health}%`, boxShadow: '0 0 8px currentColor' }}
                                        >
                                            <div className="absolute inset-0 bg-white/20 animate-shimmer-bg" />
                                        </div>
                                    </div>
                                </td>
                                <td className="py-3 pr-2 text-right text-trading-textDim group-hover:text-white/70 transition-colors">
                                    {row.cycles}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

const ActivityIcon = ({ status }) => (
    <div className={clsx("w-2 h-2 rounded-full animate-pulse shadow-[0_0_8px_currentColor]", status === "Active" ? "bg-trading-accent text-trading-accent" : "bg-red-500 text-red-500")} />
)

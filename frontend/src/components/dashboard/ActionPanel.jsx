import React from 'react';
import clsx from 'clsx';
import { Download, PlayCircle, StopCircle, FileText } from 'lucide-react';

export function ActionPanel() {
    return (
        <div className="glass-panel rounded-2xl p-6 h-full flex flex-col">
            <div className="mb-6">
                <h3 className="text-sm font-bold text-trading-text uppercase tracking-wider mb-4">Quick Actions</h3>

                <div className="grid grid-cols-1 gap-3">
                    <button className="flex items-center justify-center gap-2 w-full py-3 bg-trading-accent hover:bg-trading-accent/90 text-white font-bold rounded-xl shadow-glow transition-all active:scale-95">
                        <PlayCircle size={18} />
                        <span>Start Monitoring</span>
                    </button>

                    <div className="grid grid-cols-2 gap-3">
                        <button className="flex items-center justify-center gap-2 py-3 bg-trading-card border border-trading-border hover:border-trading-accent/50 text-trading-text font-medium rounded-xl transition-all">
                            <FileText size={18} />
                            <span>Details</span>
                        </button>
                        <button className="flex items-center justify-center gap-2 py-3 bg-trading-card border border-trading-border hover:border-trading-accent/50 text-trading-text font-medium rounded-xl transition-all">
                            <Download size={18} />
                            <span>Export</span>
                        </button>
                    </div>
                </div>
            </div>

            <div className="flex-1">
                <h3 className="text-sm font-bold text-trading-text uppercase tracking-wider mb-4">Engine Fleet</h3>

                <div className="space-y-3">
                    <FleetItem label="Commercial Jet Fleet" status="Operational" engines={12} health="98%" />
                    <FleetItem label="Military Fleet" status="Maintenance" engines={4} health="87%" />
                    <FleetItem label="Private Charter" status="Operational" engines={6} health="95%" />
                </div>
            </div>
        </div>
    );
}

const FleetItem = ({ label, status, engines, health }) => (
    <div className="bg-trading-secondary/50 p-3 rounded-xl border border-trading-border flex justify-between items-center hover:bg-trading-accent/5 transition-colors cursor-pointer group">
        <div>
            <div className="text-xs font-bold text-trading-text group-hover:text-trading-accent transition-colors">{label}</div>
            <div className={clsx("text-[10px] font-medium", status === "Operational" ? "text-trading-success" : "text-trading-warning")}>{status}</div>
        </div>
        <div className="text-right">
            <div className="text-sm font-mono font-bold text-trading-text">{engines} Engines</div>
            <div className="text-[10px] text-trading-success font-medium">
                Health: {health}
            </div>
        </div>
    </div>
)

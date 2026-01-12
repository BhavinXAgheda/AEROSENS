import React from 'react';
import { Bell, Settings, Wifi, User as UserIcon, Menu } from 'lucide-react';
import clsx from 'clsx';

const TickerItem = ({ label, value, unit, change, color }) => (
    <div className="flex flex-col px-4 border-r border-trading-border/30 last:border-0 min-w-[120px]">
        <span className="text-[10px] uppercase tracking-wider text-trading-textDim font-bold">{label}</span>
        <div className="flex items-baseline gap-1.5">
            <span className={clsx("text-sm font-mono font-medium", color ? color : "text-trading-text")}>
                {value}
            </span>
            {unit && <span className="text-[10px] text-trading-textDim">{unit}</span>}
            {change && (
                <span className={clsx("text-[10px]", change > 0 ? "text-trading-success" : "text-trading-danger")}>
                    {change > 0 ? '+' : ''}{change}%
                </span>
            )}
        </div>
    </div>
);

export function TopBar({ connected, unitCount, onMenuClick }) {
    return (
        <header className="fixed top-4 left-4 md:left-[290px] right-4 h-[70px] glass-panel rounded-2xl flex items-center justify-between px-6 z-40 transition-all duration-300">
            {/* Left Title */}
            <div className="flex items-center">
                <button
                    onClick={onMenuClick}
                    className="md:hidden mr-4 text-trading-textDim hover:text-white"
                >
                    <Menu size={24} />
                </button>
                <div className="flex flex-col">
                    <h1 className="text-xl font-bold text-white tracking-tight text-glow-subtle">Fleet Overview</h1>
                    <span className="text-[10px] font-mono text-trading-accent uppercase tracking-widest">Real-time Monitoring</span>
                </div>
            </div>

            {/* Center Ticker */}
            <div className="hidden lg:flex items-center bg-white/[0.03] rounded-xl border border-white/[0.05] py-2 px-3 shadow-inner">
                <TickerItem label="Engine Health" value="98.2%" change={1.4} color="text-trading-success" />
                <TickerItem label="Active Units" value={unitCount || 0} unit="ENGINES" />
                <TickerItem label="System Status" value="OPTIMAL" color="text-trading-accent" />
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-4">
                {/* Connection Status */}
                <div className="flex items-center gap-2 bg-black/20 px-3 py-1.5 rounded-full border border-white/[0.1] shadow-inner">
                    <div className="relative flex h-2.5 w-2.5">
                        {connected && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-trading-success opacity-75"></span>}
                        <span className={clsx("relative inline-flex rounded-full h-2.5 w-2.5", connected ? "bg-trading-success shadow-[0_0_10px_#10b981]" : "bg-trading-danger")}></span>
                    </div>
                    <span className="text-xs font-medium text-trading-textDim">{connected ? "LIVE" : "OFFLINE"}</span>
                </div>

                {/* Notifications */}
                <button className="relative p-2 text-trading-textDim hover:text-white hover:bg-white/[0.1] rounded-full transition-colors">
                    <Bell size={20} />
                    <span className="absolute top-2 right-2 w-2 h-2 bg-trading-accent rounded-full border border-black shadow-[0_0_10px_#a57aff]" />
                </button>

                {/* Profile */}
                <div className="h-9 w-9 rounded-full bg-gradient-to-br from-white/[0.1] to-white/[0.05] border border-white/[0.1] flex items-center justify-center cursor-pointer hover:border-trading-accent transition-colors shadow-lg">
                    <UserIcon size={16} className="text-trading-textDim" />
                </div>
            </div>
        </header>
    );
}

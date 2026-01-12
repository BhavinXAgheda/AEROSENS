import React from 'react';
import {
    LayoutDashboard, Activity, Wrench, Bell,
    BarChart2, Settings, FileText, LogOut, AlertTriangle, X
} from 'lucide-react';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

const NavItem = ({ icon: Icon, label, active, onClick }) => {
    return (
        <button
            onClick={onClick}
            className={twMerge(
                "w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-all duration-300 rounded-xl mx-2 mb-1 relative overflow-hidden group border border-transparent",
                active
                    ? "bg-trading-accent/10 text-white shadow-purple-glow border-trading-accent/30 nav-item-active"
                    : "text-trading-textDim hover:text-white hover:bg-white/[0.05] hover:border-white/[0.1]"
            )}
        >
            <div className={clsx("absolute inset-y-0 left-0 w-[3px] rounded-r-full transition-all duration-300", active ? "bg-trading-accent shadow-[0_0_10px_#a57aff]" : "bg-transparent group-hover:bg-white/20")} />

            <Icon size={20} className={clsx("relative z-10 transition-colors duration-300", active ? "text-trading-accent drop-shadow-[0_0_8px_rgba(165,122,255,0.6)]" : "text-trading-textDim group-hover:text-white")} />
            <span className={clsx("relative z-10 transition-all", active ? "font-bold text-glow-subtle" : "")}>{label}</span>
        </button>
    );
};

export function Sidebar({ isOpen, onClose }) {
    return (
        <>
            {/* Mobile Backdrop */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/60 backdrop-blur-md z-30 md:hidden transition-opacity duration-300"
                    onClick={onClose}
                />
            )}

            <aside className={clsx(
                "fixed left-4 top-4 bottom-4 w-[260px] glass-panel glow-border rounded-2xl flex flex-col z-50 transition-transform duration-300 shadow-2xl",
                isOpen ? "translate-x-0" : "-translate-x-[calc(100%+2rem)] md:translate-x-0"
            )}>
                {/* Header / Logo */}
                <div className="h-[80px] flex items-center justify-between px-6 border-b border-white/[0.05] relative group">
                    <div className="absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-trading-accent/30 to-transparent opacity-50" />

                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-trading-accent to-trading-secondary flex items-center justify-center shadow-purple-glow relative overflow-hidden group-hover:shadow-glow-strong transition-shadow duration-500">
                            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20" />
                            <span className="font-mono font-bold text-white text-xl relative z-10">A</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="font-sans font-bold text-lg text-white tracking-tight leading-none">AeroSense</span>
                            <span className="text-[10px] font-mono text-trading-textDim tracking-widest uppercase mt-0.5">Dashboard</span>
                        </div>
                    </div>
                    {/* Mobile Close Button */}
                    <button onClick={onClose} className="md:hidden text-trading-textDim hover:text-white transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* Scrollable Area */}
                <div className="flex-1 overflow-y-auto py-6 flex flex-col gap-8 custom-scrollbar">

                    {/* Search - Placeholder Visual */}
                    <div className="px-4">
                        <div className="relative group">
                            <input
                                type="text"
                                placeholder="Search..."
                                className="w-full bg-black/20 text-xs text-white border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-trading-accent/50 focus:shadow-purple-glow transition-all placeholder:text-trading-textDim/50 group-hover:border-white/20"
                            />
                            <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-trading-accent/10 to-transparent opacity-0 group-hover:opacity-10 pointer-events-none transition-opacity duration-300" />
                        </div>
                    </div>

                    {/* Menu */}
                    <div className="px-0">
                        <h3 className="px-6 text-xs font-bold text-trading-accent/80 uppercase tracking-widest mb-3 pl-8 border-l-2 border-transparent">Monitoring</h3>
                        <div className="flex flex-col gap-1 pr-2">
                            <NavItem icon={LayoutDashboard} label="Dashboard" active onClick={onClose} />
                            <NavItem icon={Activity} label="Engine Status" onClick={onClose} />
                            <NavItem icon={Wrench} label="Maintenance" onClick={onClose} />
                            <NavItem icon={BarChart2} label="Analytics" onClick={onClose} />
                        </div>
                    </div>

                    {/* Tools Section */}
                    <div className="px-0">
                        <h3 className="px-6 text-xs font-bold text-trading-textDim/50 uppercase tracking-widest mb-3 pl-8">Tools</h3>
                        <div className="flex flex-col gap-1 pr-2">
                            <NavItem icon={AlertTriangle} label="Alerts" onClick={onClose} />
                            <NavItem icon={FileText} label="Reports" onClick={onClose} />
                            <NavItem icon={Settings} label="Settings" onClick={onClose} />
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-white/[0.05] relative">
                    <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-trading-danger/80 hover:text-white hover:bg-trading-danger rounded-xl transition-all duration-300 group">
                        <LogOut size={18} className="group-hover:translate-x-1 transition-transform" />
                        <span>Log Out</span>
                    </button>
                </div>
            </aside>
        </>
    );
}

import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function StatusCard({ title, value, subtext, icon: Icon, color = "blue", className }) {
    const colorStyles = {
        blue: "text-blue-400 group-hover:text-blue-200",
        green: "text-emerald-400 group-hover:text-emerald-200",
        yellow: "text-amber-400 group-hover:text-amber-200",
        red: "text-rose-400 group-hover:text-rose-200",
        cyan: "text-cyan-400 group-hover:text-cyan-200",
        purple: "text-trading-accent group-hover:text-trading-accentGlow",
    };

    const iconBgStyles = {
        blue: "bg-blue-500/10 group-hover:bg-blue-500/20 group-hover:shadow-[0_0_15px_rgba(59,130,246,0.3)]",
        green: "bg-emerald-500/10 group-hover:bg-emerald-500/20 group-hover:shadow-[0_0_15px_rgba(16,185,129,0.3)]",
        yellow: "bg-amber-500/10 group-hover:bg-amber-500/20 group-hover:shadow-[0_0_15px_rgba(245,158,11,0.3)]",
        red: "bg-rose-500/10 group-hover:bg-rose-500/20 group-hover:shadow-[0_0_15px_rgba(244,63,94,0.3)]",
        cyan: "bg-cyan-500/10 group-hover:bg-cyan-500/20 group-hover:shadow-[0_0_15px_rgba(6,182,212,0.3)]",
        purple: "bg-trading-accent/10 group-hover:bg-trading-accent/20 group-hover:shadow-[0_0_15px_rgba(165,122,255,0.3)]",
    };

    const selectedColor = colorStyles[color] || colorStyles.blue;
    const selectedIconBg = iconBgStyles[color] || iconBgStyles.blue;

    return (
        <div className={twMerge(
            "glass-card p-6 relative group overflow-hidden",
            className
        )}>
            <div className={`absolute top-0 right-0 p-8 rounded-bl-full opacity-10 transition-colors duration-300 ${color === 'purple' ? 'bg-trading-accent' : 'bg-white'}`} />

            <div className="flex items-start justify-between relative z-10">
                <div>
                    <p className="text-sm font-bold text-trading-textDim uppercase tracking-wider">{title}</p>
                    <h3 className={clsx("mt-2 text-3xl font-bold font-mono tracking-tight text-white transition-all duration-300 group-hover:scale-105 origin-left", color === 'purple' && "text-glow")}>{value}</h3>
                    {subtext && <p className="mt-1 text-xs text-trading-textDim">{subtext}</p>}
                </div>
                {Icon && (
                    <div className={clsx("p-3 rounded-xl transition-all duration-300 backdrop-blur-sm", selectedIconBg)}>
                        <Icon size={24} className={clsx("transition-colors duration-300", selectedColor)} />
                    </div>
                )}
            </div>
        </div>
    );
}

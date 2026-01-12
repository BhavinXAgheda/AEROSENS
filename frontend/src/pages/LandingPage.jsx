import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

const NavItem = ({ href, children }) => (
    <a href={href} className="text-sm font-medium text-white/60 hover:text-white transition-colors">
        {children}
    </a>
)

export default function LandingPage() {

    useEffect(() => {
        const initUnicornStudio = () => {
            if (!window.UnicornStudio) {
                window.UnicornStudio = { isInitialized: false };
                const script = document.createElement("script");
                script.src = "https://cdn.jsdelivr.net/gh/hiunicornstudio/unicornstudio.js@v1.5.2/dist/unicornStudio.umd.js";
                script.onload = () => {
                    if (!window.UnicornStudio.isInitialized) {
                        window.UnicornStudio.init();
                        window.UnicornStudio.isInitialized = true;
                    }
                };
                (document.head || document.body).appendChild(script);
            } else if (!window.UnicornStudio.isInitialized && window.UnicornStudio.init) {
                window.UnicornStudio.init();
                window.UnicornStudio.isInitialized = true;
            }
        };
        initUnicornStudio();
    }, []);

    return (
        <div className="relative min-h-screen w-full bg-void-base overflow-hidden flex flex-col items-center justify-center selection:bg-white/30">

            {/* Background UnicornStudio */}
            <div className="absolute inset-0 z-0">
                <div data-us-project="DTyszlF0BlCRtlO1s521" style={{ width: '100%', height: '115%' }}></div>
            </div>

            {/* Navigation (Minimal overlay) */}
            <nav className="absolute top-0 w-full z-50 flex items-center justify-between px-8 py-6">
                <div className="text-xl font-bold tracking-tighter text-white mix-blend-difference">AeroSens</div>
                <div className="hidden md:flex items-center gap-8 backdrop-blur-sm px-6 py-2 rounded-full border border-white/5 bg-black/10">
                    <NavItem href="#hero">Home</NavItem>
                    <NavItem href="#product">Product</NavItem>
                    <NavItem href="#about">About</NavItem>
                </div>
                <Link to="/app" className="mix-blend-difference text-white border border-white/20 px-4 py-1.5 rounded-full text-sm hover:bg-white hover:text-black transition-colors">
                    Launch App
                </Link>
            </nav>

            {/* Content Overlay (Minimal to not block the visual) */}
            <div className="relative z-10 pointer-events-none text-center px-4 mt-[30vh]">
                <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 1, delay: 0.5 }}
                    className="text-4xl md:text-9xl font-black tracking-tighter text-white mb-6 mix-blend-overlay drop-shadow-2xl"
                >
                    AeroSens
                </motion.h1>

                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 1, delay: 1 }}
                    className="text-white/90 font-mono text-sm tracking-widest uppercase font-bold drop-shadow-md"
                >
                    Engine RUL Prediction System
                </motion.p>
            </div>

            {/* Fixed Continue Button */}
            <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 2, duration: 0.8 }}
                className="fixed bottom-6 right-6 z-50 text-white font-sm bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 px-6 py-3 rounded-full transition-all duration-300"
            >
                <Link to="/app" className="flex items-center gap-2">
                    Continue to Dashboard
                    <span className="text-lg">→</span>
                </Link>
            </motion.div>

        </div>
    );
}

/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                trading: {
                    primary: '#050507',    // Deep Void Background
                    secondary: '#0a0b12',  // Sidebar BG (darker)
                    card: '#13141d',       // Card Base (semi-transparent)
                    accent: '#a57aff',     // New Glowing Purple
                    accentGlow: '#c4a6ff', // Lighter Purple
                    success: '#10b981',
                    warning: '#f59e0b',
                    danger: '#ef4444',
                    text: '#ffffff',       // Pure White
                    textDim: '#a1a1aa',    // Zinc-400
                    border: 'rgba(165, 122, 255, 0.1)', // Subtle Purple Tint
                },
                glow: {
                    primary: '#a57aff',
                    secondary: '#5e43f3',
                }
            },
            fontFamily: {
                sans: ['Inter', 'SF Pro Display', 'sans-serif'],
                mono: ['JetBrains Mono', 'IBM Plex Mono', 'monospace'],
            },
            backgroundImage: {
                'aurora-gradient': 'radial-gradient(circle at 50% 0%, rgba(165, 122, 255, 0.15) 0%, rgba(10, 11, 18, 0) 60%)',
                'glass-gradient': 'linear-gradient(135deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0.01) 100%)',
                'purple-mesh': 'radial-gradient(circle at top right, rgba(165, 122, 255, 0.2), transparent 40%)',
                'glass-card-gradient': 'linear-gradient(180deg, rgba(19, 20, 29, 0.6) 0%, rgba(19, 20, 29, 0.4) 100%)',
            },
            boxShadow: {
                'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.3)',
                'glow': '0 0 20px rgba(165, 122, 255, 0.3)',
                'glow-strong': '0 0 32px rgba(165, 122, 255, 0.5)',
                'purple-glow': '0 0 15px rgba(165, 122, 255, 0.15)',
                'glow-sm': '0 0 10px rgba(165, 122, 255, 0.2)',
                'glow-md': '0 0 20px rgba(165, 122, 255, 0.4)',
                'glow-lg': '0 0 40px rgba(165, 122, 255, 0.6)',
                'glow-inner': 'inset 0 0 20px rgba(165, 122, 255, 0.1)',
                'glow-border': '0 0 0 1px rgba(165, 122, 255, 0.2), 0 0 10px rgba(165, 122, 255, 0.2)',
            },
            backdropBlur: {
                'xs': '2px',
            },
            animation: {
                'rotate-glow': 'rotate-glow 4s linear infinite',
                'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'shimmer': 'shimmer 3s linear infinite',
                'pulse-glow': 'pulse-glow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
            },
            keyframes: {
                'rotate-glow': {
                    '0%': { '--angle': '0deg' },
                    '100%': { '--angle': '360deg' },
                },
                'shimmer': {
                    '0%': { backgroundPosition: '200% 0' },
                    '100%': { backgroundPosition: '-200% 0' },
                },
                'pulse-glow': {
                    '0%, 100%': { opacity: '1', boxShadow: '0 0 20px rgba(165, 122, 255, 0.3)' },
                    '50%': { opacity: '0.8', boxShadow: '0 0 30px rgba(165, 122, 255, 0.5)' },
                }
            },
        },
    },
    plugins: [],
}

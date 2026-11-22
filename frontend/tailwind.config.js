/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        aerospace: {
          950: '#050811',
          900: '#090f1d',
          850: '#0d1527',
          800: '#131e36',
          700: '#1e2c4d',
          600: '#2b3f6c',
          border: 'rgba(56, 189, 248, 0.15)',
          borderGlow: 'rgba(6, 182, 212, 0.4)',
        },
        cyan: {
          glow: '#00f2fe',
          accent: '#06b6d4',
        },
        decision: {
          estimate: '#10b981',
          inspect: '#f59e0b',
          abstain: '#ef4444',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        'glow-cyan': '0 0 20px -3px rgba(6, 182, 212, 0.35)',
        'glow-blue': '0 0 25px -5px rgba(59, 130, 246, 0.4)',
        'panel': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
      },
      backgroundImage: {
        'radial-radial': 'radial-gradient(circle at center, var(--tw-gradient-stops))',
        'grid-pattern': 'linear-gradient(to right, rgba(56, 189, 248, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(56, 189, 248, 0.05) 1px, transparent 1px)',
      }
    },
  },
  plugins: [],
}

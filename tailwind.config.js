/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Syne"', 'sans-serif'],
        body: ['"DM Sans"', 'sans-serif'],
        mono: ['"DM Mono"', 'monospace'],
      },
      colors: {
        surface: {
          DEFAULT: '#0f1117',
          1: '#161b27',
          2: '#1e2535',
          3: '#252d40',
        },
        border: {
          DEFAULT: '#2a3448',
          light: '#3a4a68',
        },
        accent: {
          green: '#00e5a0',
          'green-dim': '#00b87e',
          red: '#ff4d6a',
          amber: '#ffa940',
          blue: '#4d9fff',
          purple: '#a855f7',
        },
        text: {
          primary: '#e8eaf2',
          secondary: '#8892a4',
          muted: '#4a5568',
        }
      },
      backgroundImage: {
        'grid-pattern': "linear-gradient(rgba(42,52,72,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(42,52,72,0.3) 1px, transparent 1px)",
      },
      backgroundSize: {
        'grid': '32px 32px',
      },
      animation: {
        'slide-up': 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        'fade-in': 'fadeIn 0.3s ease',
        'pulse-green': 'pulseGreen 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        slideUp: {
          '0%': { transform: 'translateY(16px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        pulseGreen: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        },
      },
    },
  },
  plugins: [],
}

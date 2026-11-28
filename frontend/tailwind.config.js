/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#FAF7FF',
          100: '#F4EEFF',
          200: '#E9DDFF',
          300: '#D5BEFF',
          400: '#B68DFF',
          500: '#9454FD',
          600: '#7E2DF5',
          700: '#6C1BDD',
          800: '#5816B5',
          900: '#481394',
          950: '#2A0660',
        },
        surface: {
          light: '#FBFBFE',
          card: '#FFFFFF',
          muted: '#F4F5F9',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'orb-glow': 'orbGlow 6s ease-in-out infinite alternate',
        'wave-bar': 'waveBar 1.2s ease-in-out infinite alternate',
        'float': 'float 4s ease-in-out infinite',
      },
      keyframes: {
        orbGlow: {
          '0%': { transform: 'scale(0.96)', filter: 'drop-shadow(0 0 25px rgba(139, 92, 246, 0.35))' },
          '100%': { transform: 'scale(1.04)', filter: 'drop-shadow(0 0 50px rgba(168, 85, 247, 0.65))' },
        },
        waveBar: {
          '0%': { height: '8px' },
          '100%': { height: '36px' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        }
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(124, 58, 237, 0.08), 0 2px 6px -1px rgba(0, 0, 0, 0.04)',
        'elevated': '0 12px 36px -4px rgba(124, 58, 237, 0.12), 0 4px 12px -2px rgba(0, 0, 0, 0.04)',
        'glow': '0 0 30px rgba(139, 92, 246, 0.35)',
        'glow-lg': '0 0 50px rgba(124, 58, 237, 0.45)',
      }
    },
  },
  plugins: [],
}

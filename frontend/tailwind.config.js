/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#F0FDF4',
          100: '#DCFCE7',
          200: '#BBF7D0',
          300: '#86EFAC',
          400: '#4ADE80',
          500: '#22C55E',
          600: '#16A34A',
          700: '#15803D',
          800: '#166534',
          900: '#14532D',
          950: '#052E16',
        },
        emerald: {
          DEFAULT: '#16A34A',
          hover: '#15803D',
        },
        brand: {
          primary: '#1E824C',     // GP Logo Emerald Green
          secondary: '#16A34A',   // Fresh Mint Green
          accent: '#DCFCE7',      // Soft Light Green
          bg: '#F1FBF4',          // Mint Canvas Background
          card: '#FFFFFF',        // White
          text: '#1F2937',        // Dark Charcoal
          warning: '#F59E0B',     // Orange
          critical: '#DC2626',    // Red
          muted: '#6B7280',
          border: '#BBF7D0',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'subtle': '0 1px 3px 0 rgba(30, 130, 76, 0.06), 0 1px 2px 0 rgba(30, 130, 76, 0.04)',
        'premium': '0 6px 24px -4px rgba(30, 130, 76, 0.10), 0 2px 8px -2px rgba(22, 163, 74, 0.05)',
        'glow': '0 0 18px rgba(34, 197, 94, 0.25)',
      }
    },
  },
  plugins: [],
}

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,jsx,ts,tsx}',
    './src/components/**/*.{js,jsx,ts,tsx}',
    './src/app/**/*.{js,jsx,ts,tsx}',
    './src/features/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Background colors
        bg: {
          900: 'var(--bg-900)',
          800: 'var(--bg-800)',
          700: 'var(--bg-700)',
        },
        // Surface colors
        surface: {
          600: 'var(--surface-600)',
        },
        // Muted colors
        muted: {
          500: 'var(--muted-500)',
        },
        // Text colors
        text: {
          100: 'var(--text-100)',
          80: 'var(--text-80)',
          60: 'var(--text-60)',
        },
        // Primary colors (teal/cyan)
        primary: {
          DEFAULT: 'var(--primary-500)',
          400: 'var(--primary-400)',
          500: 'var(--primary-500)',
        },
        // Accent colors
        accent: {
          500: 'var(--accent-500)',
        },
        // Status colors
        danger: {
          500: 'var(--danger-500)',
        },
        success: {
          500: 'var(--success-500)',
        },
        // Glass overlay
        glass: {
          '000-80': 'var(--glass-000-80)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Space Grotesk', 'ui-sans-serif', 'system-ui'],
      },
      fontSize: {
        'xs': ['12px', '16px'],
        'sm': ['14px', '20px'],
        'base': ['16px', '24px'],
        'lg': ['18px', '28px'],
        'xl': ['20px', '28px'],
        '2xl': ['24px', '32px'],
        '3xl': ['32px', '40px'],
      },
      spacing: {
        '0': '0px',
        '1': '4px',
        '2': '8px',
        '3': '12px',
        '4': '16px',
        '5': '20px',
        '6': '24px',
        '8': '32px',
        '10': '40px',
        '12': '48px',
        '16': '64px',
      },
      borderRadius: {
        'xs': '4px',
        'md': '10px',
        'lg': '16px',
      },
      boxShadow: {
        'elevation-1': '0 6px 12px rgba(0,0,0,0.45)',
        'elevation-2': '0 12px 32px rgba(0,0,0,0.6)',
        'elevation-3': '0 20px 48px rgba(0,0,0,0.7)',
        'glow-primary': '0 0 20px rgba(0,212,184,0.3)',
        'focus-primary': '0 0 0 3px rgba(0,212,184,0.12)',
      },
      animation: {
        'pulse-glow': 'pulse-glow 1s ease-in-out infinite',
        'transaction-tick': 'transaction-tick 0.8s ease-in-out',
        'fade-in': 'fade-in 0.16s ease-out',
        'fade-out': 'fade-out 0.16s ease-in',
        'slide-up': 'slide-up 0.16s ease-out',
        'slide-down': 'slide-down 0.16s ease-in',
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 5px rgba(0,212,184,0.3)' },
          '50%': { boxShadow: '0 0 20px rgba(0,212,184,0.6)' },
        },
        'transaction-tick': {
          '0%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.05)' },
          '100%': { transform: 'scale(1)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'fade-out': {
          '0%': { opacity: '1' },
          '100%': { opacity: '0' },
        },
        'slide-up': {
          '0%': { transform: 'translateY(8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'slide-down': {
          '0%': { transform: 'translateY(-8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
      transitionTimingFunction: {
        'ease-out-cubic': 'cubic-bezier(0.22, 1, 0.36, 1)',
        'ease-in-cubic': 'cubic-bezier(0.4, 0, 0.6, 1)',
      },
      transitionDuration: {
        '80': '80ms',
        '120': '120ms',
        '160': '160ms',
        '320': '320ms',
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
  ],
}
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        cormorant: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        playfair: ['"Playfair Display"', 'Georgia', 'serif'],
        dmserif: ['"DM Serif Display"', 'Georgia', 'serif'],
        jakarta: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        fredoka: ['"Fredoka"', 'system-ui', 'sans-serif'],
        nunito: ['"Nunito"', 'system-ui', 'sans-serif'],
        space: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        inter: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'confetti-fall': {
          '0%': { transform: 'translateY(-10vh) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translateY(105vh) rotate(720deg)', opacity: '0' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'soft-float': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        'ambient-drift': {
          '0%, 100%': { transform: 'translate(0px, 0px) scale(1)' },
          '50%': { transform: 'translate(14px, -12px) scale(1.06)' },
        },
        'shimmer-line': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'float-tilt': {
          '0%, 100%': { transform: 'rotate(-2deg) translateY(0px)' },
          '50%': { transform: 'rotate(0.5deg) translateY(-6px)' },
        },
        'seal-pulse': {
          '0%, 100%': { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(197,155,56,0.45)' },
          '50%': { transform: 'scale(1.06)', boxShadow: '0 0 0 14px rgba(197,155,56,0)' },
        },
        'slide-in-left': {
          '0%': { opacity: '0', transform: 'translateX(-22px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'slide-in-right': {
          '0%': { opacity: '0', transform: 'translateX(22px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'letter-unfold': {
          '0%': { opacity: '0', transform: 'translateY(28px) scale(0.96)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'spin-slow': {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        'stamp-in': {
          '0%': { opacity: '0', transform: 'scale(2.1) rotate(-18deg)' },
          '65%': { opacity: '1', transform: 'scale(0.95) rotate(-8deg)' },
          '100%': { opacity: '1', transform: 'scale(1) rotate(-10deg)' },
        },
        'ribbon-bounce': {
          '0%, 100%': { transform: 'translateY(0) scale(1)' },
          '50%': { transform: 'translateY(-4px) scale(1.04)' },
        },
      },
      animation: {
        'confetti-fall': 'confetti-fall 4.8s linear infinite',
        'fade-up': 'fade-up 0.65s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 0.5s ease-out both',
        'scale-in': 'scale-in 0.6s cubic-bezier(0.22, 1, 0.36, 1) both',
        'soft-float': 'soft-float 4.5s ease-in-out infinite',
        'ambient-drift': 'ambient-drift 10s ease-in-out infinite',
        'shimmer-line': 'shimmer-line 4s linear infinite',
        'float-tilt': 'float-tilt 6s ease-in-out infinite',
        'seal-pulse': 'seal-pulse 2.4s ease-in-out infinite',
        'slide-in-left': 'slide-in-left 0.65s cubic-bezier(0.22, 1, 0.36, 1) both',
        'slide-in-right': 'slide-in-right 0.65s cubic-bezier(0.22, 1, 0.36, 1) both',
        'letter-unfold': 'letter-unfold 0.7s cubic-bezier(0.22, 1, 0.36, 1) both',
        'spin-slow': 'spin-slow 9s linear infinite',
        'stamp-in': 'stamp-in 0.55s cubic-bezier(0.22, 1, 0.36, 1) both',
        'ribbon-bounce': 'ribbon-bounce 2.2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

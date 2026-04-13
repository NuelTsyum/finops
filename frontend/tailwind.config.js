/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // ── Dark base ──────────────────────────────────────────────────────
        void:    '#020408',
        abyss:   '#050c14',
        deep:    '#080f1a',
        surface: '#0d1829',
        panel:   '#111f33',
        border:  '#1a2d47',
        muted:   '#1e3550',

        // ── Neon accents ───────────────────────────────────────────────────
        cyan: {
          DEFAULT: '#00d4ff',
          dim:     '#00a8cc',
          glow:    '#00d4ff40',
          subtle:  '#00d4ff15',
        },
        blue: {
          DEFAULT: '#3b82f6',
          neon:    '#4d9fff',
          glow:    '#3b82f640',
          subtle:  '#3b82f615',
        },
        emerald: {
          DEFAULT: '#00ff88',
          dim:     '#00cc6a',
          glow:    '#00ff8840',
          subtle:  '#00ff8815',
        },
        rose: {
          DEFAULT: '#ff3366',
          dim:     '#cc2952',
          glow:    '#ff336640',
          subtle:  '#ff336615',
        },
        amber: {
          DEFAULT: '#ffaa00',
          glow:    '#ffaa0040',
          subtle:  '#ffaa0015',
        },
        violet: {
          DEFAULT: '#8b5cf6',
          glow:    '#8b5cf640',
          subtle:  '#8b5cf615',
        },

        // ── Text ───────────────────────────────────────────────────────────
        'text-primary':   '#e8f4ff',
        'text-secondary': '#7a9cc4',
        'text-muted':     '#3d5a7a',
        'text-dim':       '#1e3550',
      },

      fontFamily: {
        sans:  ['Inter', 'system-ui', 'sans-serif'],
        mono:  ['JetBrains Mono', 'Fira Code', 'monospace'],
        display: ['Inter', 'system-ui', 'sans-serif'],
      },

      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '0.875rem' }],
      },

      borderRadius: {
        glass: '16px',
        panel: '20px',
        card:  '24px',
      },

      backdropBlur: {
        glass: '20px',
        heavy: '40px',
      },

      boxShadow: {
        'glass':        '0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)',
        'glass-hover':  '0 16px 48px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)',
        'glow-cyan':    '0 0 20px rgba(0,212,255,0.3), 0 0 60px rgba(0,212,255,0.1)',
        'glow-blue':    '0 0 20px rgba(59,130,246,0.3), 0 0 60px rgba(59,130,246,0.1)',
        'glow-emerald': '0 0 20px rgba(0,255,136,0.3), 0 0 60px rgba(0,255,136,0.1)',
        'glow-rose':    '0 0 20px rgba(255,51,102,0.3), 0 0 60px rgba(255,51,102,0.1)',
        'glow-violet':  '0 0 20px rgba(139,92,246,0.3), 0 0 60px rgba(139,92,246,0.1)',
        'inner-glow':   'inset 0 1px 0 rgba(255,255,255,0.06), inset 0 -1px 0 rgba(0,0,0,0.2)',
        'terminal':     '0 0 0 1px rgba(0,212,255,0.2), 0 8px 32px rgba(0,0,0,0.6)',
      },

      backgroundImage: {
        'glass-gradient':   'linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)',
        'glass-dark':       'linear-gradient(135deg, rgba(13,24,41,0.9) 0%, rgba(8,15,26,0.95) 100%)',
        'cyan-gradient':    'linear-gradient(135deg, #00d4ff 0%, #0099cc 100%)',
        'emerald-gradient': 'linear-gradient(135deg, #00ff88 0%, #00cc6a 100%)',
        'rose-gradient':    'linear-gradient(135deg, #ff3366 0%, #cc2952 100%)',
        'violet-gradient':  'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
        'aurora':           'radial-gradient(ellipse at 20% 50%, rgba(0,212,255,0.08) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(139,92,246,0.08) 0%, transparent 60%), radial-gradient(ellipse at 50% 80%, rgba(0,255,136,0.05) 0%, transparent 60%)',
        'grid-pattern':     'linear-gradient(rgba(0,212,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,212,255,0.03) 1px, transparent 1px)',
      },

      backgroundSize: {
        'grid': '40px 40px',
      },

      animation: {
        'pulse-glow':   'pulseGlow 3s ease-in-out infinite',
        'float':        'float 6s ease-in-out infinite',
        'scan':         'scan 4s linear infinite',
        'ticker':       'ticker 30s linear infinite',
        'fade-in':      'fadeIn 0.4s ease-out',
        'slide-up':     'slideUp 0.4s ease-out',
        'slide-right':  'slideRight 0.3s ease-out',
        'number-up':    'numberUp 0.6s ease-out',
        'blink':        'blink 1.5s step-end infinite',
      },

      keyframes: {
        pulseGlow: {
          '0%, 100%': { opacity: '0.6' },
          '50%':      { opacity: '1' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-6px)' },
        },
        scan: {
          '0%':   { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
        ticker: {
          '0%':   { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        slideRight: {
          from: { opacity: '0', transform: 'translateX(-16px)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
        numberUp: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0' },
        },
      },
    },
  },
  plugins: [],
}

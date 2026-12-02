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
        gold: {
          50: '#fdfbf7',
          100: '#fbf5eb',
          200: '#f3e5cd',
          300: '#ebd3af',
          400: '#dfba73',
          500: '#c5a880',
          600: '#b08d5b',
          700: '#8e6f42',
          800: '#6d5432',
          900: '#4a3821',
        },
        charcoal: {
          950: '#070709',
          900: '#0c0c10',
          850: '#121217',
          800: '#181820',
          700: '#23232d',
          600: '#2f2f3c',
        },
        ivory: {
          50: '#ffffff',
          100: '#faf8f5',
          200: '#f4f1ea',
          300: '#e9e5db',
        }
      },
      fontFamily: {
        sans: ['var(--font-sans)', "'IBM Plex Sans Arabic'", 'system-ui', 'sans-serif'],
        heading: ['var(--font-heading)', "'IBM Plex Sans Arabic'", 'sans-serif'],
        arabic: ['var(--font-arabic)', "'IBM Plex Sans Arabic'", 'sans-serif'],
        mono: ["'IBM Plex Sans Arabic'", 'sans-serif'],
      },
      backgroundImage: {
        'gold-metallic': 'linear-gradient(135deg, #dfba73 0%, #c5a880 50%, #997e54 100%)',
        'gold-shimmer': 'linear-gradient(90deg, #c5a880 0%, #fae19c 50%, #c5a880 100%)',
        'dark-radial': 'radial-gradient(circle at 50% 20%, #1c1b22 0%, #070709 85%)',
        'gold-glow': 'radial-gradient(circle, rgba(223, 186, 115, 0.15) 0%, rgba(7, 7, 9, 0) 70%)',
      },
      boxShadow: {
        'gold-sm': '0 2px 10px rgba(197, 168, 128, 0.15)',
        'gold-md': '0 4px 20px rgba(197, 168, 128, 0.25)',
        'gold-lg': '0 10px 30px rgba(197, 168, 128, 0.35)',
        'dark-card': '0 10px 40px rgba(0, 0, 0, 0.6)',
      }
    },
  },
  plugins: [],
}

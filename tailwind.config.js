/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Thai"', 'system-ui', 'sans-serif'],
      },
      colors: {
        mint: { DEFAULT: '#0D9488', light: '#CCFBF1' },
        medical: '#0284C7',
        coral: '#FB7185',
      },
      boxShadow: {
        glass: '0 8px 32px rgba(13,148,136,0.08), inset 0 1px 1px rgba(255,255,255,0.9)',
        'glass-hover': '0 14px 40px rgba(13,148,136,0.16), inset 0 1px 1px rgba(255,255,255,1)',
      },
    },
  },
  plugins: [],
};

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        page: '#F4F6F9',
        card: '#FFFFFF',
        border: '#E5E7EB',
        primary: '#111111',
        secondary: '#555555',
        muted: '#888888',
        accent: '#2563EB',
        accentLight: '#EFF6FF',
        success: '#15803D',
        warning: '#B45309',
        danger: '#B91C1C',
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.06)',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

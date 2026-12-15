/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        moneyai: {
          primary: '#00B9F1',
          secondary: '#002970',
          surface: '#F0F9FF',
          ink: '#102A43',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(16, 42, 67, 0.06), 0 4px 14px rgba(0, 41, 112, 0.04)',
        float: '0 10px 30px rgba(0, 41, 112, 0.22)',
      },
    },
  },
  plugins: [],
};

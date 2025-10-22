/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./public/index.html"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        heading: ["Poppins", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Urbanist", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      fontSize: {
        "title-large": ["2.5rem", { lineHeight: "3rem", fontWeight: "700" }],
        "title-medium": ["2rem", { lineHeight: "2.5rem", fontWeight: "700" }],
        "title-small": ["1.5rem", { lineHeight: "2rem", fontWeight: "600" }],
      },
      textShadow: {
        sm: "0 1px 2px rgba(0, 0, 0, 0.2)",
        DEFAULT: "0 2px 4px rgba(0, 0, 0, 0.3)",
        lg: "0 2px 6px rgba(0, 0, 0, 0.5)",
        xl: "0 3px 8px rgba(0, 0, 0, 0.7)",
      },
    },
  },
  plugins: [
    function ({ addUtilities, theme }) {
      const newUtilities = {};
      Object.entries(theme("textShadow")).forEach(([key, value]) => {
        const className =
          key === "DEFAULT" ? "text-shadow" : `text-shadow-${key}`;
        newUtilities[`.${className}`] = { textShadow: value };
      });
      addUtilities(newUtilities);
    },
  ],
};

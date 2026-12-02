import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#071124",
          light: "#0d1d3d",
          deep: "#050c1b",
        },
        cyan: {
          DEFAULT: "#00E5FF",
          50: "#E0FEFF",
          100: "#B3FCFF",
          200: "#66F9FF",
          300: "#33F2FF",
          400: "#00E5FF",
          500: "#00B8CC",
          600: "#008A99",
          700: "#005C66",
          800: "#002E33",
          900: "#001719",
        },
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
    },
  },
  plugins: [],
};
export default config;

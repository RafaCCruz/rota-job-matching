import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: { colors: { brass: { DEFAULT: "#c9932e", hover: "#b07d22" } } } },
  plugins: [],
};
export default config;

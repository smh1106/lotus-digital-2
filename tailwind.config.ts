import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    // The "Nuclear" coverage - Scanning everything
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}", 
    "./src/app/home/**/*.{js,ts,jsx,tsx,mdx}", // <--- EXPLICITLY ADDED YOUR HOME FOLDER
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
      },
    },
  },
  plugins: [],
};
export default config;
import type { Config } from "tailwindcss";
import design from "./replica/design/tailwind.config";

const config: Config = {
  ...design,
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    ...(design.theme ?? {}),
    extend: {
      ...(design.theme?.extend ?? {}),
      keyframes: {
        "spin-slow": { to: { transform: "rotate(360deg)" } },
      },
      animation: {
        "spin-slow": "spin-slow 800ms linear infinite",
      },
    },
  },
};

export default config;

import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "var(--color-bg)",
        "bg-surface": "var(--color-bg-surface)",
        surface: {
          DEFAULT: "var(--color-surface)",
          muted: "var(--color-surface-muted)",
        },
        card: {
          DEFAULT: "var(--color-card)",
          border: "var(--color-card-border)",
        },
        border: {
          DEFAULT: "var(--color-border)",
          input: "var(--color-border-input)",
        },
        text: {
          DEFAULT: "var(--color-text)",
          muted: "var(--color-text-muted)",
        },
        accent: {
          DEFAULT: "var(--color-accent)",
          surface: "var(--color-accent-surface)",
        },
        "on-accent": "var(--color-on-accent)",
        danger: {
          DEFAULT: "var(--color-danger)",
          surface: "var(--color-danger-surface)",
        },
        success: {
          DEFAULT: "var(--color-success)",
          surface: "var(--color-success-surface)",
        },
        warning: {
          DEFAULT: "var(--color-warning)",
          surface: "var(--color-warning-surface)",
        },
        nav: {
          operacao: "var(--color-nav-operacao)",
          "operacao-surface": "var(--color-nav-operacao-surface)",
          cadastros: "var(--color-nav-cadastros)",
          "cadastros-surface": "var(--color-nav-cadastros-surface)",
          atendimento: "var(--color-nav-atendimento)",
          "atendimento-surface": "var(--color-nav-atendimento-surface)",
          catalogo: "var(--color-nav-catalogo)",
          "catalogo-surface": "var(--color-nav-catalogo-surface)",
          financas: "var(--color-nav-financas)",
          "financas-surface": "var(--color-nav-financas-surface)",
          relatorios: "var(--color-nav-relatorios)",
          "relatorios-surface": "var(--color-nav-relatorios-surface)",
          config: "var(--color-nav-config)",
          "config-surface": "var(--color-nav-config-surface)",
        },
        sidebar: {
          DEFAULT: "var(--color-sidebar)",
          border: "var(--color-sidebar-border)",
          text: "var(--color-sidebar-text)",
          muted: "var(--color-sidebar-muted)",
          hover: "var(--color-sidebar-hover)",
          active: "var(--color-sidebar-active)",
          "active-text": "var(--color-sidebar-active-text)",
        },
        overlay: "var(--color-overlay)",
        focus: "var(--color-focus)",
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        mono: ["var(--font-mono)"],
      },
      fontSize: {
        xs: ["var(--text-xs)", { lineHeight: "var(--line-xs)", fontWeight: "var(--weight-xs)" }],
        sm: ["var(--text-sm)", { lineHeight: "var(--line-sm)", fontWeight: "var(--weight-sm)" }],
        base: ["var(--text-base)", { lineHeight: "var(--line-base)", fontWeight: "var(--weight-base)" }],
        lg: ["var(--text-lg)", { lineHeight: "var(--line-lg)", fontWeight: "var(--weight-lg)" }],
        xl: ["var(--text-xl)", { lineHeight: "var(--line-xl)", fontWeight: "var(--weight-xl)" }],
        display: ["var(--text-display)", { lineHeight: "var(--line-display)", fontWeight: "var(--weight-display)" }],
      },
      spacing: {
        0: "var(--space-0)",
        1: "var(--space-1)",
        2: "var(--space-2)",
        3: "var(--space-3)",
        4: "var(--space-4)",
        6: "var(--space-6)",
        8: "var(--space-8)",
        12: "var(--space-12)",
        16: "var(--space-16)",
        header: "var(--layout-header)",
        sidebar: "var(--layout-sidebar)",
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        pill: "var(--radius-pill)",
      },
      boxShadow: {
        card: "var(--shadow-card)",
        pop: "var(--shadow-pop)",
      },
      transitionDuration: {
        fast: "var(--motion-fast)",
        base: "var(--motion-base)",
      },
      transitionTimingFunction: {
        brand: "var(--motion-ease)",
      },
      maxWidth: {
        content: "var(--layout-content-max)",
        auth: "var(--layout-auth-max)",
        onboarding: "var(--layout-onboarding-max)",
      },
      maxHeight: {
        dialog: "var(--layout-dialog-max-height)",
      },
      width: {
        sidebar: "var(--layout-sidebar)",
        "input-sm": "var(--layout-input-sm)",
        "input-md": "var(--layout-input-md)",
        "input-lg": "var(--layout-input-lg)",
        search: "var(--layout-search-width)",
      },
      height: {
        header: "var(--layout-header)",
        row: "var(--layout-row-height)",
        "input-sm": "var(--layout-input-sm)",
        "input-md": "var(--layout-input-md)",
        "input-lg": "var(--layout-input-lg)",
        dialog: "var(--layout-dialog-max-height)",
      },
      minHeight: {
        row: "var(--layout-row-height)",
      },
      screens: {
        sm: "640px",
        md: "768px",
        lg: "1024px",
        xl: "1280px",
      },
      keyframes: {
        "spin-slow": { to: { transform: "rotate(360deg)" } },
      },
      animation: {
        "spin-slow": "spin-slow 800ms linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
# AGENTS.md — cabbage

> This file is intended for AI coding agents. It describes the project architecture, build/runtime conventions, code organization, and security characteristics as they actually exist today. Do not rely on external templates or assumptions.

---

## Project overview

`cabbage` is a small Tauri v2 desktop application for calculating profit/loss when reselling CS:GO/CS2 skins ("CSGO 倒余额计算器"). The UI is styled after a Dell 1996 catalog-era design system, documented in [`DESIGN.md`](./DESIGN.md).

- **Product name:** cabbage
- **Version:** 0.1.0
- **Tauri identifier:** `com.roy.cabbage`
- **Frontend:** React 19 + TypeScript, bundled with Vite 7
- **Backend:** Rust (Tauri 2), `src-tauri/`
- **Package managers:** `bun` is the primary manager (`bun.lock` exists; `tauri.conf.json` uses `bun run dev` / `bun run build`). `package-lock.json` is also present, so `npm` can be used for script parity, but Tauri's lifecycle commands expect `bun`.
- **License/author boilerplate:** Cargo.toml lists `authors = ["you"]`. This is a local/hobby project.

The app has four views: **计算器** (calculator), **历史记录** (history), **参数管理** (params), and **设置** (settings). Data is persisted locally via `@tauri-apps/plugin-store`.

---

## Technology stack

| Layer | Technology | Notes |
|---|---|---|
| Desktop shell | Tauri 2 | WebView-based, Rust backend |
| Frontend framework | React 19.1.0 | Functional components + hooks |
| Language | TypeScript 5.8.x | Strict mode enabled |
| Build tool | Vite 7.0.x | Dev server on fixed port `1420` |
| Backend language | Rust 2021 edition | `src-tauri/src/lib.rs`, `src-tauri/src/main.rs` |
| Storage | `@tauri-apps/plugin-store` | Two JSON files: `skin_records.json`, `app_settings.json` |
| Plugins used | `opener`, `store` | Registered in `src-tauri/src/lib.rs` |

No test framework, linter, or formatter is currently configured.

---

## Build and run commands

All commands are run from the project root.

### Frontend only

```bash
# Install dependencies
bun install

# Start the Vite dev server
bun run dev

# Type-check and build the frontend into ./dist
bun run build

# Preview the built frontend
bun run preview
```

### Tauri desktop app

```bash
# Run the app in development mode (starts Vite + Tauri)
bun run tauri dev

# Build the production Tauri binary/installer
bun run tauri build
```

### Cargo/Rust only

```bash
# Build the Rust crate
cd src-tauri && cargo build

# Run the Rust binary directly (release build disables the console window on Windows)
cargo run
```

### Notes

- `tauri.conf.json` hard-codes `devUrl: http://localhost:1420` and `frontendDist: ../dist`.
- `vite.config.ts` sets `server.port: 1420`, `strictPort: true`, and ignores `src-tauri/**` from file watching.
- `index.html` title is `CSGO 倒余额计算器`.

---

## Code organization

```
cabbage/
├── index.html                 # Vite entry HTML
├── package.json               # Node scripts & dependencies
├── vite.config.ts             # Vite configuration for Tauri
├── tsconfig.json              # Frontend TypeScript config (strict)
├── tsconfig.node.json         # Vite config type-check project reference
├── DESIGN.md                  # Visual design system spec
├── src/
│   ├── main.tsx               # React root render
│   ├── App.tsx                # Shell: banner, sidebar, view routing
│   ├── App.css                # Single global stylesheet implementing DESIGN.md tokens
│   ├── vite-env.d.ts          # Vite client types
│   ├── types/index.ts         # Domain types (SkinRecord, FeeSettings, ViewType, SkinDictionary, etc.)
│   ├── utils/calculate.ts     # Profit/fee calculation logic
│   ├── hooks/
│   │   ├── useSkinRecords.ts  # Load/save skin records from plugin-store
│   │   ├── useSkinDictionary.ts # Load/save skin dictionary (P4) from plugin-store
│   │   └── useAppSettings.ts  # Load/save app settings from plugin-store
│   └── components/
│       ├── Sidebar.tsx
│       ├── CalculatorView.tsx  # Passes dictionary autocomplete to SkinEntryForm
│       ├── SkinEntryForm.tsx   # With autocomplete for series/skin names (P4)
│       ├── HistoryView.tsx
│       ├── SkinRecordList.tsx  # Filters, sorting, aggregation, CSV/JSON export (P5)
│       ├── ParamsView.tsx     # Fee settings + Skin Dictionary editor (P4)
│       └── SettingsView.tsx   # App info + data management (reset dict, export) (P5)
└── src-tauri/
    ├── Cargo.toml             # Rust package manifest
    ├── tauri.conf.json        # Tauri app config
    ├── build.rs               # Tauri build script
    ├── capabilities/default.json
    ├── icons/                 # App bundle icons
    └── src/
        ├── lib.rs             # Tauri setup, plugin registration, greet command
        └── main.rs            # Binary entry point
```

### Module divisions

- **`src/types/`** — Single source of truth for domain models. All records, settings, and UI view names are typed here.
- **`src/utils/`** — Pure business-logic helpers, especially fee/profit calculation.
- **`src/hooks/`** — React hooks that own persistence and state transitions. These are the only places that touch `@tauri-apps/plugin-store`.
- **`src/components/`** — UI components. View components (`*View.tsx`) are thin wrappers around forms/lists. `App.tsx` coordinates view switching and passes data from hooks into views.

### State/persistence

- `useSkinRecords()` manages a list of `SkinRecord` objects in `skin_records.json`.
- `useSkinDictionary()` manages a `SkinDictionary` object in `skin_dictionary.json` (P4).
- `useAppSettings()` manages `AppSettings` (fee rates + default cooldown) in `app_settings.json`.
- Both hooks cache a singleton `Store` instance and immediately persist after every mutation.

---

## Code style guidelines

1. **TypeScript strict mode is required.** `tsconfig.json` enables `strict`, `noUnusedLocals`, `noUnusedParameters`, and `noFallthroughCasesInSwitch`. The project will not build if these are violated.
2. **Functional components and hooks.** All components are functions; state is managed with `useState`, `useEffect`, `useCallback`.
3. **Quote style.** Source files use single quotes for strings; prefer consistency with existing files.
4. **Naming conventions.**
   - React components: PascalCase files and function names (`SkinEntryForm`).
   - Hooks: camelCase prefixed with `use` (`useSkinRecords`).
   - Utility functions: camelCase (`calculate`, `roundTo`).
   - Type definitions: PascalCase interfaces and types (`SkinRecord`, `WearLevel`).
5. **CSS.** Styling lives in `src/App.css`. It uses CSS custom properties (`--primary`, `--tint-sage`, etc.) that mirror the tokens in `DESIGN.md`. New visual elements should reuse existing classes or extend the token system; do not introduce soft shadows, rounded corners, or webfonts inconsistent with the 1996 design system.
6. **Comments.** Many inline/UI labels and comments are in Chinese because the app targets a Chinese-speaking user. Keep existing Chinese copy and comments where they appear. New business-logic comments can be in English or Chinese; follow the surrounding file.
7. **No implicit state sharing.** The two store-backed hooks each own one JSON file; do not add direct store calls outside them.

---

## Testing instructions

The project currently has **no automated test setup**:

- `package.json` does not define a `test` script.
- No test runner (Jest, Vitest, Playwright, etc.) is installed.
- The `.atomcode.md` file mentions `npm test`, but that is boilerplate and will not work as-is.

### Manual testing workflow

1. Run `bun run tauri dev`.
2. Use the **计算器** form to add a skin record.
3. Switch to **历史记录** and verify the record appears with correct expected profit/ROI.
4. Advance your system clock or set cooldown to `0`/`1` to test the "可填写" state, then enter an actual sell price.
5. Switch to **参数管理** and change fee rates / default cooldown; verify persisted values reload after app restart.
6. Use **设置 → 重置所有设置** to confirm settings reset to defaults.

### Adding tests

If you add tests, prefer a Tauri-compatible setup:

- Unit tests for `src/utils/calculate.ts` can use **Vitest** (aligned with Vite).
- End-to-end tests for the desktop shell should use **WebDriver** or Tauri's official testing patterns.
- Do not add a generic Node-based `npm test` script unless it actually runs against the project.

---

## Security considerations

1. **Content Security Policy is disabled.** `tauri.conf.json` sets `"csp": null`. The app only loads local frontend assets, but any future network-enabled feature should define a strict CSP.
2. **Backend surface is minimal.** `src-tauri/src/lib.rs` exposes only one sample command (`greet`) and registers the `opener` and `store` plugins. All business logic, parsing, and persistence serialization run in the frontend.
3. **Capability file.** `src-tauri/capabilities/default.json` grants `core:default`, `opener:default`, and `store:default` to the `main` window. Avoid widening these permissions unless a feature explicitly requires it.
4. **Input validation is frontend-only.** `SkinEntryForm`, `SkinRecordList`, and `ParamsView` use `parseFloat`/`parseInt` and range checks, but there is no backend validation. Treat persisted JSON as untrusted when reading in future Rust code.
5. **Stored data is local.** Records and settings are saved via the Tauri store plugin. No secrets, tokens, or network credentials are present in the codebase.
6. **No unsafe Rust.** The Rust code does not use `unsafe` blocks and relies on Tauri's plugin ecosystem.
7. **React escaping.** User-provided skin names are rendered through JSX and are therefore escaped by React; avoid using `dangerouslySetInnerHTML` for record data.

---

## Deployment / distribution

- Tauri bundling is enabled (`"bundle": { "active": true, "targets": "all" }`).
- `bun run tauri build` produces platform-specific installers/bundles in `src-tauri/target/release/bundle/`.
- The frontend must be built before the Rust build; Tauri's `beforeBuildCommand` handles this automatically.
- No CI/CD configuration, Docker, or deployment scripts exist in the repository.

---

## Useful references

- [`DESIGN.md`](./DESIGN.md) — full visual design tokens and component specs.
- [`package.json`](./package.json) — dependency versions and scripts.
- [`src-tauri/tauri.conf.json`](./src-tauri/tauri.conf.json) — Tauri window, build, and bundle settings.
- [`src-tauri/capabilities/default.json`](./src-tauri/capabilities/default.json) — runtime permissions.

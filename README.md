# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

## Testing / Regression Suite

The project uses [Vitest](https://vitest.dev/) with
[React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
and a `jsdom` environment as a regression-test safety net for future changes.

```bash
npm test            # watch mode (re-runs on change)
npm run test:run    # single run – used by CI
npm run test:coverage   # single run with a coverage report (./coverage)
```

### What is covered

- **`src/lib/calc.ts`** – brew-ratio calculation and formatting.
- **`src/lib/analysis.ts`** – extraction-value / coffee-age data points and the
  least-squares trendline used by the analysis chart.
- **`src/lib/offline.ts`** – the offline pending-operation queue, local cache and
  the sync routine (online/offline behaviour, ordering and failure retention).
- **Hooks** – `useStopwatch`, `useAuth`, `useCoffees`, `useShots`
  (online/offline paths, optimistic updates, error handling).
- **Components & pages** – `TimerBar`, `CoffeeModal`, `AuthPage`, `ShotList`,
  `ShotDetail`, `CoffeesPage`, the multi-step `ShotWizard`, `AnalysisPage`, and an
  `App` smoke test.

### How it works

- Tests live next to the code they cover as `*.test.ts(x)`.
- Supabase is replaced by a chainable manual mock
  (`src/lib/__mocks__/supabase.ts`) where tests stage query results with
  `queueResult(...)`; `idb-keyval` uses an in-memory mock (`__mocks__/idb-keyval.ts`).
- Shared fixtures for `Coffee` / `Shot` objects live in `src/test/fixtures.ts`.
- Tooling: `vitest.config.ts` (jsdom + setup) and `src/test/setup.ts`
  (jest-dom matchers, automatic cleanup).

Every push to `main` / `claude/**` and every pull request runs the suite and a
production build via [`.github/workflows/test.yml`](./.github/workflows/test.yml).

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

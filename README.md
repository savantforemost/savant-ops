# Savant Ops

Admin dashboard for Savant, built from the Figma "SAVANT DESIGN FILE" (page 06 — Admin Dashboard).
Next.js App Router (Cache Components), TypeScript, Tailwind CSS v4, Zustand.

```bash
pnpm install
pnpm dev     # http://localhost:3000
pnpm build
pnpm lint
```

## Styling: one source of truth

All design tokens (colours, fonts, type scale, radii, shadows, layout sizes) live in
`src/app/globals.css` under `@theme`. Tailwind's default colour palette is cleared, so
components can only use token classes such as `bg-brand`, `text-fg-muted`, `rounded-control`,
`text-title` or `w-sidebar`. To change a colour or size, change the token, not the component.

## Data: mock now, real API later

Components never call `fetch` directly. They use `api` from `src/lib/api`:

| File | Purpose |
| --- | --- |
| `lib/api/types.ts` | Domain types (User, Overview, …) |
| `lib/api/config.ts` | Base URL, mock switch, and every endpoint path |
| `lib/api/http.ts` | Fetch client: JSON, errors (`ApiError`), bearer token |
| `lib/api/services/*` | One function per operation; returns mocks or calls the API |
| `lib/api/mock/fixtures.ts` | Example records copied from the Figma screens |

The app serves mock data until the backend is ready. To switch, copy `.env.example` to
`.env.local` and set:

```bash
NEXT_PUBLIC_API_URL=https://api.example.com
NEXT_PUBLIC_USE_MOCKS=false
```

Then check `endpoints` in `config.ts` and the types in `types.ts` against the backend contract.
Once auth exists, register the token with `setAuthTokenGetter(() => token)`.

## Structure

```
src/app/(admin)/       routes; each page renders a feature view
src/features/<name>/   screen-level components (overview, users, …)
src/components/ui/     shared primitives (Button, Tabs, StatusBadge, …)
src/components/layout/ sidebar, top bar, page header
src/config/navigation  sidebar items and groups
src/stores/            Zustand stores (UI state)
```

## Status

Built: tokens, app shell with collapsible sidebar, Overview, Users list.
Placeholders: Professionals, Identity checks, Jobs, Service catalogue, Payments, Disputes,
Support, Audit log, Settings, plus record details, drawers and dialogs.

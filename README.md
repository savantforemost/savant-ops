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
| `lib/api/mock/db.ts` | In-memory database seeded with the example records from Figma |
| `lib/api/mock/guard.ts` | Permission checks and audit entries, mirroring the backend |

The app serves mock data until the backend is ready. Mock actions really change the data
(suspend, restore, delete, create, certify, invite, change role…), are checked against the
current role, and write audit-log entries. Changes last until the page is reloaded. To switch, copy `.env.example` to
`.env.local` and set:

```bash
NEXT_PUBLIC_API_URL=https://api.example.com
NEXT_PUBLIC_USE_MOCKS=false
```

Then check `endpoints` in `config.ts` and the types in `types.ts` against the backend contract.
List endpoints receive `page`, `pageSize`, `search` and filters as repeated query parameters
(`?status=open&status=expired`). Errors should return JSON `{ "message": "…" }`; the message is
shown in the action's result dialog (e.g. "Deletion blocked").
The top search bar calls `GET /admin/search?q=…&limit=…`, which should return
`SearchResult[]` (see `types.ts`), scoped to the signed-in admin's role. The Overview reads
`GET /admin/overview`; with mocks it is calculated live from the mock records, so it changes
as you create users, certify professionals, etc.
Once auth exists, register the token with `setAuthTokenGetter(() => token)`; the signed-in
admin and role come from `GET /admin/me`.

## Roles

Super admin, Administrator and Viewer, as in the Figma "Roles & permissions" matrix
(`src/lib/permissions.ts`). The UI hides what a role cannot do; the backend must enforce the
same rules. With mock data, switch roles from the workspace menu (top of the sidebar) under
"Preview as". That switch does not appear when using the real API.

## Structure

```
src/app/(admin)/       routes; each page renders a feature view
src/features/<name>/   screens, drawers and dialogs per area
src/components/list/   ListScreen: tabs, filters, table, pagination
src/components/record/ record page layouts (header, cards, back button)
src/components/ui/     primitives (Button, Badge, ActionDialog, Drawer, DataTable…)
src/components/session SessionProvider (current admin) and RouteGuard
src/config/            navigation and every status label / badge colour
src/stores/            Zustand stores (UI, mock role, data refresh)
```

## Status

Built from the Figma export: every list screen, record page, drawer, confirmation and result
dialog, filter panel, settings (General, Team, Sessions), roles, and the Viewer screens.

Disabled until designed: Export, Add service, Edit service, Review decision.

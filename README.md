# CampManager web

The CampManager web app, for camp staff and for campers. React, TypeScript, Vite and Tailwind. It needs the `campmanager-api` server, and the two are released together.

## Run it on your computer

```
pnpm install
pnpm dev
```

It opens at `http://localhost:5173` and calls the server at `http://localhost:5000`. To use another server, put its address in `.env` as `VITE_API_BASE_URL`. The address is fixed when the app is built, so set it before building a release.

## Check it

```
pnpm lint
pnpm type-check
pnpm test
pnpm build
```

Tests run against a pretend server in `src/test/server.ts`. No real data is touched.

## Find your way around

| Where | What |
|---|---|
| `src/routes.tsx` | Every page and its address, and where old addresses now lead |
| `src/pages/public/` | What campers and parents see |
| `src/pages/camp/` | The pages inside a camp |
| `src/pages/org/` | Camps, team, churches and settings |
| `src/components/ui/` | The shared buttons, fields, lists and dialogs |
| `src/lib/access.ts` | Which pages each person is shown |
| `src/hooks/useData.ts` | Reading from and saving to the server |

## Keep to these

- **Colours, type and spacing** come from the names in `tailwind.config.cjs` and `src/index.css`. The main colour is set by each organisation, so never write a colour into a page.
- **Every page works at 390px wide.** Anything that can be pressed is at least 44px high.
- **Hiding a page is not protection.** The server decides who may do what. Its rules are in `docs/access-and-money-rules.md` in the API repository.

# In2Eat

A Progressive Web App for **recipes**, **takeout menus** and **food and drink delivery services**, generated as a static site from schema-validated YAML.

- `apps/web`: Next.js (App Router, static export) PWA
- `packages/content-schema`: Zod schemas, YAML loader and validator CLI
- `packages/search-index`: build-time search index and in-browser searcher
- `packages/design-tokens`: typed design tokens compiled to CSS custom properties
- `packages/api-contract`: the account API's schema (Zod, with a generated `openapi.json`) and its version
- `packages/api-mock`: that API in memory, for tests and local development
- `packages/api-client`: the typed client the web app calls it with
- `packages/api-conformance`: black-box tests any implementation of the API must pass
- `content/`: the data, one YAML file per entry

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the design and phased plan.

## Getting started

Requires Node 22+ and pnpm 10.

```sh
pnpm install
pnpm dev               # http://localhost:3000
pnpm build             # static site in apps/web/out
pnpm test              # unit tests
pnpm validate:content  # check every YAML file against its schema
pnpm conformance       # API conformance suite against the mock API
pnpm mock-api          # the mock API on http://127.0.0.1:4010/api
```

## Configuration

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_ORIGIN` | Public origin for canonical links, share previews and the sitemap (default `https://hynding.github.io`) |
| `NEXT_PUBLIC_BASE_PATH` | Path prefix when served from a sub-path, e.g. `/in2eat` on GitHub Pages |
| `NEXT_PUBLIC_GITHUB_REPO` | `owner/name` that submissions open issues and pull requests against (default `hynding/in2eat`) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Enables Google sign-in and Drive settings sync |

## Account API

The site is static and works with no backend. Accounts are an optional API, described in
`packages/api-contract`: every operation, its request and response schemas, and `CONTRACT_VERSION`.
`openapi.json` there is generated (`pnpm --filter @in2eat/api-contract openapi`) and a test fails
when it is stale.

`pnpm conformance` runs the suite in `packages/api-conformance` against the mock. To run it against
a real server, name it: `IN2EAT_API_URL=https://api.example.com pnpm conformance`. The suite only
makes HTTP requests and registers the accounts it needs, so the backend's own repository runs this
same command against its build. A change to the API starts here: the contract, the mock and the
suite change together, and the backend follows.

## Contributing content

Add a YAML file under `content/<collection>/`, or use the **Contribute** page on the site, which validates your entry and opens a pull request for you. See [content/README.md](content/README.md).

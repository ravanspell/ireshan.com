Welcome to my portfolio. This repository is multipurpose — it serves as my official portfolio and provides a solid template to create anyone's portfolio or small to medium sized SaaS application. This template includes an admin panel, Blog CMS and login system.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Project structure

The site is a single Next.js app, so there is no separate `backend/` folder. The split between server and client code is made per import, not per folder. `src/lib/composition.ts` and every `<domain>.module.ts` start with `import 'server-only'`, so the build fails if a client component imports them, and the controllers, services and repositories they build are only reachable from the server.

```
src/
├── app/                         # routes only
│   ├── page.tsx                 # portfolio home page
│   ├── blog/                    # public blog: index and [slug]
│   ├── login/
│   ├── admin/                   # dashboard (drafts, editor), signed-in users only
│   └── actions/                 # Server Actions, one file per domain
├── modules/<domain>/            # ai-writing, auth, media, post, rate-limit, tag, user
│   ├── <domain>.dto.ts
│   ├── <domain>.model.ts
│   ├── <domain>.controller.ts
│   ├── <domain>.service.ts
│   ├── <domain>.repository.ts
│   └── <domain>.module.ts
├── lib/
│   ├── composition.ts           # composition root: wires the modules, exports controllers
│   ├── core/                    # BaseController, BaseService, BaseRepository
│   ├── auth/                    # @Authenticated(), session store, login redirects
│   ├── supabase/                # browser, server and proxy clients, session policy
│   ├── ai/                      # LLM client
│   ├── constants/               # routes, rate limits, media, code languages
│   ├── db.ts                    # Prisma client
│   └── *.ts                     # helpers: slug, date, errors, editor content and tools
├── components/                  # atomic design
│   ├── atoms/
│   ├── molecules/
│   ├── organisms/
│   └── templates/
├── hooks/                       # client React hooks
├── styles/                      # Tailwind theme and Editor.js styles
├── generated/prisma/            # Prisma client, created by `prisma generate` (not committed)
└── proxy.ts                     # refreshes the session, sends anonymous visitors to /login
prisma/                          # schema.prisma and migrations
scripts/new-module.mjs           # module generator (`npm run new:module`)
```

### Request flow

```
Server Component page ───────────────────────┐
                                             ├──> controller ──> service ──> repository ──> Prisma
Client component ──> Server Action ──────────┘    (@lib/composition)
                     (app/actions/)
```

Server Component pages import a controller from `@lib/composition` and call it directly. Client components can't import `@lib/composition`, so they call a Server Action in `app/actions/`, which forwards to the same controller.

### `app/`

Routing only. Pages and layouts get their data from a controller, never from a service, repository or Prisma directly. Every file in `app/actions/` starts with `'use server'`, and each function it exports is a public endpoint.

### `modules/<domain>/`

Each module owns one domain. Calls go one way: controller → service → repository.

| File                     | Purpose                                                                                                                                                | Imported by                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| `<domain>.dto.ts`        | Zod schemas for the module's input and the types inferred from them.                                                                                   | Server and client, so forms reuse the same validation |
| `<domain>.model.ts`      | Domain types and the functions that map Prisma rows to them.                                                                                           | Server, and client components through `import type`   |
| `<domain>.controller.ts` | Validates input against the dto schema, calls the service, revalidates pages after a write and returns a `ControllerResult`. Extends `BaseController`. | `@lib/composition`                                    |
| `<domain>.service.ts`    | Business logic. Methods that need a signed-in user are marked `@Authenticated()`. Extends `BaseService`.                                               | The module's controller, and other modules' services  |
| `<domain>.repository.ts` | Database access through Prisma. Only the service calls it. Extends `BaseRepository`.                                                                   | The module's service                                  |
| `<domain>.module.ts`     | Factory that builds the module's classes from the dependencies it's given.                                                                             | `@lib/composition`                                    |

Not every module has every file:

- `user` and `rate-limit` have no controller or dto, because only other modules use them.
- `auth`, `media` and `ai-writing` have no repository, because they talk to Supabase or the LLM instead of Prisma.

### `lib/`

Shared code for the whole app.

- `composition.ts` is the composition root. It creates each module in dependency order, passes it the services it depends on, installs the session check that `@Authenticated()` uses, and exports only the controllers.
- `core/` holds the base classes that controllers, services and repositories extend.
- `auth/`, `supabase/`, `ai/`, `request/` and `db.ts` are server infrastructure. Modules use them. Components never import them, except for the browser client in `supabase/client.ts`.
- The remaining files are pure helpers that both client and server can import, such as `slug.ts`, `date.ts`, `errors.ts` and the Editor.js helpers.

### `components/`

Components follow atomic design, from smallest to largest:

- `atoms/`: single elements such as `Button`, `Tag` and `Typography`. The lowercase files (`button.tsx`, `sidebar.tsx`, ...) are generated by the shadcn/ui CLI, which writes to this folder (see `components.json`). Regenerate them with the CLI instead of editing them by hand.
- `molecules/`: small groups of atoms, such as `BlogPostCard` and `LoginForm`.
- `organisms/`: page sections, such as `NavBar`, `BlogEditor` and `ExperienceSection`.
- `templates/`: the layout of a whole page. A page fetches the data and renders its template.

Each component has its own folder, with its Storybook story beside it (`npm run storybook`).

### Path aliases

Import through the aliases in `tsconfig.json` instead of relative paths: `@/*` for `src/*`, plus `@lib/*`, `@modules/*`, `@atoms/*`, `@molecules/*`, `@organisms/*`, `@templates/*`, `@hooks/*`, `@styles/*` and `@generated/*`.

### Rules

- Client components never import `@lib/composition` or a module's controller, service or repository. They call a Server Action. They may import a module's `dto.ts` for validation, and types from its `model.ts` with `import type`.
- Pages and Server Actions use the controllers exported from `@lib/composition`. They never create a service or repository themselves.
- Only `composition.ts` connects modules. A module gets the services it depends on through its factory's arguments, never by importing another module's instance.
- Classes built in `composition.ts` live for the whole server process and are shared by all requests, so they must not keep per-request state on `this`.
- `proxy.ts` only redirects page requests. It is not an authorisation boundary: Server Actions can be called from any route, so services check the session with `@Authenticated()`.

### Adding a feature

1. Run `npm run new:module -- <domain>` to create `src/modules/<domain>/` and its Server Action (see [Generating a module](#generating-a-module)).
2. Add the page under `app/`. Pages under `admin/` need a signed-in user. A new public route must also be added to `PUBLIC_ROUTE_ACCESS` in `src/lib/routes.ts`.
3. Add its components to the matching folder in `components/`, and a template in `components/templates/` for the page layout.

### Generating a module

`npm run new:module` creates a new module that already follows the repo's conventions and is wired into the app. A request flows Server Action → controller → service → repository, and every file the script writes compiles and passes lint as is.

```bash
npm run new:module -- invoice-item
```

The `--` passes the name and options to the script instead of to npm.

For `invoice-item`, it creates these files in `src/modules/invoice-item/`:

| File                         | Contains                                                                                                |
| ---------------------------- | ------------------------------------------------------------------------------------------------------- |
| `invoice-item.dto.ts`        | The Zod schema for the input, with a placeholder `name` field.                                          |
| `invoice-item.repository.ts` | Database access. Its `create` method throws until the Prisma model exists, so nothing pretends to save. |
| `invoice-item.service.ts`    | Business logic. `createInvoiceItem` requires a signed-in user (`@Authenticated()`).                     |
| `invoice-item.controller.ts` | Validates the input against the schema, then calls the service.                                         |
| `invoice-item.module.ts`     | The factory that builds the module's classes.                                                           |

It also creates the Server Action `createInvoiceItemAction` in `src/app/actions/invoice-item.ts`. In `src/lib/composition.ts`, it adds the module's import, its factory call and the `invoiceItemController` export.

#### Options

| Option            | Use it when                                                                                                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `--no-repository` | The module doesn't use the database, for example because it calls an outside API.                                                                                              |
| `--no-controller` | Only other modules use it, not pages or actions. It isn't added to `composition.ts`: the script prints the lines to add, because you choose which modules receive its service. |
| `--dry-run`       | You want to see what it would create, without writing anything.                                                                                                                |
| `-h`, `--help`    | You want the usage summary.                                                                                                                                                    |

Names must be kebab-case, such as `invoice` or `invoice-item`. The script refuses a name that already has a module, is a JavaScript reserved word, or is already used in `composition.ts`. It never overwrites a file.

#### After it runs

The script prints these next steps for a module with a repository:

1. Add the model to `prisma/schema.prisma`. The script prints an example that follows the existing models' conventions. Then run `npx prisma migrate dev --name add_invoice_item`.
2. Replace the stub in `invoice-item.repository.ts` with a Prisma query through `this.db.invoiceItem`.
3. Replace the placeholder `name` field in `invoice-item.dto.ts` with the real fields.
4. Call `createInvoiceItemAction` from a page or form.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

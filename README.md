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

The site is a single Next.js app, so there is no separate `backend/` folder. The split between server and client code is made per import, not per folder. `src/lib/composition.ts` and every `<domain>.module.ts` start with `import 'server-only'`, so the build fails if a client component imports them, and the controllers, services and repositories they build are only reachable from the server. The one split made by folder is `frontend/`: helpers that only the UI uses, kept out of the shared `lib/`.

```
src/
├── app/                         # routes only
│   ├── page.tsx                 # portfolio home page
│   ├── blog/                    # public blog: index and [slug]
│   ├── login/
│   ├── admin/                   # dashboard (drafts, editor, settings), signed-in users; actions need permissions
│   └── actions/                 # Server Actions, one file per domain
├── modules/<domain>/            # ai-writing, auth, media, permission, post, rate-limit, role, tag, user
│   ├── <domain>.dto.ts
│   ├── <domain>.model.ts
│   ├── <domain>.controller.ts
│   ├── <domain>.service.ts
│   ├── <domain>.repository.ts
│   └── <domain>.module.ts
├── lib/
│   ├── composition.ts           # composition root: wires the modules, exports controllers
│   ├── core/                    # BaseController, BaseService, BaseRepository
│   ├── auth/                    # @Authenticated(), access policy, session store, login redirects
│   ├── supabase/                # browser, server and proxy clients, session policy
│   ├── ai/                      # LLM client
│   ├── constants/               # routes, rate limits, media, code languages, permissions
│   ├── db.ts                    # Prisma client
│   ├── errors/                  # error classes and error codes, for server and client
│   └── *.ts                     # helpers: slug, date, editor content and tools
├── frontend/                    # helpers only the UI uses, e.g. client-side error handling
├── components/                  # atomic design
│   ├── atoms/
│   ├── molecules/
│   ├── organisms/
│   ├── templates/
│   └── providers/               # app-wide providers mounted in the root layout
├── hooks/                       # client React hooks
├── styles/                      # Tailwind theme and Editor.js styles
├── generated/prisma/            # Prisma client, created by `prisma generate` (not committed)
└── proxy.ts                     # refreshes the session, sends anonymous visitors to /login
prisma/                          # schema files (schema, roles, permissions) and migrations
prisma/reference/                # data every environment needs, applied on each deploy
prisma/fixtures/local/           # data for the local Docker stack only
scripts/db/                      # SQL applier, database lint, Vercel build command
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

| File                     | Purpose                                                                                                                                                                                                                                    | Imported by                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| `<domain>.dto.ts`        | Zod schemas for the module's input and the types inferred from them.                                                                                                                                                                       | Server and client, so forms reuse the same validation |
| `<domain>.model.ts`      | Domain types and the functions that map Prisma rows to them.                                                                                                                                                                               | Server, and client components through `import type`   |
| `<domain>.controller.ts` | Validates input against the dto schema, calls the service, revalidates pages after a write and returns a `ControllerResult`. Checks access with `@Authenticated()` (see [Access control](#access-control-rbac)). Extends `BaseController`. | `@lib/composition`                                    |
| `<domain>.service.ts`    | Business logic, with no permission checks, so any feature can reuse it. Extends `BaseService`.                                                                                                                                             | The module's controller, and other modules' services  |
| `<domain>.repository.ts` | Database access through Prisma. Only the service calls it. Extends `BaseRepository`.                                                                                                                                                       | The module's service                                  |
| `<domain>.module.ts`     | Factory that builds the module's classes from the dependencies it's given.                                                                                                                                                                 | `@lib/composition`                                    |

Not every module has every file:

- `user`, `rate-limit`, `permission` and `role` have no controller or dto, because only other modules (and `composition.ts`) use them.
- `auth`, `media` and `ai-writing` have no repository, because they talk to Supabase or the LLM instead of Prisma.

### `lib/`

Shared code for the whole app.

- `composition.ts` is the composition root. It creates each module in dependency order, passes it the services it depends on, installs the session check and access resolver that `@Authenticated()` uses, and exports only the controllers.
- `core/` holds the base classes that controllers, services and repositories extend.
- `auth/`, `supabase/`, `ai/`, `request/` and `db.ts` are server infrastructure. Modules use them. Components never import them, except for the browser client in `supabase/client.ts` and the pure redirect rules in `auth/redirect.ts`.
- The remaining files are pure helpers that both client and server can import, such as `slug.ts`, `date.ts`, `errors/` and the Editor.js helpers. New helpers that only the UI uses go in `frontend/` instead.

### `frontend/`

Helpers that only the UI uses. Components, hooks and pages import them; `modules/` and `lib/` never do. `error-handling/failure.ts` has `orThrow`, which turns a failed `ControllerResult` into an `ActionError` for a `catch` to pass to `useHandleError()`.

### `components/`

Components follow atomic design, from smallest to largest:

- `atoms/`: single elements such as `Button`, `Tag` and `Typography`. The lowercase files (`button.tsx`, `sidebar.tsx`, ...) are generated by the shadcn/ui CLI, which writes to this folder (see `components.json`). Regenerate them with the CLI instead of editing them by hand.
- `molecules/`: small groups of atoms, such as `BlogPostCard` and `LoginForm`.
- `organisms/`: page sections, such as `NavBar`, `BlogEditor` and `ExperienceSection`.
- `templates/`: the layout of a whole page. A page fetches the data and renders its template.
- `providers/`: app-wide providers the root layout mounts, such as `ErrorProvider`.

Each component has its own folder, with its Storybook story beside it (`npm run storybook`).

### Path aliases

Import through the aliases in `tsconfig.json` instead of relative paths: `@/*` for `src/*`, plus `@lib/*`, `@modules/*`, `@frontend/*`, `@atoms/*`, `@molecules/*`, `@organisms/*`, `@templates/*`, `@hooks/*`, `@styles/*` and `@generated/*`.

### Rules

- Client components never import `@lib/composition` or a module's controller, service or repository. They call a Server Action. They may import a module's `dto.ts` for validation, and types from its `model.ts` with `import type`.
- Pages and Server Actions use the controllers exported from `@lib/composition`. They never create a service or repository themselves.
- Only `composition.ts` connects modules. A module gets the services it depends on through its factory's arguments, never by importing another module's instance.
- Classes built in `composition.ts` live for the whole server process and are shared by all requests, so they must not keep per-request state on `this`.
- `proxy.ts` only redirects page requests. It is not an authorisation boundary: Server Actions can be called from any route, so controllers check access with `@Authenticated()`.

### Access control (RBAC)

Permissions are assigned to roles. Users get roles, and can also be granted individual permissions directly. A user's effective permissions are their roles' permissions plus their direct grants.

| Where                                     | What                                                                                                                                                 |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/constants/permissions.ts`        | `PERMISSIONS`: every permission key. Roles aren't defined in code; they live in the database.                                                        |
| `modules/permission`                      | `permissions` and `user_permissions` (direct grants). Schema: `prisma/permissions.prisma`.                                                           |
| `modules/role`                            | `roles`, `role_permissions` and `user_roles`. Schema: `prisma/roles.prisma`.                                                                         |
| `src/lib/auth/authenticated.decorator.ts` | `@Authenticated()`.                                                                                                                                  |
| `src/lib/auth/auth-utils.ts`              | `currentUser()`, plus the session check composition installs.                                                                                        |
| `src/lib/auth/permission-utils.ts`        | `currentAccess()`, `hasPermissions()`, `hasAnyRole()` and `assertPermissions()` for in-method checks, plus the access resolver composition installs. |
| `src/lib/auth/access-policy.ts`           | The rules, as pure functions.                                                                                                                        |

Access is checked in controllers only. Services stay free of auth checks, so any feature can call them. Put `@Authenticated()` on every controller method that isn't public:

```ts
@Authenticated()                                                                            // any signed-in user
@Authenticated({ permissions: [PERMISSIONS.POST_DELETE] })                                  // all listed permissions
@Authenticated({ roles: ['admin', 'editor'] })                                              // any listed role
@Authenticated({ roles: ['admin'], permissions: [PERMISSIONS.POST_PUBLISH] })               // both
@Authenticated({ roles: ['admin'], permissions: [PERMISSIONS.POST_PUBLISH], match: 'any' }) // either
```

A refused call resolves with a failure result instead of throwing: `code: 'UNAUTHORIZED'` (401) with no session, `code: 'FORBIDDEN'` (403) without access. Access is read from the database on every call, so a change applies to the user's next request.

When the rule depends on the input or stored data, check inside the controller method, within `run()`. For example, `PostController` requires `post:publish` only when a save changes whether the post is live:

```ts
if (published !== current) assertPermissions(PERMISSIONS.POST_PUBLISH); // FORBIDDEN result
```

#### Managing roles and permissions

- **Reference data** (see [Database changes](#database-changes)): `prisma/reference/10_permissions.sql` holds the permission catalog and `20_roles.sql` the built-in roles. Every deploy applies them: `admin` always holds every permission, and `editor` is created with its starting grants if it doesn't exist yet.
- **Adding a permission**: add it to `PERMISSIONS` and as a row in `prisma/reference/10_permissions.sql`, require it with `@Authenticated({ permissions: [...] })`, and run `npm run db:reference`. `admin` gets it automatically. To give it to a role that already exists, such as `editor`, write a migration that inserts into `role_permissions`.
- **Renaming or removing a permission**: write a migration that runs `UPDATE` or `DELETE` on `permissions`, and make the matching change in `PERMISSIONS` and `10_permissions.sql`. A rename through `UPDATE` keeps every grant of it.
- **Changes for one user** (their roles, custom roles, direct grants): until the admin UI exists, SQL on `user_roles`, `roles`, `role_permissions` and `user_permissions`, run with `npx prisma db execute --stdin` against that database.

Without a role or grant, a signed-in user can reach no admin data. The local Docker stack comes with an admin login, `test@example.com` / `password123` (`prisma/fixtures/local/10_test_user.sql`). Any other environment gets its first admin by hand, once, after they have signed up. With `DIRECT_URL` pointing at that database:

```bash
npx prisma db execute --stdin <<'SQL'
INSERT INTO user_roles (user_id, role_id)
SELECT u.id::text, r.id
FROM auth.users u
JOIN roles r ON r.name = 'admin'
WHERE lower(u.email) = lower('you@example.com')
ON CONFLICT DO NOTHING;
SQL
```

### Adding a feature

1. Run `npm run new:module -- <domain>` to create `src/modules/<domain>/` and its Server Action (see [Generating a module](#generating-a-module)).
2. Add the page under `app/`. Pages under `admin/` need a signed-in user. A new public route must also be added to `PUBLIC_ROUTE_ACCESS` in `src/lib/routes.ts`.
3. Add its components to the matching folder in `components/`, and a template in `components/templates/` for the page layout.
4. Put its schema and data changes where [Database changes](#database-changes) says.

### Generating a module

`npm run new:module` creates a new module that already follows the repo's conventions and is wired into the app. A request flows Server Action → controller → service → repository, and every file the script writes compiles and passes lint as is.

```bash
npm run new:module -- invoice-item
```

The `--` passes the name and options to the script instead of to npm.

For `invoice-item`, it creates these files in `src/modules/invoice-item/`:

| File                         | Contains                                                                                                                                                                   |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `invoice-item.dto.ts`        | The Zod schema for the input, with a placeholder `name` field.                                                                                                             |
| `invoice-item.repository.ts` | Database access. Its `create` method throws until the Prisma model exists, so nothing pretends to save.                                                                    |
| `invoice-item.service.ts`    | Business logic, with no auth checks.                                                                                                                                       |
| `invoice-item.controller.ts` | Validates the input against the schema, then calls the service. `createInvoiceItem` requires a signed-in user (`@Authenticated()`); swap in a permission once you add one. |
| `invoice-item.module.ts`     | The factory that builds the module's classes.                                                                                                                              |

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
2. Replace the stub in `invoice-item.repository.ts` with a Prisma query through `this.tx.invoiceItem`.
3. Replace the placeholder `name` field in `invoice-item.dto.ts` with the real fields.
4. Call `createInvoiceItemAction` from a page or form.

## Database changes

Schema and data reach every environment through three folders. Each kind of change has one home.

| Folder                   | Holds                                                                                  | Applied                             | Command                         |
| ------------------------ | -------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------- |
| `prisma/migrations/`     | Schema changes, and data changes tied to a point in schema history                     | Once per database, in order         | `npx prisma migrate deploy`     |
| `prisma/reference/`      | Data every environment needs and the code owns: catalogs, built-in roles, plans, flags | On every deploy, as one transaction | `npm run db:reference`          |
| `prisma/fixtures/<env>/` | Data for one environment only, such as local test users                                | Only in that environment            | `npm run db:fixtures` (`local`) |

`npm run db:deploy` runs `prisma migrate deploy`, then `npm run db:reference`. Every environment uses it: Vercel production builds, the Docker stack, and manual runs. `npm run db:status` shows the migrations a database is missing.

### Where a change goes

| I need to…                                                  | Do this                                                                                             |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Add or change a table or column                             | Edit the schema, then `npx prisma migrate dev --name <name>`                                        |
| Change existing data once: backfill, rename, move or delete | `npx prisma migrate dev --create-only --name <name>`, then write the SQL in the new `migration.sql` |
| Ship data that every environment needs                      | Add or edit `prisma/reference/NN_<domain>.sql`                                                      |
| Add data for local development                              | Add `prisma/fixtures/local/NN_<name>.sql`                                                           |
| Drop or rename something the live code uses                 | Spread it over deploys: add the new shape, backfill, switch the code, then remove the old shape     |

### Rules

**Migrations**

- Never edit, rename or delete a migration once it is merged. The Database workflow fails a pull request that does. Fix forward with a new migration.
- Every migration must work with the code that is live now. Production applies it before the new code goes live, and Vercel can roll the code back without touching the database.
- Data SQL in a migration may only touch tables that exist wherever migrations run, including the empty shadow database `migrate dev` replays them in. That rules out user data such as `auth.users`.
- Every new table gets `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`, so Supabase's REST API can't reach it.
- Keep large backfills (many rows, long locks) out of migrations, because a deploy waits for them. Run them as batched jobs instead.

**Reference data**

- One domain per file, named `NN_<domain>.sql`. Files run in name order, so a file can rely on lower-numbered ones: `20_roles.sql` grants permissions that `10_permissions.sql` creates.
- Every file must be safe to run any number of times. Use `INSERT ... ON CONFLICT`.
- Choose one of two patterns for each set of rows, and say which in a comment:
  - **Enforced** (`ON CONFLICT ... DO UPDATE`): the file owns the values, and each deploy overwrites changes made at runtime.
  - **Default** (`ON CONFLICT DO NOTHING`): the row is created once, and changes made at runtime survive. Insert child rows only when the parent was just created, as `editor` does in `20_roles.sql`.
- Insert and update only. Deleting or renaming a row that other data may point at is a migration.
- No `BEGIN`, `COMMIT` or `ROLLBACK`. `scripts/db/apply-sql.sh` runs the whole folder as one transaction, so a failing statement applies nothing.
- Reference data isn't part of the migrations, so squashing old migrations into a new baseline later loses none of it.

**Fixtures**

- Never run a fixtures folder against a database outside its environment. `npm run db:fixtures` refuses any database whose host isn't local (`db` or `localhost`), because the local fixtures hold an admin login with a known password.
- Fixtures may write Supabase Auth's tables (`auth.users`, `auth.identities`) to create logins. They follow the GoTrue version pinned in `docker-compose.yml`, so check them when upgrading it.

### Checks

`npm run db:lint` checks file names and transaction statements, without a database. On every pull request, the Database workflow (`.github/workflows/db.yml`) also:

1. fails if a migration that is already on the base branch was changed;
2. starts the Docker stack's database, runs `npm run db:deploy` on it, then runs `npm run db:reference` again to prove it can repeat;
3. fails if the Prisma schema has a change that no migration makes.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

`vercel.json` sets the build command to `scripts/db/vercel-build.sh`. On production deployments it runs `npm run db:deploy`, then builds. Preview deployments only build, so a pull request never changes the production database.

In the Vercel project's Production environment, besides the variables in `.env.example`:

- Set `DIRECT_URL` to the Supabase **session pooler** URL (port 5432). Migrations can't run through the transaction pooler in `DATABASE_URL`, and Vercel builds can't reach Supabase's IPv6-only direct host. The build stops if it is missing.
- Keep "Automatically expose System Environment Variables" on (the default), so the build can read `VERCEL_ENV`.

When a database gets RBAC for the first time, assign its first admin before the code goes live, so you aren't locked out: with `DIRECT_URL` pointing at that database, run `npm run db:deploy`, then the first-admin SQL in [Managing roles and permissions](#managing-roles-and-permissions).

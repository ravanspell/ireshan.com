#!/usr/bin/env node
/**
 * Scaffolds a module in src/modules/<name>/ and wires it into the composition
 * root, following the repo's layering:
 *
 *   Server Action -> controller -> service -> repository
 *
 * Usage: npm run new:module -- <name> [--no-repository] [--no-controller] [--dry-run]
 *
 * Everything it writes compiles and passes lint as is. The one stub is the
 * repository's `create`, which throws until the Prisma model exists.
 */
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import * as prettier from 'prettier';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const COMPOSITION = 'src/lib/composition.ts';

const USAGE = `Usage: npm run new:module -- <name> [options]

Creates src/modules/<name>/ and wires it into ${COMPOSITION}.

  <name>             kebab-case, e.g. invoice or invoice-item

Options:
  --no-repository    no database access (e.g. the module calls an outside API)
  --no-controller    used only by other modules, not by app/. Not wired for
                     you: pass its service to the modules that need it.
  --dry-run          print what would change and write nothing
  -h, --help         show this help`;

// The name becomes a variable in the composition root, so it can't be one of these.
const RESERVED = new Set(
  `await break case catch class const continue debugger default delete do else enum
  export extends false finally for function if implements import in instanceof
  interface let new null package private protected public return static super
  switch this throw true try typeof var void while with yield`.split(/\s+/),
);

function fail(message) {
  console.error(`new:module: ${message}`);
  process.exit(1);
}

// ---------- Input ----------

function parseCli() {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        'no-repository': { type: 'boolean', default: false },
        'no-controller': { type: 'boolean', default: false },
        'dry-run': { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h', default: false },
      },
    });
  } catch (error) {
    fail(`${error.message}\n\n${USAGE}`);
  }

  const { values, positionals } = parsed;
  if (values.help) {
    console.log(USAGE);
    process.exit(0);
  }
  if (positionals.length !== 1) fail(`expected one module name.\n\n${USAGE}`);

  return {
    name: positionals[0],
    hasRepository: !values['no-repository'],
    hasController: !values['no-controller'],
    dryRun: values['dry-run'],
  };
}

/** Every spelling of the module name the templates need. */
function namesFor(name) {
  if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name)) {
    fail(
      `"${name}" must be kebab-case: lowercase letters and digits, words joined by "-" (e.g. invoice-item).`,
    );
  }

  const words = name.split('-');
  const capitalize = (word) => word[0].toUpperCase() + word.slice(1);
  const pascal = words.map(capitalize).join('');
  const camel = pascal[0].toLowerCase() + pascal.slice(1);
  if (RESERVED.has(camel)) fail(`"${name}" is a reserved word in JavaScript. Pick another name.`);

  return {
    name, // invoice-item
    pascal, // InvoiceItem
    camel, // invoiceItem
    label: words.join(' '), // invoice item
    title: words.map(capitalize).join(' '), // Invoice Item
    snake: words.join('_'), // invoice_item
  };
}

// ---------- Templates ----------

function dtoFile(n) {
  return `import { z } from 'zod';

/**
 * Create ${n.title} Schema
 * Validation for creating a new ${n.label}
 *
 * TODO: replace \`name\` with the fields a client sends.
 */
export const create${n.pascal}Schema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name must be less than 100 characters'),
});

/**
 * Type Definitions
 */
export type Create${n.pascal}Dto = z.infer<typeof create${n.pascal}Schema>;
`;
}

function repositoryFile(n) {
  return `import type { Db } from '@lib/db';
import { BaseRepository } from '@lib/core/base.repository';
import type { Create${n.pascal}Dto } from './${n.name}.dto';

/**
 * ${n.title} Repository
 * Handles data access for ${n.label} records. Private to this module: other
 * modules go through \`${n.pascal}Service\`.
 */
export class ${n.pascal}Repository extends BaseRepository {
  constructor(private db: Db) {
    super();
  }

  /**
   * Create a new ${n.label}.
   *
   * TODO: add \`model ${n.pascal}\` to prisma/schema.prisma, run
   * \`npx prisma migrate dev --name add_${n.snake}\`, then replace the body with
   * \`return this.db.${n.camel}.create({ data });\`
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- stub; goes with the TODO above
  public async create(data: Create${n.pascal}Dto): Promise<never> {
    throw new Error('${n.pascal}Repository.create is not implemented yet');
  }
}
`;
}

function serviceFile(n, { hasRepository }) {
  const imports = [
    `import { BaseService } from '@lib/core/base.service';`,
    ...(hasRepository ? [`import { ${n.pascal}Repository } from './${n.name}.repository';`] : []),
    `import type { Create${n.pascal}Dto } from './${n.name}.dto';`,
  ].join('\n');

  const body = hasRepository
    ? `  constructor(private ${n.camel}Repository: ${n.pascal}Repository) {
    super();
  }

  /** Create a new ${n.label}. Access is checked by the controller. */
  public async create${n.pascal}(data: Create${n.pascal}Dto) {
    return this.${n.camel}Repository.create(data);
  }`
    : `  /**
   * Create a new ${n.label}. Access is checked by the controller.
   *
   * TODO: implement. This module has no repository, so the work happens here
   * (e.g. a call to an outside API) or in another module's service.
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- stub; goes with the TODO above
  public async create${n.pascal}(data: Create${n.pascal}Dto): Promise<never> {
    throw new Error('${n.pascal}Service.create${n.pascal} is not implemented yet');
  }`;

  const privacy = hasRepository
    ? `\n *\n * Other modules use this service, never \`${n.pascal}Repository\`.`
    : '';

  return `${imports}

/**
 * ${n.title} Service
 * Contains business logic for ${n.label} operations${privacy}
 */
export class ${n.pascal}Service extends BaseService {
${body}
}
`;
}

function controllerFile(n) {
  return `import { Authenticated } from '@lib/auth/authenticated.decorator';
import { BaseController } from '@lib/core/base.controller';
import { ${n.pascal}Service } from './${n.name}.service';
import { create${n.pascal}Schema } from './${n.name}.dto';

/**
 * ${n.title} Controller
 * Handles Server Actions for ${n.label} operations
 */
export class ${n.pascal}Controller extends BaseController {
  constructor(private ${n.camel}Service: ${n.pascal}Service) {
    super();
  }

  // ---------- Writes ----------

  /**
   * Create a new ${n.label}
   * Server Action handler. Once a page shows ${n.label} records, call
   * \`this.revalidate(...)\` with its path after the write.
   *
   * TODO: require a permission: add one to \`PERMISSIONS\` in
   * src/lib/constants/permissions.ts, then use
   * \`@Authenticated({ permissions: [PERMISSIONS.<KEY>] })\`.
   */
  @Authenticated()
  public create${n.pascal}(input: unknown) {
    return this.runValidated(create${n.pascal}Schema, input, 'Failed to create ${n.label}', (data) =>
      this.${n.camel}Service.create${n.pascal}(data),
    );
  }
}
`;
}

function moduleFile(n, { hasRepository, hasController }) {
  const imports = [
    `import 'server-only';`,
    '',
    ...(hasRepository ? [`import type { Db } from '@lib/db';`] : []),
    ...(hasController ? [`import { ${n.pascal}Controller } from './${n.name}.controller';`] : []),
    ...(hasRepository ? [`import { ${n.pascal}Repository } from './${n.name}.repository';`] : []),
    `import { ${n.pascal}Service } from './${n.name}.service';`,
  ].join('\n');

  const service = hasRepository
    ? `new ${n.pascal}Service(new ${n.pascal}Repository(db))`
    : `new ${n.pascal}Service()`;
  const body = hasController
    ? `  const service = ${service};
  return { controller: new ${n.pascal}Controller(service) };`
    : `  return { service: ${service} };`;

  return `${imports}

/** Wires the ${n.name} module. Called once, by \`@lib/composition\`. */
export function create${n.pascal}Module(${hasRepository ? '{ db }: { db: Db }' : ''}) {
${body}
}
`;
}

function actionFile(n) {
  return `'use server';

import { ${n.camel}Controller } from '@lib/composition';

/**
 * Server Action: Create ${n.title}
 *
 * \`${n.pascal}Controller\` checks access and validates \`input\` against
 * \`create${n.pascal}Schema\`.
 */
export async function create${n.pascal}Action(input: unknown) {
  return ${n.camel}Controller.create${n.pascal}(input);
}
`;
}

// ---------- Composition root ----------

function indexesOf(lines, pattern) {
  return lines.flatMap((line, index) => (pattern.test(line) ? [index] : []));
}

/** Inserts `line` among `indexes` (a sorted block of lines) in sorted order. */
function insertSorted(lines, indexes, line) {
  const before = indexes.find((index) => lines[index] > line);
  lines.splice(before ?? indexes.at(-1) + 1, 0, line);
}

/**
 * Adds the module's import, factory call and controller export to the
 * composition root's source. Returns `null` if the file no longer has the
 * expected shape, so the caller can print the lines instead.
 */
function wireComposition(source, n, { hasRepository }) {
  const lines = source.split('\n');

  const imports = indexesOf(lines, /^import \{ create\w+Module \} from '@modules\/[^']+';$/);
  const exports = indexesOf(lines, /^export const \w+Controller = \w+\.controller;$/);
  const factoryCalls = indexesOf(lines, /^const \w+ = create\w+Module\(/);
  if (!imports.length || !exports.length || !factoryCalls.length) return null;

  // A factory call can wrap over several lines; it ends at the line closing it.
  let lastCallEnd = factoryCalls.at(-1);
  while (lastCallEnd < lines.length && !lines[lastCallEnd].trimEnd().endsWith(');')) lastCallEnd++;
  if (lastCallEnd === lines.length) return null;

  // Bottom of the file first, so the earlier indexes stay valid.
  insertSorted(lines, exports, `export const ${n.camel}Controller = ${n.camel}.controller;`);
  // Appended last: it depends only on `db`, which is built before every module.
  lines.splice(
    lastCallEnd + 1,
    0,
    `const ${n.camel} = create${n.pascal}Module(${hasRepository ? '{ db }' : ''});`,
  );
  insertSorted(
    lines,
    imports,
    `import { create${n.pascal}Module } from '@modules/${n.name}/${n.name}.module';`,
  );

  return lines.join('\n');
}

// ---------- Output ----------

async function format(relPath, source) {
  const filepath = path.join(ROOT, relPath);
  const config = (await prettier.resolveConfig(filepath)) ?? {};
  return prettier.format(source, { ...config, filepath });
}

function plural(word) {
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ies`;
  if (/(s|x|z|ch|sh)$/.test(word)) return `${word}es`;
  return `${word}s`;
}

function nextSteps(n, { hasRepository, hasController }, wired) {
  const steps = [];

  if (hasRepository) {
    steps.push(`Add the table to prisma/schema.prisma, for example:

       model ${n.pascal} {
         id        String   @id @default(uuid())
         name      String
         createdAt DateTime @default(now()) @map("created_at")

         @@map("${plural(n.snake)}")
       }

     then run: npx prisma migrate dev --name add_${n.snake}`);
    steps.push(
      `Replace the stub in src/modules/${n.name}/${n.name}.repository.ts with a query through this.db.${n.camel}.`,
    );
  } else {
    steps.push(`Implement create${n.pascal} in src/modules/${n.name}/${n.name}.service.ts.`);
  }

  steps.push(
    `Set the real fields in create${n.pascal}Schema (src/modules/${n.name}/${n.name}.dto.ts).`,
  );

  if (!hasController) {
    steps.push(`Wire it in ${COMPOSITION}, after the modules it uses:

       import { create${n.pascal}Module } from '@modules/${n.name}/${n.name}.module';
       const ${n.camel} = create${n.pascal}Module(${hasRepository ? '{ db }' : ''});

     then pass ${n.camel}.service to the modules that need it.`);
  } else if (!wired) {
    steps.push(`${COMPOSITION} has changed shape, so it wasn't edited. Add:

       import { create${n.pascal}Module } from '@modules/${n.name}/${n.name}.module';
       const ${n.camel} = create${n.pascal}Module(${hasRepository ? '{ db }' : ''});
       export const ${n.camel}Controller = ${n.camel}.controller;

     then add a Server Action in src/app/actions/${n.name}.ts that calls ${n.camel}Controller.`);
  } else {
    steps.push(`Call create${n.pascal}Action (src/app/actions/${n.name}.ts) from a page or form.`);
  }

  return steps.map((step, index) => `  ${index + 1}. ${step}`).join('\n');
}

// ---------- Main ----------

async function main() {
  const options = parseCli();
  const n = namesFor(options.name);

  const moduleDir = `src/modules/${n.name}`;
  const actionPath = `src/app/actions/${n.name}.ts`;
  if (existsSync(path.join(ROOT, moduleDir))) fail(`${moduleDir} already exists.`);
  if (options.hasController && existsSync(path.join(ROOT, actionPath))) {
    fail(`${actionPath} already exists.`);
  }

  const composition = await readFile(path.join(ROOT, COMPOSITION), 'utf8');
  if (new RegExp(`\\b${n.camel}\\b`).test(composition)) {
    fail(`"${n.camel}" is already used in ${COMPOSITION}. Pick another name.`);
  }

  const files = [
    [`${moduleDir}/${n.name}.dto.ts`, dtoFile(n)],
    ...(options.hasRepository ? [[`${moduleDir}/${n.name}.repository.ts`, repositoryFile(n)]] : []),
    [`${moduleDir}/${n.name}.service.ts`, serviceFile(n, options)],
    ...(options.hasController ? [[`${moduleDir}/${n.name}.controller.ts`, controllerFile(n)]] : []),
    [`${moduleDir}/${n.name}.module.ts`, moduleFile(n, options)],
  ];

  // The action imports the wired controller, so it only exists once the root exports it.
  const wired = options.hasController ? wireComposition(composition, n, options) : null;
  if (wired) files.push([actionPath, actionFile(n)]);

  // Format everything before writing anything, so a failure leaves no half-made module.
  const outputs = await Promise.all(
    files.map(async ([relPath, source]) => [relPath, await format(relPath, source)]),
  );
  const formattedComposition = wired ? await format(COMPOSITION, wired) : null;

  const verb = options.dryRun ? 'Would create' : 'Created';
  if (!options.dryRun) {
    await mkdir(path.join(ROOT, moduleDir), { recursive: true });
    for (const [relPath, source] of outputs) {
      // `wx` refuses to overwrite, even if a file appeared since the checks above.
      await writeFile(path.join(ROOT, relPath), source, { flag: 'wx' });
    }
    if (formattedComposition) await writeFile(path.join(ROOT, COMPOSITION), formattedComposition);
  }

  console.log(`\n${verb}:`);
  for (const [relPath] of outputs) console.log(`  ${relPath}`);
  if (formattedComposition) {
    console.log(
      `\n${options.dryRun ? 'Would wire' : 'Wired'} ${n.camel}Controller into ${COMPOSITION}`,
    );
  }
  console.log(`\nNext steps:\n${nextSteps(n, options, Boolean(wired))}\n`);
}

await main();

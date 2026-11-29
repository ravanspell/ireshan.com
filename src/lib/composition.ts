import 'server-only';

/**
 * Composition root.
 *
 * - Each module wires its own classes in `<name>.module.ts`; this file only
 *   connects modules to each other.
 * - Modules are created in dependency order. A module can only use one created
 *   above it, so a dependency cycle is a compile error.
 * - Installs the session check used by `@Authenticated()`.
 * - Exports only controllers, for use in `app/`.
 *
 * Lifetimes:
 * - Singleton (the default): everything here is built once per server process
 *   and shared by all requests, so classes must not keep per-request state on
 *   `this`.
 * - Transient: inject a factory and call it per use, e.g.
 *   `new ExportService(() => new CsvWriter())`.
 * - Per request: don't build objects per request. Read request data through
 *   `AsyncLocalStorage` (see `currentUser()` in `@lib/auth/authenticated`) or
 *   Next's `cookies()`.
 */

import { installSessionCheck } from '@lib/auth/authenticated';
import { db } from '@lib/db';
import { Llm } from '@lib/ai/llm';

import { createAiWritingModule } from '@modules/ai-writing/ai-writing.module';
import { createAuthModule } from '@modules/auth/auth.module';
import { createMediaModule } from '@modules/media/media.module';
import { createPostModule } from '@modules/post/post.module';
import { createRateLimitModule } from '@modules/rate-limit/rate-limit.module';
import { createTagModule } from '@modules/tag/tag.module';
import { createUserModule } from '@modules/user/user.module';

// ---------- Infrastructure (`db` is the process-wide pool) ----------

const llm = new Llm();

// ---------- Modules, in dependency order ----------

const rateLimit = createRateLimitModule({ db });
const user = createUserModule({ db });
const tag = createTagModule({ db });
const auth = createAuthModule({ rateLimitService: rateLimit.service });
const post = createPostModule({ db, tagService: tag.service, userService: user.service });
const media = createMediaModule();
const aiWriting = createAiWritingModule({ llm });

// `@Authenticated()` fails closed until this runs. It runs as soon as this
// module is evaluated, and services are only reachable through the controllers
// exported below, so no decorated method can be called before it.
installSessionCheck(() => auth.service.getCurrentUser());

// ---------- Controllers: the entry points `app/` imports ----------

export const aiWritingController = aiWriting.controller;
export const authController = auth.controller;
export const mediaController = media.controller;
export const postController = post.controller;
export const tagController = tag.controller;

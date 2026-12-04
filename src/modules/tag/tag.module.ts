import 'server-only';

import type { Db } from '@lib/db';
import { singleton } from '@lib/core/scope';
import { TagController } from './tag.controller';
import { TagRepository } from './tag.repository';
import { TagService } from './tag.service';

/** Wires the tag module. Called once, by `@lib/composition`. */
export function createTagModule({ db }: { db: Db }) {
  const repo = singleton(() => new TagRepository(db));
  const service = singleton(() => new TagService(repo));
  return { service, controller: singleton(() => new TagController(service)) };
}

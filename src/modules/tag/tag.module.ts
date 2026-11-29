import 'server-only';

import type { Db } from '@lib/db';
import { TagController } from './tag.controller';
import { TagRepository } from './tag.repository';
import { TagService } from './tag.service';

/** Wires the tag module. Called once, by `@lib/composition`. */
export function createTagModule({ db }: { db: Db }) {
  const service = new TagService(new TagRepository(db));
  return { service, controller: new TagController(service) };
}

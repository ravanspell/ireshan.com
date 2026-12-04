import 'server-only';

import type { Db } from '@lib/db';
import type { TagService } from '@modules/tag/tag.service';
import type { UserService } from '@modules/user/user.service';
import { singleton } from '@lib/core/scope';
import { PostController } from './post.controller';
import { PostRepository } from './post.repository';
import { PostService } from './post.service';

/** Wires the post module. Called once, by `@lib/composition`. */
export function createPostModule({
  db,
  tagService,
  userService,
}: {
  db: Db;
  tagService: TagService;
  userService: UserService;
}) {
  const repo = singleton(() => new PostRepository(db));
  const service = singleton(() => new PostService(repo, tagService, userService));
  return { controller: singleton(() => new PostController(service)) };
}

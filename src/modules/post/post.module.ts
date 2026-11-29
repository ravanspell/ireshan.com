import 'server-only';

import type { Db } from '@lib/db';
import type { TagService } from '@modules/tag/tag.service';
import type { UserService } from '@modules/user/user.service';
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
  const service = new PostService(new PostRepository(db), tagService, userService);
  return { controller: new PostController(service) };
}

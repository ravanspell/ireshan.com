import 'server-only';

import { singleton } from '@lib/core/scope';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';

/** Wires the media module. Called once, by `@lib/composition`. */
export function createMediaModule() {
  const service = singleton(() => new MediaService());
  return { controller: singleton(() => new MediaController(service)) };
}

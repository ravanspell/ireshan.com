import 'server-only';

import { MediaController } from './media.controller';
import { MediaService } from './media.service';

/** Wires the media module. Called once, by `@lib/composition`. */
export function createMediaModule() {
  return { controller: new MediaController(new MediaService()) };
}

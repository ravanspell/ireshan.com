import 'server-only';

import type { Llm } from '@lib/ai/llm';
import { singleton } from '@lib/core/scope';
import { AiWritingController } from './ai-writing.controller';
import { AiWritingService } from './ai-writing.service';

/** Wires the ai-writing module. Called once, by `@lib/composition`. */
export function createAiWritingModule({ llm }: { llm: Llm }) {
  const service = singleton(() => new AiWritingService(llm));
  return { controller: singleton(() => new AiWritingController(service)) };
}

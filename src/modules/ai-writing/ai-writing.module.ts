import 'server-only';

import type { Llm } from '@lib/ai/llm';
import { AiWritingController } from './ai-writing.controller';
import { AiWritingService } from './ai-writing.service';

/** Wires the ai-writing module. Called once, by `@lib/composition`. */
export function createAiWritingModule({ llm }: { llm: Llm }) {
  return { controller: new AiWritingController(new AiWritingService(llm)) };
}

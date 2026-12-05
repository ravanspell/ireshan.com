import { Llm, type LlmMessage } from '@lib/ai/llm';
import type { GenerateParagraphDto } from './ai-writing.dto';
import { BaseService } from '@lib/core/base.service';

const SYSTEM_PROMPT = `
You are a writing assistant for a personal technical blog.
The author gives you an idea and you write one or two paragraphs for it, in the first person, in a clear and direct voice.
When they ask for changes, return the complete revised text.
Reply with the paragraphs only - plain text, no headings, lists, markdown or commentary. S
eparate paragraphs with a blank line.`;

/**
 * AI Writing Service
 * Writes and refines paragraphs from the author's idea.
 */
export class AiWritingService extends BaseService {
  constructor(private llm: Llm) {
    super();
  }

  /** Calls the LLM with the idea and any prior revision turns. */
  public async generateParagraph({ idea, revisions }: GenerateParagraphDto): Promise<string> {
    // The idea, then each earlier draft followed by the feedback on it.
    return this.llm.complete([
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: idea },
      ...revisions.flatMap<LlmMessage>(({ text, feedback }) => [
        { role: 'assistant', content: text },
        { role: 'user', content: feedback },
      ]),
    ]);
  }
}

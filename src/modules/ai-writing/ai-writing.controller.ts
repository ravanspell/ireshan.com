import { BaseController } from '@lib/core/base.controller';
import { AiWritingService } from './ai-writing.service';
import { generateParagraphSchema } from './ai-writing.dto';
import { Authenticated } from '@lib/auth/authenticated.decorator';
import { PERMISSIONS } from '@lib/constants/permissions';

/**
 * AI Writing Controller
 * Handles Server Actions for the editor's writing assistant
 */
export class AiWritingController extends BaseController {
  constructor(private aiWritingService: AiWritingService) {
    super();
  }

  /** Writes a paragraph for the editor from the author's prompt. */
  @Authenticated({ permissions: [PERMISSIONS.AI_GENERATE] })
  public generateParagraph(input: unknown) {
    return this.runValidated(generateParagraphSchema, input, 'Failed to generate text', (data) =>
      this.aiWritingService.generateParagraph(data),
    );
  }
}

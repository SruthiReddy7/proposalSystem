import { BaseAgent, AgentContext, AgentResult } from './BaseAgent';
import { BUSINESS_ANALYST_SYSTEM_PROMPT, BUSINESS_ANALYST_HUMAN_PROMPT } from '../prompts/businessAnalyst.prompt';
import { Requirements } from '../models/Requirements.model';

export class BusinessAnalystAgent extends BaseAgent {
  constructor() {
    super('business_analyst_agent');
  }

  getSystemPrompt(): string {
    return BUSINESS_ANALYST_SYSTEM_PROMPT;
  }

  async process(context: AgentContext): Promise<AgentResult> {
    const startTime = Date.now();

    try {
      this.emitProgress(context.projectId, 'Parsing uploaded requirement document…', 5);

      const { output, tokensUsed } = await this.runChain(
        this.getSystemPrompt(),
        BUSINESS_ANALYST_HUMAN_PROMPT,
        { requirements: context.requirements, projectId: context.projectId }
      );

      this.emitProgress(context.projectId, 'Extracting functional and non-functional requirements…', 40);

      const parsed = this.parseJSON<{
        brd: object;
        srs: object;
        userStories: object[];
        gapAnalysis: object[];
      }>(output);

      this.emitProgress(context.projectId, 'Generating BRD and SRS documents…', 70);

      if (parsed) {
        await Requirements.findOneAndUpdate(
          { projectId: context.projectId },
          {
            projectId: context.projectId,
            organizationId: context.organizationId,
            brd: parsed.brd,
            srs: parsed.srs,
            userStories: parsed.userStories,
            gapAnalysis: parsed.gapAnalysis,
            rawAnalysis: output,
            tokensUsed,
            processingTimeMs: Date.now() - startTime,
          },
          { upsert: true, new: true }
        );
      }

      this.emitProgress(context.projectId, 'Business analysis complete — BRD and SRS generated', 100);

      return {
        success: true,
        data: parsed,
        rawOutput: output,
        tokensUsed,
        processingTimeMs: Date.now() - startTime,
      };
    } catch (error) {
      const err = error as Error;
      return {
        success: false,
        rawOutput: '',
        tokensUsed: 0,
        processingTimeMs: Date.now() - startTime,
        error: err.message,
      };
    }
  }
}

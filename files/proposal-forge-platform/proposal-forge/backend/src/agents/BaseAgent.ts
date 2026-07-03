import { ChatOpenAI } from '@langchain/openai';
import { ChatPromptTemplate, SystemMessagePromptTemplate, HumanMessagePromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { logger } from '../utils/logger';
import { io } from '../index';

export interface AgentContext {
  projectId: string;
  organizationId: string;
  requirements: string;
  previousOutputs?: Record<string, unknown>;
}

export interface AgentResult<T = unknown> {
  success: boolean;
  data?: T;
  rawOutput: string;
  tokensUsed: number;
  processingTimeMs: number;
  error?: string;
}

export abstract class BaseAgent {
  protected name: string;
  protected llm: ChatOpenAI;
  protected outputParser: StringOutputParser;

  constructor(name: string) {
    this.name = name;
    this.llm = new ChatOpenAI({
      modelName: process.env.OPENAI_MODEL || 'gpt-4o',
      temperature: parseFloat(process.env.OPENAI_TEMPERATURE || '0.3'),
      maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS || '4096'),
      openAIApiKey: process.env.OPENAI_API_KEY,
    });
    this.outputParser = new StringOutputParser();
  }

  abstract getSystemPrompt(): string;
  abstract process(context: AgentContext): Promise<AgentResult>;

  protected async runChain(systemPrompt: string, humanPrompt: string, variables: Record<string, string>): Promise<{ output: string; tokensUsed: number }> {
    const promptTemplate = ChatPromptTemplate.fromMessages([
      SystemMessagePromptTemplate.fromTemplate(systemPrompt),
      HumanMessagePromptTemplate.fromTemplate(humanPrompt),
    ]);

    const chain = promptTemplate.pipe(this.llm).pipe(this.outputParser);

    const output = await chain.invoke(variables);

    // Estimate token usage (rough calculation)
    const tokensUsed = Math.ceil((systemPrompt + humanPrompt + output).length / 4);

    return { output, tokensUsed };
  }

  protected emitProgress(projectId: string, message: string, progress: number): void {
    io.to(`project:${projectId}`).emit('agent:progress', {
      agent: this.name,
      message,
      progress,
      timestamp: new Date().toISOString(),
    });
    logger.info(`[${this.name}] ${message} (${progress}%)`);
  }

  protected parseJSON<T>(raw: string): T | null {
    try {
      // Strip markdown code fences if present
      const cleaned = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      return JSON.parse(cleaned) as T;
    } catch (err) {
      logger.warn(`[${this.name}] Failed to parse JSON output`, err);
      return null;
    }
  }

  getName(): string {
    return this.name;
  }
}

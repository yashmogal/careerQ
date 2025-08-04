import { OpenAI } from 'openai';

const openai = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY || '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',
});

export class LangChainService {
  private model = 'qwen/qwen-2.5-72b-instruct';

  async generateEmbedding(text: string): Promise<number[]> {
    try {
      // For now, we'll use a simple text-based similarity
      // In production, use proper embedding models
      const response = await openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: text,
      });
      return response.data[0].embedding;
    } catch (error) {
      console.error('Embedding generation failed:', error);
      // Fallback to simple vector for demo
      return Array.from({ length: 1536 }, () => Math.random());
    }
  }

  async chunkText(text: string, chunkSize: number = 1000): Promise<string[]> {
    const chunks = [];
    for (let i = 0; i < text.length; i += chunkSize) {
      chunks.push(text.slice(i, i + chunkSize));
    }
    return chunks;
  }

  async generateResponse(query: string, context: string[]): Promise<string> {
    try {
      const contextText = context.join('\n\n');
      const prompt = `You are CareerQ, an intelligent career assistant. Use the following job role information to answer the user's question about career opportunities and requirements.

Context:
${contextText}

Question: ${query}

Please provide a helpful, accurate response based on the context provided. If the context doesn't contain enough information, say so and provide general career advice.`;

      const response = await openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are CareerQ, a helpful career intelligence assistant that provides guidance on internal career opportunities, skill development, and career transitions.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 500,
        temperature: 0.7,
      });

      return response.choices[0]?.message?.content || 'I apologize, but I cannot generate a response at this time.';
    } catch (error) {
      console.error('LLM response generation failed:', error);
      return 'I apologize, but I cannot generate a response at this time. Please try again later.';
    }
  }

  async generateSkillGapAnalysis(currentSkills: string[], targetRole: string, requiredSkills: string[]): Promise<{
    missingSkills: string[];
    roadmap: Array<{ step: string; skills: string[]; timeline: string }>;
  }> {
    const missingSkills = requiredSkills.filter(skill => 
      !currentSkills.some(current => 
        current.toLowerCase().includes(skill.toLowerCase()) || 
        skill.toLowerCase().includes(current.toLowerCase())
      )
    );

    try {
      const prompt = `Create a career roadmap for someone with these current skills: ${currentSkills.join(', ')}, who wants to become a ${targetRole}. They need to develop these missing skills: ${missingSkills.join(', ')}.

Provide a step-by-step roadmap with 3-4 phases, each including:
- Step description
- Skills to focus on
- Estimated timeline

Format as JSON with this structure:
{
  "roadmap": [
    {
      "step": "Phase 1: Foundation Building",
      "skills": ["skill1", "skill2"],
      "timeline": "3-6 months"
    }
  ]
}`;

      const response = await openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a career development expert. Provide structured, actionable career roadmaps in JSON format.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 800,
        temperature: 0.3,
      });

      const content = response.choices[0]?.message?.content;
      if (content) {
        try {
          const parsed = JSON.parse(content);
          return {
            missingSkills,
            roadmap: parsed.roadmap || []
          };
        } catch (parseError) {
          console.error('Failed to parse roadmap JSON:', parseError);
        }
      }
    } catch (error) {
      console.error('Roadmap generation failed:', error);
    }

    // Fallback roadmap
    return {
      missingSkills,
      roadmap: [
        {
          step: "Phase 1: Foundation Skills",
          skills: missingSkills.slice(0, 2),
          timeline: "3-6 months"
        },
        {
          step: "Phase 2: Advanced Development",
          skills: missingSkills.slice(2, 4),
          timeline: "6-12 months"
        },
        {
          step: "Phase 3: Role Transition",
          skills: ["Leadership", "Domain Knowledge"],
          timeline: "12-18 months"
        }
      ]
    };
  }
}

export const langchainService = new LangChainService();

import { OpenAI } from 'openai';

const openai = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY || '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',
});

export class LangChainService {
  private model = 'qwen/qwen-2.5-72b-instruct';

  async generateEmbedding(text: string): Promise<number[]> {
    try {
      // Use a simple hash-based embedding for demo purposes
      // This avoids the embedding API issues
      const hash = this.simpleTextHash(text);
      return Array.from({ length: 1536 }, (_, i) => 
        Math.sin(hash + i) * 0.1 + Math.cos(hash * 2 + i) * 0.1
      );
    } catch (error) {
      console.error('Embedding generation failed:', error);
      // Fallback to simple vector for demo
      return Array.from({ length: 1536 }, () => Math.random());
    }
  }

  private simpleTextHash(text: string): number {
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  async chunkText(text: string, chunkSize: number = 1000): Promise<string[]> {
    const chunks = [];
    for (let i = 0; i < text.length; i += chunkSize) {
      chunks.push(text.slice(i, i + chunkSize));
    }
    return chunks;
  }

  async generateResponse(query: string, context: string[], conversationHistory: Array<{role: string, content: string}> = []): Promise<string> {
    try {
      // Filter out corrupted or non-text context
      const cleanContext = context.filter(text => 
        text && 
        text.length > 10 && 
        !text.includes('') && 
        !text.includes('%PDF') &&
        !/^[^a-zA-Z]*$/.test(text) // Avoid purely non-alphabetic strings
      );

      const messages = [
        {
          role: 'system',
          content: 'You are CareerQ, a helpful career intelligence assistant that provides guidance on career opportunities, skill development, and career transitions. Provide clear, practical advice based on the conversation context.'
        },
        ...conversationHistory.slice(-6), // Keep last 6 messages for context
        {
          role: 'user',
          content: cleanContext.length > 0 ? 
            `Based on the following information, please answer my question about careers:

Context: ${cleanContext.slice(0, 3).join('\n\n')}

Question: ${query}` :
            `Please answer my career-related question: ${query}`
        }
      ];

      const response = await openai.chat.completions.create({
        model: this.model,
        messages,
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
      const prompt = `
Analyze the skill gap between current and required skills for the role "${targetRole}".

Current Skills: ${currentSkills.join(', ')}
Required Skills: ${requiredSkills.join(', ')}
Missing Skills: ${missingSkills.join(', ')}

Create a detailed learning roadmap. Respond ONLY with valid JSON in this exact format (no markdown, no code blocks):
{
  "roadmap": [
    {
      "step": "Phase 1: Foundation Building",
      "skills": ["skill1", "skill2"],
      "timeline": "3-6 months",
      "description": "Focus on building core competencies",
      "resources": ["Online courses", "Practice projects"]
    }
  ]
}

Provide 3-4 phases with realistic timelines and specific actionable steps. Focus on the missing skills: ${missingSkills.join(', ')}.`;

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
import { LlmModelOption } from '../models/llm-provider.model';

export const LLM_MODELS: LlmModelOption[] = [
  // Gemini
  {
    provider: 'gemini',
    value: 'gemini-2.5-flash-lite',
    label: 'Gemini 2.5 Flash Lite',
  },
  {
    provider: 'gemini',
    value: 'gemini-2.5-flash',
    label: 'Gemini 2.5 Flash',
  },
  {
    provider: 'gemini',
    value: 'gemini-1.5-pro',
    label: 'Gemini 1.5 Pro',
  },

  // OpenAI
  {
    provider: 'openai',
    value: 'gpt-4o-mini',
    label: 'ChatGPT 4o Mini',
  },

  // Future-ready examples (keep disabled until needed)
  {
    provider: 'openai',
    value: 'gpt-4.1-mini',
    label: 'ChatGPT 4.1 Mini',
    
  },
  {
    provider: 'openai',
    value: 'gpt-4.1',
    label: 'ChatGPT 4.1',
    
  },
  {
    provider: 'claude',
    value: 'claude-3-5-sonnet',
    label: 'Claude 3.5 Sonnet',
    
  },
];
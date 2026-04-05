export type LlmProvider = 'gemini' | 'openai' | 'claude';

export interface ProviderApiKeys {
  gemini: string;
  openai: string;
  claude: string;
}

export interface LlmModelOption {
  provider: string;
  label: string;
  value: string;
}

export const LLM_PROVIDER_OPTIONS: { provider:string;  label: string; value: LlmProvider }[] = [
  { provider: 'Google', label: 'Google Gemini', value: 'gemini' },
  { provider: 'OPENAI', label: 'OpenAI ChatGPT', value: 'openai' },
  { provider: 'Anthropic', label: 'Anthropic Claude', value: 'claude' },
];

export const LLM_MODELS: Record<LlmProvider, LlmModelOption[]> = {
  gemini: [
    { provider: 'Google', label: 'Gemini 2.5 Flash Lite', value: 'gemini-2.5-flash-lite' },
    { provider: 'Google', label: 'Gemini 2.5 Flash', value: 'gemini-2.5-flash' },
    { provider: 'Google', label: 'Gemini 1.5 Pro', value: 'gemini-1.5-pro' },
  ],
  openai: [
    { provider: 'OPENAI', label: 'GPT-4o Mini', value: 'gpt-4o-mini' },
    { provider: 'OPENAI', label: 'GPT-4o', value: 'gpt-4o' },
    { provider: 'OPENAI', label: 'GPT-4.1 Mini', value: 'gpt-4.1-mini' },
  ],
  claude: [
    { provider: 'Anthropic', label: 'Claude 3.5 Sonnet', value: 'claude-3-5-sonnet' },
    { provider: 'Anthropic', label: 'Claude 3 Opus', value: 'claude-3-opus' },
  ],
};
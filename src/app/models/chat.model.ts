import { MultiTestCaseResponse } from './test-case.model';

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  role: ChatRole;
  text: string;
  timestamp: string;
  result?: MultiTestCaseResponse | null;
}
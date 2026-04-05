import { Injectable, signal } from '@angular/core';
import { ChatMessage } from '../models/test-case.model';
import { ProviderApiKeys, LlmProvider } from '../models/llm-provider.model';

@Injectable({
  providedIn: 'root',
})
export class AppStateService {
  private readonly STORAGE_KEYS = {
    providerApiKeys: 'therapies-provider-api-keys',
    selectedModel: 'therapies-selected-model',
    selectedProvider: 'therapies-selected-provider',
    chatHistory: 'therapies-chat-history',
    attachmentText: 'therapies-attachment-text',
    attachmentDesc: 'therapies-attachment-desc',
  };

  readonly providerApiKeys = signal<ProviderApiKeys>(this.loadProviderApiKeys());

  readonly selectedProvider = signal<LlmProvider>(
    (localStorage.getItem(this.STORAGE_KEYS.selectedProvider) as LlmProvider) || 'gemini'
  );

  readonly selectedModel = signal<string>(
    localStorage.getItem(this.STORAGE_KEYS.selectedModel) || 'gemini-2.5-flash-lite'
  );

  readonly chatHistory = signal<ChatMessage[]>(this.loadChatHistory());
  readonly loading = signal(false);

  readonly attachmentText = signal(
    localStorage.getItem(this.STORAGE_KEYS.attachmentText) || ''
  );

  readonly attachmentDesc = signal(
    localStorage.getItem(this.STORAGE_KEYS.attachmentDesc) || ''
  );

  private loadProviderApiKeys(): ProviderApiKeys {
    const raw = localStorage.getItem(this.STORAGE_KEYS.providerApiKeys);

    if (!raw) {
      return {
        gemini: '',
        openai: '',
        claude: '',
      };
    }

    try {
      return JSON.parse(raw) as ProviderApiKeys;
    } catch {
      return {
        gemini: '',
        openai: '',
        claude: '',
      };
    }
  }

  private loadChatHistory(): ChatMessage[] {
    const raw = localStorage.getItem(this.STORAGE_KEYS.chatHistory);
    if (!raw) return [];

    try {
      return JSON.parse(raw) as ChatMessage[];
    } catch {
      return [];
    }
  }

  saveApiKey(provider: LlmProvider, key: string): void {
    const updated = {
      ...this.providerApiKeys(),
      [provider]: key,
    };

    this.providerApiKeys.set(updated);
    localStorage.setItem(this.STORAGE_KEYS.providerApiKeys, JSON.stringify(updated));
  }

  clearApiKey(provider: LlmProvider): void {
    const updated = {
      ...this.providerApiKeys(),
      [provider]: '',
    };

    this.providerApiKeys.set(updated);
    localStorage.setItem(this.STORAGE_KEYS.providerApiKeys, JSON.stringify(updated));
  }

  setSelectedProvider(provider: LlmProvider): void {
    this.selectedProvider.set(provider);
    localStorage.setItem(this.STORAGE_KEYS.selectedProvider, provider);
  }

  setSelectedModel(model: string): void {
    this.selectedModel.set(model);
    localStorage.setItem(this.STORAGE_KEYS.selectedModel, model);
  }

  addMessage(message: ChatMessage): void {
    const updated = [...this.chatHistory(), message];
    this.chatHistory.set(updated);
    localStorage.setItem(this.STORAGE_KEYS.chatHistory, JSON.stringify(updated));
  }

  clearChat(): void {
    this.chatHistory.set([]);
    localStorage.removeItem(this.STORAGE_KEYS.chatHistory);
  }

  setLoading(value: boolean): void {
    this.loading.set(value);
  }

  setAttachment(text: string, desc: string): void {
    this.attachmentText.set(text);
    this.attachmentDesc.set(desc);

    localStorage.setItem(this.STORAGE_KEYS.attachmentText, text);
    localStorage.setItem(this.STORAGE_KEYS.attachmentDesc, desc);
  }

  clearAttachment(): void {
    this.attachmentText.set('');
    this.attachmentDesc.set('');

    localStorage.removeItem(this.STORAGE_KEYS.attachmentText);
    localStorage.removeItem(this.STORAGE_KEYS.attachmentDesc);
  }
}
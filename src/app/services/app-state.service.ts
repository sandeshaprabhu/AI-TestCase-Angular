import { Injectable, signal } from '@angular/core';
import { ChatMessage } from '../models/test-case.model';

@Injectable({
  providedIn: 'root',
})
export class AppStateService {
  readonly apiKey = signal<string>(localStorage.getItem('gemini_api_key') || '');
  readonly selectedModel = signal<string>(
    localStorage.getItem('selected_model') || 'gemini-2.5-flash-lite'
  );
  readonly attachmentText = signal<string>('');
  readonly attachmentDesc = signal<string>('');
  readonly loading = signal<boolean>(false);
  readonly chatHistory = signal<ChatMessage[]>(this.loadChatHistory());

  saveApiKey(key: string): void {
    this.apiKey.set(key);
    localStorage.setItem('gemini_api_key', key);
  }

  clearApiKey(): void {
    this.apiKey.set('');
    localStorage.removeItem('gemini_api_key');
  }

  setSelectedModel(model: string): void {
    this.selectedModel.set(model);
    localStorage.setItem('selected_model', model);
  }

  setAttachment(text: string, desc: string): void {
    this.attachmentText.set(text);
    this.attachmentDesc.set(desc);
  }

  clearAttachment(): void {
    this.attachmentText.set('');
    this.attachmentDesc.set('');
  }

  setLoading(value: boolean): void {
    this.loading.set(value);
  }

  addMessage(message: ChatMessage): void {
    const updated = [...this.chatHistory(), message];
    this.chatHistory.set(updated);
    localStorage.setItem('chat_history', JSON.stringify(updated));
  }

  clearChat(): void {
    this.chatHistory.set([]);
    localStorage.removeItem('chat_history');
  }

  private loadChatHistory(): ChatMessage[] {
    try {
      const raw = localStorage.getItem('chat_history');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
}
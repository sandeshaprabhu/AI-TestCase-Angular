import { Injectable } from '@angular/core';
import { ChatMessage } from '../models/chat.model';

@Injectable({
  providedIn: 'root',
})
export class StorageService {
  private readonly KEYS = {
    apiKey: 'therapies_api_key',
    model: 'therapies_model',
    chat: 'therapies_chat_history',
    attachmentText: 'therapies_attachment_text',
    attachmentDesc: 'therapies_attachment_desc',
    attachmentName: 'therapies_attachment_name',
  };

  saveApiKey(value: string): void {
    localStorage.setItem(this.KEYS.apiKey, value);
  }

  getApiKey(): string {
    return localStorage.getItem(this.KEYS.apiKey) ?? '';
  }

  clearApiKey(): void {
    localStorage.removeItem(this.KEYS.apiKey);
  }

  saveModel(value: string): void {
    localStorage.setItem(this.KEYS.model, value);
  }

  getModel(): string {
    return localStorage.getItem(this.KEYS.model) ?? 'gemini-2.5-flash-lite';
  }

  saveChat(messages: ChatMessage[]): void {
    localStorage.setItem(this.KEYS.chat, JSON.stringify(messages));
  }

  getChat(): ChatMessage[] {
    const raw = localStorage.getItem(this.KEYS.chat);
    return raw ? JSON.parse(raw) : [];
  }

  clearChat(): void {
    localStorage.removeItem(this.KEYS.chat);
  }

  saveAttachment(text: string, desc: string, name: string): void {
    localStorage.setItem(this.KEYS.attachmentText, text);
    localStorage.setItem(this.KEYS.attachmentDesc, desc);
    localStorage.setItem(this.KEYS.attachmentName, name);
  }

  getAttachment() {
    return {
      text: localStorage.getItem(this.KEYS.attachmentText) ?? '',
      desc: localStorage.getItem(this.KEYS.attachmentDesc) ?? '',
      name: localStorage.getItem(this.KEYS.attachmentName) ?? '',
    };
  }

  clearAttachment(): void {
    localStorage.removeItem(this.KEYS.attachmentText);
    localStorage.removeItem(this.KEYS.attachmentDesc);
    localStorage.removeItem(this.KEYS.attachmentName);
  }
}
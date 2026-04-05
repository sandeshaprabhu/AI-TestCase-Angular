import {
  Component,
  ElementRef,
  ViewChild,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { GeminiService } from '../../services/gemini.service';
import { StorageService } from '../../services/storage.service';
import { ChatMessage } from '../../models/chat.model';
import { TestCaseResponse } from '../../models/test-case.model';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatInputModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatTableModule,
    MatSnackBarModule,
  ],
  templateUrl: './chat.component.html',
  styleUrl: './chat.component.scss',
})
export class ChatComponent {
  private readonly gemini = inject(GeminiService);
  private readonly storage = inject(StorageService);
  private readonly snackBar = inject(MatSnackBar);

  @ViewChild('scrollContainer') scrollContainer?: ElementRef<HTMLDivElement>;

  userInput = signal('');
  loading = signal(false);

  messages = signal<ChatMessage[]>(this.storage.getChat());

  displayedColumns = ['step', 'action', 'expected_result'];

  hasMessages = computed(() => this.messages().length > 0);

  constructor() {
    effect(() => {
      this.storage.saveChat(this.messages());
      queueMicrotask(() => this.scrollToBottom());
    });
  }

  async sendMessage(): Promise<void> {
    const text = this.userInput().trim();
    if (!text || this.loading()) return;

    const apiKey = this.storage.getApiKey();
    const model = this.storage.getModel();
    const attachment = this.storage.getAttachment();

    if (!apiKey) {
      this.toast('Please save your Gemini API key first.');
      return;
    }

    const userMsg: ChatMessage = {
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };

    this.messages.update((prev) => [...prev, userMsg]);
    this.userInput.set('');
    this.loading.set(true);

    try {
      const result: TestCaseResponse = await this.gemini.generateTestCase({
        apiKey,
        model,
        messages: this.messages().map((m) => ({
          role: m.role,
          text: m.text,
        })),
        attachmentText: attachment.text,
        attachmentDesc: attachment.desc,
      });

      const assistantMsg: ChatMessage = {
        role: 'assistant',
        text: result.feature_under_test || 'Generated test cases successfully.',
        timestamp: new Date().toISOString(),
        result,
      };

      this.messages.update((prev) => [...prev, assistantMsg]);
    } catch (error: any) {
      this.toast(error?.message || 'Something went wrong.');
    } finally {
      this.loading.set(false);
    }
  }

onEnter(event: Event): void {
  const keyboardEvent = event as KeyboardEvent;

  if (!keyboardEvent.shiftKey) {
    keyboardEvent.preventDefault();
    this.sendMessage();
  }
}

  trackByIndex(index: number): number {
    return index;
  }

  private scrollToBottom(): void {
    const el = this.scrollContainer?.nativeElement;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }

  private toast(message: string): void {
    this.snackBar.open(message, 'OK', {
      duration: 2500,
      panelClass: ['snackbar-dark'],
    });
  }
}
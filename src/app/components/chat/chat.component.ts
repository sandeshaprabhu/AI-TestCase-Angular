import {
  Component,
  ElementRef,
  ViewChild,
  effect,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

import { GeminiService } from '../../services/gemini.service';
import { AppStateService } from '../../services/app-state.service';
import {
  ChatMessage,
  GeneratedTestCase,
  TestCaseResponse,
} from '../../models/test-case.model';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
  ],
  templateUrl: './chat.component.html',
  styleUrl: './chat.component.scss',
})
export class ChatComponent {
  @ViewChild('scrollContainer') scrollContainer?: ElementRef<HTMLDivElement>;

  private readonly geminiService = inject(GeminiService);
  private readonly appState = inject(AppStateService);
  private readonly snackBar = inject(MatSnackBar);

  userInput = '';
  displayedColumns = ['step', 'action', 'expected_result'];

  readonly messages = this.appState.chatHistory;
  readonly loading = this.appState.loading;

  constructor() {
    effect(() => {
      this.messages();
      queueMicrotask(() => this.scrollToBottom());
    });
  }

  hasMessages(): boolean {
    return this.messages().length > 0;
  }

  trackByIndex(index: number): number {
    return index;
  }

  onEnter(event: Event): void {
    const keyboardEvent = event as KeyboardEvent;
    if (!keyboardEvent.shiftKey) {
      keyboardEvent.preventDefault();
      this.sendMessage();
    }
  }

  async sendMessage(): Promise<void> {
    const text = this.userInput.trim();
    if (!text || this.loading()) return;

    const apiKey = this.appState.apiKey();
    if (!apiKey) {
      this.snackBar.open('Please save your Gemini API key first.', 'Close', {
        duration: 3000,
        panelClass: ['snackbar-dark'],
      });
      return;
    }

    const userMsg: ChatMessage = {
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };

    this.appState.addMessage(userMsg);
    this.userInput = '';
    this.appState.setLoading(true);

    try {
      const result = await this.geminiService.generateTestCases(
        text,
        apiKey,
        this.appState.selectedModel(),
        this.appState.attachmentText(),
        this.appState.attachmentDesc()
      );

      const assistantMsg: ChatMessage = {
        role: 'assistant',
        text: result.feature_under_test || 'Generated test cases successfully.',
        timestamp: new Date().toISOString(),
        result,
      };

      this.appState.addMessage(assistantMsg);
    } catch (error) {
      console.error(error);
      this.snackBar.open('Failed to generate test cases. Please try again.', 'Close', {
        duration: 3500,
        panelClass: ['snackbar-dark'],
      });
    } finally {
      this.appState.setLoading(false);
    }
  }

  getTestCases(result: TestCaseResponse): GeneratedTestCase[] {
    return result.test_cases ?? [];
  }

  copyTestCase(tc: GeneratedTestCase): void {
    const content = this.formatTestCaseForCopy(tc);
    navigator.clipboard.writeText(content).then(() => {
      this.snackBar.open('Test case copied to clipboard.', 'Close', {
        duration: 2500,
        panelClass: ['snackbar-dark'],
      });
    });
  }

  exportTestCaseAsJson(tc: GeneratedTestCase): void {
    const blob = new Blob([JSON.stringify(tc, null, 2)], {
      type: 'application/json',
    });
    this.downloadBlob(blob, `${tc.test_case_id || 'test-case'}.json`);
  }

  exportTestCaseAsCsv(tc: GeneratedTestCase): void {
    const rows = [
      ['Test Case ID', tc.test_case_id],
      ['Title', tc.title],
      ['Summary', tc.summary],
      ['Technique', tc.test_design_technique],
      ['Priority', tc.priority],
      ['Test Type', tc.test_type],
      ['Preconditions', tc.precondition.join(' | ')],
      ['Postconditions', tc.postcondition.join(' | ')],
      ['Sources', tc.sources.join(' | ')],
      ['Tools Used', tc.tools_used.join(' | ')],
      [],
      ['Step', 'Action', 'Expected Result'],
      ...tc.main_steps.map((step) => [
        String(step.step),
        step.action,
        step.expected_result,
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    this.downloadBlob(blob, `${tc.test_case_id || 'test-case'}.csv`);
  }

  private formatTestCaseForCopy(tc: GeneratedTestCase): string {
    return `
Test Case ID: ${tc.test_case_id}
Title: ${tc.title}
Summary: ${tc.summary}
Technique: ${tc.test_design_technique}
Priority: ${tc.priority}
Test Type: ${tc.test_type}

Preconditions:
${tc.precondition.map((p, i) => `${i + 1}. ${p}`).join('\n')}

Main Steps:
${tc.main_steps.map(step => `${step.step}. ${step.action} -> ${step.expected_result}`).join('\n')}

Postconditions:
${tc.postcondition.map((p, i) => `${i + 1}. ${p}`).join('\n')}

Sources:
${tc.sources.join('\n')}

Tools Used:
${tc.tools_used.join('\n')}
    `.trim();
  }

  private downloadBlob(blob: Blob, filename: string): void {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);

    this.snackBar.open(`Exported ${filename}`, 'Close', {
      duration: 2500,
      panelClass: ['snackbar-dark'],
    });
  }

  private scrollToBottom(): void {
    const el = this.scrollContainer?.nativeElement;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }
}
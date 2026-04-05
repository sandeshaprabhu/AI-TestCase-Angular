import {
  Component,
  ElementRef,
  ViewChild,
  inject,
  AfterViewChecked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { AppStateService } from '../../services/app-state.service';
import { AiService } from '../../services/ai.service';
import {
  ChatMessage,
  GeneratedTestCase,
  MultiTestCaseResponse,
  TestStep,
} from '../../models/test-case.model';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatTableModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './chat.component.html',
  styleUrl: './chat.component.scss',
})
export class ChatComponent implements AfterViewChecked {
  @ViewChild('scrollContainer') private scrollContainer?: ElementRef<HTMLDivElement>;

  private readonly appState = inject(AppStateService);
  private readonly aiService = inject(AiService);
  private readonly snackBar = inject(MatSnackBar);

  readonly messages = this.appState.chatHistory;
  readonly loading = this.appState.loading;

  userInput = '';
  displayedColumns: string[] = ['step', 'action', 'expected_result'];

  hasMessages(): boolean {
    return this.messages().length > 0;
  }

  trackByIndex(index: number): number {
    return index;
  }

  async sendMessage(): Promise<void> {
    const trimmed = this.userInput.trim();

    if (!trimmed) {
      this.snackBar.open('Please enter a requirement or feature description.', 'Close', {
        duration: 2500,
        panelClass: ['snackbar-dark'],
      });
      return;
    }

    const provider = this.appState.selectedProvider();
    const apiKey = this.appState.providerApiKeys()[provider];

    if (!apiKey?.trim()) {
      this.snackBar.open(`Please save the ${provider.toUpperCase()} API key first.`, 'Close', {
        duration: 3000,
        panelClass: ['snackbar-dark'],
      });
      return;
    }

    const userMsg: ChatMessage = {
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    this.appState.addMessage(userMsg);
    this.userInput = '';
    this.appState.setLoading(true);

    try {
      const result = await this.aiService.generateTestCases({
        provider: this.appState.selectedProvider(),
        model: this.appState.selectedModel(),
        apiKey,
        userPrompt: trimmed,
        attachmentText: this.appState.attachmentText(),
        attachmentDesc: this.appState.attachmentDesc(),
      });

      const assistantMsg: ChatMessage = {
        role: 'assistant',
        text: `Generated ${result.generated_test_case_count} test cases`,
        timestamp: new Date().toISOString(),
        result,
      };

      this.appState.addMessage(assistantMsg);

      this.snackBar.open('Test cases generated successfully.', 'Close', {
        duration: 2500,
        panelClass: ['snackbar-dark'],
      });
    } catch (error: unknown) {
      console.error(error);

      const errorMessage =
        error instanceof Error ? error.message : 'Failed to generate test cases.';

      this.snackBar.open(errorMessage, 'Close', {
        duration: 4000,
        panelClass: ['snackbar-dark'],
      });
    } finally {
      this.appState.setLoading(false);
    }
  }

  onEnter(event: Event): void {
    const keyboardEvent = event as KeyboardEvent;

    if (!keyboardEvent.shiftKey) {
      keyboardEvent.preventDefault();
      this.sendMessage();
    }
  }

  getTestCases(result: MultiTestCaseResponse): GeneratedTestCase[] {
    return result.test_cases ?? [];
  }

  copyTestCase(tc: GeneratedTestCase): void {
    const text = JSON.stringify(tc, null, 2);
    navigator.clipboard.writeText(text);

    this.snackBar.open('Test case copied to clipboard.', 'Close', {
      duration: 2200,
      panelClass: ['snackbar-dark'],
    });
  }

  exportTestCaseAsJson(tc: GeneratedTestCase): void {
    const blob = new Blob([JSON.stringify(tc, null, 2)], {
      type: 'application/json',
    });

    this.downloadBlob(blob, `${tc.test_case_id}.json`);
  }

  exportTestCaseAsCsv(tc: GeneratedTestCase): void {
    const rows: (string | number)[][] = [
      ['Test Case ID', tc.test_case_id],
      ['Title', tc.title],
      ['Summary', tc.summary],
      ['Priority', tc.priority],
      ['Test Type', tc.test_type],
      ['Technique', tc.test_design_technique],
      ['Preconditions', tc.precondition.join(' | ')],
      ['Postconditions', tc.postcondition.join(' | ')],
      ['Sources', tc.sources.join(' | ')],
      ['Tools Used', tc.tools_used.join(' | ')],
      [],
      ['Step', 'Action', 'Expected Result'],
      ...tc.main_steps.map((step: TestStep) => [
        step.step,
        step.action,
        step.expected_result,
      ]),
    ];

    const csv = rows
      .map((row: (string | number)[]) =>
        row
          .map((cell: string | number) =>
            `"${String(cell ?? '').replace(/"/g, '""')}"`
          )
          .join(',')
      )
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    this.downloadBlob(blob, `${tc.test_case_id}.csv`);
  }

  private downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');

    a.href = url;
    a.download = filename;
    a.click();

    URL.revokeObjectURL(url);
  }

  exportAllAsText(): void {
    const allResults = this.messages()
      .filter((msg: ChatMessage) => !!msg.result)
      .flatMap((msg: ChatMessage) => msg.result?.test_cases ?? []);

    if (!allResults.length) {
      this.snackBar.open('No generated test cases available to export.', 'Close', {
        duration: 2500,
        panelClass: ['snackbar-dark'],
      });
      return;
    }

    const content = allResults
      .map((tc: GeneratedTestCase) => `
==================================================
${tc.test_case_id} - ${tc.title}
==================================================

Summary:
${tc.summary}

Priority: ${tc.priority}
Test Type: ${tc.test_type}
Technique: ${tc.test_design_technique}

Preconditions:
${tc.precondition.map((p: string, i: number) => `${i + 1}. ${p}`).join('\n')}

Steps:
${tc.main_steps.map((step: TestStep) => `${step.step}. ${step.action} -> ${step.expected_result}`).join('\n')}

Postconditions:
${tc.postcondition.map((p: string, i: number) => `${i + 1}. ${p}`).join('\n')}

Sources:
${tc.sources.join(', ')}

Tools Used:
${tc.tools_used.join(', ')}
`)
      .join('\n\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    this.downloadBlob(blob, 'all-test-cases.txt');
  }

  ngAfterViewChecked(): void {
    this.scrollToBottom();
  }

  private scrollToBottom(): void {
    try {
      const container = this.scrollContainer?.nativeElement;
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    } catch {
      // no-op
    }
  }
}
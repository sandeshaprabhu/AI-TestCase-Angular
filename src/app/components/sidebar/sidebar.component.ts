import { Component, Input, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

import { AppStateService } from '../../services/app-state.service';
import { FileExtractorService } from '../../services/file-extractor.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatSnackBarModule,
  ],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  @Input() collapsed = false;

  private readonly appState = inject(AppStateService);
  private readonly fileExtractor = inject(FileExtractorService);
  private readonly snackBar = inject(MatSnackBar);

  apiKey = signal(this.appState.apiKey());
  attachmentDesc = signal(this.appState.attachmentDesc());

  readonly models = [
    'gemini-2.5-flash-lite',
    'gemini-2.5-flash',
    'gemini-1.5-pro',
  ];

  readonly selectedModel = this.appState.selectedModel;

  saveApiKey(): void {
    const key = this.apiKey().trim();

    if (!key) {
      this.snackBar.open('Please enter a valid Gemini API key.', 'Close', {
        duration: 3000,
        panelClass: ['snackbar-dark'],
      });
      return;
    }

    this.appState.saveApiKey(key);

    this.snackBar.open('Gemini API key saved successfully.', 'Close', {
      duration: 2500,
      panelClass: ['snackbar-dark'],
    });
  }

  clearApiKey(): void {
    this.apiKey.set('');
    this.appState.clearApiKey();

    this.snackBar.open('Gemini API key cleared.', 'Close', {
      duration: 2500,
      panelClass: ['snackbar-dark'],
    });
  }

  onModelChange(model: string): void {
    this.appState.setSelectedModel(model);
  }

  onAttachmentDescChange(value: string): void {
    this.attachmentDesc.set(value);
    this.appState.setAttachment(this.appState.attachmentText(), value);
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    try {
      const extractedText = await this.fileExtractor.extractText(file);
      this.appState.setAttachment(extractedText, this.attachmentDesc());

      this.snackBar.open(`File "${file.name}" processed successfully.`, 'Close', {
        duration: 3000,
        panelClass: ['snackbar-dark'],
      });
    } catch (error) {
      console.error(error);
      this.snackBar.open('Failed to process file.', 'Close', {
        duration: 3000,
        panelClass: ['snackbar-dark'],
      });
    }
  }

  clearChat(): void {
    this.appState.clearChat();
    this.snackBar.open('Chat history cleared.', 'Close', {
      duration: 2500,
      panelClass: ['snackbar-dark'],
    });
  }

  clearAttachment(): void {
    this.attachmentDesc.set('');
    this.appState.clearAttachment();

    this.snackBar.open('Attachment cleared.', 'Close', {
      duration: 2500,
      panelClass: ['snackbar-dark'],
    });
  }
}
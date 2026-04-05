import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { StorageService } from '../../services/storage.service';
import { FileExtractorService } from '../../services/file-extractor.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatSnackBarModule,
  ],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  private readonly storage = inject(StorageService);
  private readonly extractor = inject(FileExtractorService);
  private readonly snackBar = inject(MatSnackBar);

  readonly models = [
    'gemini-2.5-flash-lite',
    'gemini-2.5-flash',
    'gemini-1.5-pro',
  ];

  apiKey = signal(this.storage.getApiKey());
  selectedModel = signal(this.storage.getModel());
  attachmentDesc = signal(this.storage.getAttachment().desc);
  attachmentName = signal(this.storage.getAttachment().name);
  extracting = signal(false);

  saveApiKey(): void {
    this.storage.saveApiKey(this.apiKey());
    this.toast('API key saved locally.');
  }

  clearApiKey(): void {
    this.apiKey.set('');
    this.storage.clearApiKey();
    this.toast('API key cleared.');
  }

  onModelChange(model: string): void {
    this.selectedModel.set(model);
    this.storage.saveModel(model);
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    try {
      this.extracting.set(true);
      const text = await this.extractor.extractText(file);
      this.attachmentName.set(file.name);
      this.storage.saveAttachment(text, this.attachmentDesc(), file.name);
      this.toast(`Extracted content from ${file.name}`);
    } catch (error: any) {
      this.toast(error?.message || 'Failed to process file.');
    } finally {
      this.extracting.set(false);
      input.value = '';
    }
  }

  saveAttachmentDesc(): void {
    const existing = this.storage.getAttachment();
    this.storage.saveAttachment(
      existing.text,
      this.attachmentDesc(),
      existing.name
    );
    this.toast('Attachment description saved.');
  }

  clearAttachment(): void {
    this.attachmentName.set('');
    this.attachmentDesc.set('');
    this.storage.clearAttachment();
    this.toast('Attachment cleared.');
  }

  clearChat(): void {
    this.storage.clearChat();
    window.location.reload();
  }

  private toast(message: string): void {
    this.snackBar.open(message, 'OK', {
      duration: 2500,
      panelClass: ['snackbar-dark'],
    });
  }
}
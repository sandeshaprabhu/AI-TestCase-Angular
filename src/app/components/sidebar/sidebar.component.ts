import { Component, computed, inject, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

import { AppStateService } from '../../services/app-state.service';
import { FileExtractorService } from '../../services/file-extractor.service';
import {
  LLM_PROVIDER_OPTIONS,
  LLM_MODELS,
  LlmProvider,
} from '../../models/llm-provider.model';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, FormsModule, MatSnackBarModule],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  private readonly appState = inject(AppStateService);
  private readonly fileExtractor = inject(FileExtractorService);
  private readonly snackBar = inject(MatSnackBar);

  // Parent-controlled collapse state
  readonly collapsed = input<boolean>(false);
  readonly toggle = output<void>();

  // Providers & models
  readonly providers = LLM_PROVIDER_OPTIONS;

  readonly selectedProvider = this.appState.selectedProvider;
  readonly selectedModel = this.appState.selectedModel;

  readonly currentModels = computed(() => {
    const provider = this.selectedProvider();
    return LLM_MODELS[provider] ?? [];
  });

  // Local UI state
  currentApiKey = '';
  showApiKey = false;
  fileName = '';
  attachmentDescription = this.appState.attachmentDesc();

  constructor() {
    this.syncApiKeyWithSelectedProvider();

    // Ensure selected model is valid for current provider on first load
    const provider = this.selectedProvider();
    const models = LLM_MODELS[provider] ?? [];
    const selected = this.selectedModel();

    if (!models.some((m) => m.value === selected) && models.length > 0) {
      this.appState.setSelectedModel(models[0].value);
    }
  }

  // =========================
  // UI HELPERS
  // =========================
  toggleSidebar(): void {
    this.toggle.emit();
  }

  toggleApiVisibility(): void {
    this.showApiKey = !this.showApiKey;
  }

  getProviderLabel(provider: LlmProvider): string {
    const found = this.providers.find((p) => p.value === provider);
    return found?.label ?? provider;
  }

  // =========================
  // PROVIDER / MODEL
  // =========================
  onProviderChange(provider: string): void {
    const casted = provider as LlmProvider;
    this.appState.setSelectedProvider(casted);

    const models = LLM_MODELS[casted] ?? [];
    if (models.length > 0) {
      this.appState.setSelectedModel(models[0].value);
    }

    this.syncApiKeyWithSelectedProvider();

    this.snackBar.open(`${this.getProviderLabel(casted)} selected`, 'Close', {
      duration: 2200,
      panelClass: ['snackbar-dark'],
    });
  }

  onModelChange(model: string): void {
    this.appState.setSelectedModel(model);

    this.snackBar.open(`Model updated to ${model}`, 'Close', {
      duration: 2200,
      panelClass: ['snackbar-dark'],
    });
  }

  private syncApiKeyWithSelectedProvider(): void {
    const provider = this.appState.selectedProvider();
    const allKeys = this.appState.providerApiKeys();
    this.currentApiKey = allKeys[provider] ?? '';
  }

  // =========================
  // API KEY
  // =========================
  saveApiKey(): void {
    const provider = this.appState.selectedProvider();

    if (!this.currentApiKey.trim()) {
      this.snackBar.open('Please enter an API key before saving.', 'Close', {
        duration: 2600,
        panelClass: ['snackbar-dark'],
      });
      return;
    }

    this.appState.saveApiKey(provider, this.currentApiKey.trim());

    this.snackBar.open(`${this.getProviderLabel(provider)} API key saved`, 'Close', {
      duration: 2500,
      panelClass: ['snackbar-dark'],
    });
  }

  clearApiKey(): void {
    const provider = this.appState.selectedProvider();

    this.appState.clearApiKey(provider);
    this.currentApiKey = '';

    this.snackBar.open(`${this.getProviderLabel(provider)} API key cleared`, 'Close', {
      duration: 2200,
      panelClass: ['snackbar-dark'],
    });
  }

  // =========================
  // ATTACHMENT
  // =========================
  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    this.fileName = file.name;

    try {
      const text = await this.fileExtractor.extractText(file);

      this.appState.setAttachment(text, this.attachmentDescription);

      this.snackBar.open(`Attachment loaded: ${file.name}`, 'Close', {
        duration: 2600,
        panelClass: ['snackbar-dark'],
      });
    } catch (error) {
      console.error(error);

      this.snackBar.open('Failed to read attachment file.', 'Close', {
        duration: 3000,
        panelClass: ['snackbar-dark'],
      });
    }
  }

  clearAttachment(): void {
    this.fileName = '';
    this.attachmentDescription = '';
    this.appState.clearAttachment();

    const fileInput = document.getElementById('fileUpload') as HTMLInputElement | null;
    if (fileInput) {
      fileInput.value = '';
    }

    this.snackBar.open('Attachment cleared', 'Close', {
      duration: 2200,
      panelClass: ['snackbar-dark'],
    });
  }

  // Keep attachment description synced to app state
  onAttachmentDescriptionChange(value: string): void {
    this.attachmentDescription = value;
    this.appState.setAttachment(this.appState.attachmentText(), value);
  }

  // =========================
  // CHAT
  // =========================
  clearChat(): void {
    this.appState.clearChat();

    this.snackBar.open('Chat history cleared', 'Close', {
      duration: 2200,
      panelClass: ['snackbar-dark'],
    });
  }
}
import { Injectable } from '@angular/core';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { LlmProvider } from '../models/llm-provider.model';
import { MultiTestCaseResponse } from '../models/test-case.model';

@Injectable({
  providedIn: 'root',
})
export class AiService {
  private readonly SYSTEM_PROMPT = `
You are an expert QA Test Case Generator for Advanced Therapies systems.

Domain:
- X-ray systems
- Robotics systems
- Cancer treatment systems
- Cardio treatment systems
- Clinical workflows
- Imaging workflows
- Patient safety workflows

Your task:
Generate MULTIPLE structured QA test cases for the provided requirement.

You MUST apply professional test design techniques wherever relevant:
- Boundary Value Analysis
- Equivalence Partitioning
- Positive Testing
- Negative Testing
- Decision Table Testing
- State Transition Testing
- Error Guessing
- Exploratory-inspired coverage
- Workflow-based testing
- Validation and field-level testing

Return ONLY valid JSON.

Required JSON schema:
{
  "feature_under_test": "string",
  "generated_test_case_count": number,
  "test_cases": [
    {
      "test_case_id": "string",
      "title": "string",
      "summary": "string",
      "priority": "High | Medium | Low",
      "test_type": "Functional | Negative | Boundary | Validation | Workflow | Regression",
      "test_design_technique": "string",
      "precondition": ["string"],
      "main_steps": [
        {
          "step": number,
          "action": "string",
          "expected_result": "string"
        }
      ],
      "postcondition": ["string"],
      "sources": ["string"],
      "tools_used": ["string"]
    }
  ]
}
`;

  async generateTestCases(params: {
    provider: LlmProvider;
    model: string;
    apiKey: string;
    userPrompt: string;
    attachmentText?: string;
    attachmentDesc?: string;
  }): Promise<MultiTestCaseResponse> {
    const { provider } = params;

    switch (provider) {
      case 'gemini':
        return this.generateWithGemini(params);

      case 'openai':
        return this.generateWithOpenAI(params);

      case 'claude':
        throw new Error(
          'Claude integration is not yet wired in this version. Structure is ready.'
        );

      default:
        throw new Error('Unsupported AI provider selected.');
    }
  }

  // =========================
  // GEMINI
  // =========================
  private async generateWithGemini(params: {
    model: string;
    apiKey: string;
    userPrompt: string;
    attachmentText?: string;
    attachmentDesc?: string;
  }): Promise<MultiTestCaseResponse> {
    const genAI = new GoogleGenerativeAI(params.apiKey);
    const model = genAI.getGenerativeModel({ model: params.model });

    const fullPrompt = this.buildFullPrompt(
      params.userPrompt,
      params.attachmentText,
      params.attachmentDesc
    );

    const result = await model.generateContent(fullPrompt);
    const text = result.response.text();

    return this.parseJsonResponse(text);
  }

  // =========================
  // OPENAI
  // =========================
  private async generateWithOpenAI(params: {
    model: string;
    apiKey: string;
    userPrompt: string;
    attachmentText?: string;
    attachmentDesc?: string;
  }): Promise<MultiTestCaseResponse> {
    const fullPrompt = this.buildFullPrompt(
      params.userPrompt,
      params.attachmentText,
      params.attachmentDesc
    );

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.apiKey}`,
      },
      body: JSON.stringify({
        model: params.model,
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content: this.SYSTEM_PROMPT,
          },
          {
            role: 'user',
            content: fullPrompt,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);

      const message =
        errorData?.error?.message ||
        `OpenAI request failed with status ${response.status}`;

      throw new Error(message);
    }

    const data = await response.json();

    const text = data?.choices?.[0]?.message?.content;

    if (!text) {
      throw new Error('OpenAI returned an empty response.');
    }

    return this.parseJsonResponse(text);
  }

  // =========================
  // HELPERS
  // =========================
  private buildFullPrompt(
    userPrompt: string,
    attachmentText?: string,
    attachmentDesc?: string
  ): string {
    return `
USER REQUIREMENT:
${userPrompt}

ATTACHMENT DESCRIPTION:
${attachmentDesc || 'N/A'}

ATTACHMENT CONTENT:
${attachmentText || 'N/A'}

IMPORTANT:
- Generate multiple high-quality QA test cases
- Use appropriate test design techniques
- Return ONLY valid JSON
`;
  }

  private parseJsonResponse(text: string): MultiTestCaseResponse {
    const cleaned = text
      .replace(/```json/g, '')
      .replace(/```/g, '')
      .trim();

    try {
      return JSON.parse(cleaned) as MultiTestCaseResponse;
    } catch (error) {
      console.error('Failed to parse model JSON response:', cleaned);
      throw new Error('AI response was not valid JSON. Please try again.');
    }
  }
}
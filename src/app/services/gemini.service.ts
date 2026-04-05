import { Injectable } from '@angular/core';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { MultiTestCaseResponse } from '../models/test-case.model';

@Injectable({
  providedIn: 'root',
})
export class GeminiService {
  private readonly systemPrompt = `
You are an expert QA Test Case Generator for Advanced Therapies systems.

Domain:
- X-ray systems
- Robotics systems
- Cancer treatment systems
- Cardio treatment systems
- Clinical workflows
- Medical device software validation

Your task:
Generate MULTIPLE highly structured QA test cases for the given feature, workflow, requirement, or user story.

You MUST apply professional software testing techniques wherever relevant:
- Boundary Value Analysis (BVA)
- Equivalence Partitioning (EP)
- Decision Table Testing
- State Transition Testing
- Positive Testing
- Negative Testing
- Error Guessing
- Workflow Testing
- Risk-Based Testing
- Edge Case Coverage

Return ONLY valid JSON in this exact structure:

{
  "feature_under_test": "string",
  "generated_test_case_count": number,
  "test_cases": [
    {
      "test_case_id": "TC-001",
      "title": "string",
      "summary": "string",
      "test_design_technique": "string",
      "priority": "High | Medium | Low",
      "test_type": "Functional | Negative | Boundary | Integration | Workflow | Validation",
      "precondition": ["string"],
      "main_steps": [
        {
          "step": 1,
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

Rules:
- Return at least 5 test cases unless user explicitly asks for fewer.
- Every test case must be unique and meaningful.
- Use realistic healthcare / medical device QA language where applicable.
- Do NOT return markdown.
- Do NOT wrap JSON in code blocks.
- Return ONLY raw JSON.
`;

  async generateTestCases(
    prompt: string,
    apiKey: string,
    model: string,
    attachmentText?: string,
    attachmentDesc?: string
  ): Promise<MultiTestCaseResponse> {
    const genAI = new GoogleGenerativeAI(apiKey);
    const modelInstance = genAI.getGenerativeModel({ model });

    const fullPrompt = `
${this.systemPrompt}

USER REQUEST:
${prompt}

${attachmentDesc ? `ATTACHMENT DESCRIPTION:\n${attachmentDesc}\n` : ''}
${attachmentText ? `ATTACHMENT CONTENT:\n${attachmentText}\n` : ''}
`;

    const result = await modelInstance.generateContent(fullPrompt);
    const text = result.response.text().trim();

    const cleaned = text
      .replace(/```json/g, '')
      .replace(/```/g, '')
      .trim();

    try {
      return JSON.parse(cleaned) as MultiTestCaseResponse;
    } catch (error) {
      console.error('Failed to parse Gemini response:', cleaned);
      throw new Error('Invalid JSON returned from Gemini');
    }
  }
}
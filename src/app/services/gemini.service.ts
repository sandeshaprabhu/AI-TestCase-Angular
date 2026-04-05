import { Injectable } from '@angular/core';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { TestCaseResponse } from '../models/test-case.model';

@Injectable({
  providedIn: 'root',
})
export class GeminiService {
  private readonly SYSTEM_PROMPT = `
You are an expert QA Test Case Generator for Advanced Therapies systems.

Domain:
- Advanced Therapies
- X-ray systems
- Robotics
- Oncology / Cancer workflows
- Cardiology workflows
- Imaging-guided procedures
- Interventional systems
- Clinical workflow software

Your job:
Generate MULTIPLE high-quality structured QA test cases for the requested feature, workflow, requirement, or uploaded document.

You must think like a senior QA engineer and use professional test design techniques.

You MUST use a suitable mix of these test design techniques whenever relevant:
- Boundary Value Analysis
- Equivalence Partitioning
- Decision Table Testing
- State Transition Testing
- Positive Testing
- Negative Testing
- Error Guessing
- Validation Testing
- Workflow / End-to-End Testing
- Risk-Based Testing
- Role / Permission-Based Testing
- Integration Testing

Instructions:
- Generate multiple test cases, not just one.
- Cover both happy path and edge cases.
- Include positive, negative, and boundary scenarios where applicable.
- If input fields or numeric ranges exist, use Boundary Value Analysis and Equivalence Partitioning.
- If conditions or rules exist, use Decision Table Testing.
- If system states or status changes exist, use State Transition Testing.
- If workflow steps exist, include end-to-end workflow validation.
- Prioritize realistic QA scenarios for medical/clinical/robotic/X-ray systems.
- Use concise but professional QA wording.
- Make the test cases implementation-ready for manual or automation testing.

Return ONLY valid JSON matching exactly this schema:
{
  "feature_under_test": "string",
  "generated_test_case_count": 0,
  "test_cases": [
    {
      "test_case_id": "string",
      "title": "string",
      "summary": "string",
      "test_design_technique": "string",
      "priority": "High | Medium | Low",
      "test_type": "Functional | Negative | Validation | Integration | Workflow | Security | Usability | Regression",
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
- Use different test design techniques across the test cases.
- Each test case must clearly mention its technique in "test_design_technique".
- Do not include markdown fences.
- Do not include explanations outside JSON.
`;

  async generateTestCase(params: {
    apiKey: string;
    model: string;
    messages: { role: 'user' | 'assistant'; text: string }[];
    attachmentText?: string;
    attachmentDesc?: string;
  }): Promise<TestCaseResponse> {
    const { apiKey, model, messages, attachmentText, attachmentDesc } = params;

    if (!apiKey?.trim()) {
      throw new Error('Gemini API key is required.');
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const geminiModel = genAI.getGenerativeModel({
      model,
      generationConfig: {
        temperature: 0.5,
        topP: 0.95,
        topK: 40,
        maxOutputTokens: 8192,
        responseMimeType: 'application/json',
      },
    });

    const conversation = messages
      .map((m) => `${m.role.toUpperCase()}:\n${m.text}`)
      .join('\n\n');

    const attachmentBlock = attachmentText?.trim()
      ? `
ATTACHMENT DESCRIPTION:
${attachmentDesc || 'No description provided.'}

ATTACHMENT CONTENT:
${attachmentText}
`
      : '';

    const prompt = `
${this.SYSTEM_PROMPT}

CHAT HISTORY:
${conversation}

${attachmentBlock}

TASK:
Generate the best possible set of structured QA test cases based on the user's latest request.
`;

    const result = await geminiModel.generateContent(prompt);
    const responseText = result.response.text().trim();

    let parsed: TestCaseResponse;

    try {
      parsed = JSON.parse(responseText);
    } catch (error) {
      console.error('Invalid JSON from Gemini:', responseText);
      throw new Error('Gemini returned invalid JSON.');
    }

    return this.normalizeResponse(parsed);
  }

  private normalizeResponse(data: any): TestCaseResponse {
    return {
      feature_under_test: String(data?.feature_under_test ?? ''),
      generated_test_case_count: Number(data?.generated_test_case_count ?? 0),
      test_cases: Array.isArray(data?.test_cases)
        ? data.test_cases.map((tc: any, index: number) => ({
            test_case_id: String(tc?.test_case_id ?? `TC-${index + 1}`),
            title: String(tc?.title ?? ''),
            summary: String(tc?.summary ?? ''),
            test_design_technique: String(tc?.test_design_technique ?? ''),
            priority: String(tc?.priority ?? 'Medium'),
            test_type: String(tc?.test_type ?? 'Functional'),
            precondition: Array.isArray(tc?.precondition)
              ? tc.precondition.map(String)
              : [],
            main_steps: Array.isArray(tc?.main_steps)
              ? tc.main_steps.map((step: any, sIndex: number) => ({
                  step: Number(step?.step ?? sIndex + 1),
                  action: String(step?.action ?? ''),
                  expected_result: String(step?.expected_result ?? ''),
                }))
              : [],
            postcondition: Array.isArray(tc?.postcondition)
              ? tc.postcondition.map(String)
              : [],
            sources: Array.isArray(tc?.sources)
              ? tc.sources.map(String)
              : [],
            tools_used: Array.isArray(tc?.tools_used)
              ? tc.tools_used.map(String)
              : [],
          }))
        : [],
    };
  }
}
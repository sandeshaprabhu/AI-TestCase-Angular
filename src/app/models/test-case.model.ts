export interface TestStep {
  step: number;
  action: string;
  expected_result: string;
}

export interface GeneratedTestCase {
  test_case_id: string;
  title: string;
  summary: string;
  priority: string;
  test_type: string;
  test_design_technique: string;
  precondition: string[];
  main_steps: TestStep[];
  postcondition: string[];
  sources: string[];
  tools_used: string[];
}

export interface MultiTestCaseResponse {
  feature_under_test: string;
  generated_test_case_count: number;
  test_cases: GeneratedTestCase[];
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  result?: MultiTestCaseResponse;
}
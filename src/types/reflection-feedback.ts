export interface ReflectionFeedbackRequest {
  challenge_id: string;
  question_id: string;
  answer_text: string;
  user_id?: string;
}

export interface ReflectionFeedbackData {
  title: string;
  feedback: string;
  suggestion?: string;
}

export interface ReflectionFeedbackResponse {
  success: boolean;
  data: ReflectionFeedbackData;
  source: "ai" | "fallback";
  error?: string;
}

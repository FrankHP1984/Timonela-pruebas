const EDGE_FUNCTION_URL =
  "https://akhkhnreulhvcyeodubp.supabase.co/functions/v1/feedback-respuesta-fallida";

export interface FailedQuestion {
  question_text: string;
  user_answer: string;
  correct_answer: string;
}

export async function getAnswersFeedback(
  challengeId: string,
  mechanicType: string,
  failedQuestions: FailedQuestion[],
  totalQuestions: number
): Promise<string> {
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  if (!anonKey) {
    throw new Error("VITE_SUPABASE_ANON_KEY not found");
  }

  const response = await fetch(EDGE_FUNCTION_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${anonKey}`,
    },
    body: JSON.stringify({
      challenge_id: challengeId,
      mechanic_type: mechanicType,
      failed_questions: failedQuestions,
      total_questions: totalQuestions,
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const data = await response.json();
  return data.feedback as string;
}

import {
  ReflectionFeedbackRequest,
  ReflectionFeedbackResponse,
} from "@/types/reflection-feedback";

export class ReflectionFeedbackService {
  private static getFunctionUrl(): string {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    if (!supabaseUrl) {
      throw new Error("VITE_SUPABASE_URL not found in environment variables");
    }
    const cleanUrl = supabaseUrl.endsWith("/")
      ? supabaseUrl.slice(0, -1)
      : supabaseUrl;
    return `${cleanUrl}/functions/v1/reflection-feedback`;
  }

  static async getFeedback(
    request: ReflectionFeedbackRequest
  ): Promise<ReflectionFeedbackResponse> {
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
    if (!anonKey) {
      throw new Error("VITE_SUPABASE_ANON_KEY not found in environment variables");
    }

    const response = await fetch(this.getFunctionUrl(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${anonKey}`,
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error || `Error getting reflection feedback (${response.status})`
      );
    }

    const data = (await response.json()) as ReflectionFeedbackResponse;
    if (!data.success) {
      throw new Error(data.error || "Failed to generate reflection feedback");
    }
    return data;
  }
}

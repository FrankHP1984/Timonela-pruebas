import { supabase } from '@/lib/supabase/client';

interface FailedQuestion {
  question_text: string;
  user_answer: string;
  correct_answer: string;
}

interface FeedbackRequest {
  challenge_id: string;
  mechanic_type: string;
  failed_questions: FailedQuestion[];
  total_questions: number;
}

interface FeedbackResponse {
  feedback: string;
  source: 'ai' | 'fallback';
  model?: string;
  error?: string;
}

export class FailedAnswerFeedbackService {
  private static cache = new Map<string, { feedback: string; timestamp: number }>();
  private static CACHE_DURATION = 5 * 60 * 1000; // 5 minutos

  /**
   * Genera feedback para respuestas fallidas usando IA
   * @param challengeId ID del reto
   * @param mechanicType Tipo de mecánica (quiz, point_and_drag, point_and_click)
   * @param failedQuestions Array de preguntas fallidas con contexto
   * @param totalQuestions Total de preguntas en el reto
   * @returns Feedback generado por IA o fallback
   */
  static async generateFeedback(
    challengeId: string,
    mechanicType: string,
    failedQuestions: FailedQuestion[],
    totalQuestions: number
  ): Promise<string> {
    // Verificar caché
    const cacheKey = this.getCacheKey(challengeId, failedQuestions);
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      console.log('Using cached feedback');
      return cached.feedback;
    }

    try {
      const request: FeedbackRequest = {
        challenge_id: challengeId,
        mechanic_type: mechanicType,
        failed_questions: failedQuestions.slice(0, 3), // Limitar a 3 preguntas para no saturar el prompt
        total_questions: totalQuestions
      };

      console.log('Calling feedback edge function...', request);

      const { data, error } = await supabase.functions.invoke<FeedbackResponse>(
        'feedback-respuesta-fallida',
        {
          body: request
        }
      );

      if (error) {
        console.error('Edge function error:', error);
        return this.getFallbackMessage(mechanicType);
      }

      if (!data || !data.feedback) {
        console.error('Invalid response from edge function');
        return this.getFallbackMessage(mechanicType);
      }

      console.log('Feedback generated:', data.source, data.model);

      // Guardar en caché
      this.cache.set(cacheKey, {
        feedback: data.feedback,
        timestamp: Date.now()
      });

      // Limpiar caché antigua
      this.cleanCache();

      return data.feedback;

    } catch (error) {
      console.error('Failed to generate feedback:', error);
      return this.getFallbackMessage(mechanicType);
    }
  }

  /**
   * Genera una clave de caché basada en el reto y las preguntas fallidas
   */
  private static getCacheKey(challengeId: string, failedQuestions: FailedQuestion[]): string {
    const questionIds = failedQuestions
      .map(q => q.question_text.substring(0, 20))
      .join('_');
    return `${challengeId}_${questionIds}`;
  }

  /**
   * Limpia entradas de caché antiguas
   */
  private static cleanCache(): void {
    const now = Date.now();
    for (const [key, value] of this.cache.entries()) {
      if (now - value.timestamp > this.CACHE_DURATION) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Mensaje de fallback si la IA falla
   */
  private static getFallbackMessage(mechanicType: string): string {
    const fallbackMessages: Record<string, string[]> = {
      'quiz': [
        'Revisa las preguntas marcadas. Presta atención a los detalles clave de cada opción.',
        'Algunas respuestas no son correctas. Lee con cuidado cada opción antes de responder.',
        'Repasa el contenido relacionado con las preguntas fallidas y vuelve a intentarlo.',
        'Fíjate bien en las palabras clave de cada pregunta. Pequeños detalles marcan la diferencia.'
      ],
      'point_and_drag': [
        'Revisa las asignaciones incorrectas. Presta atención a las relaciones entre elementos.',
        'Algunos elementos no están en su lugar correcto. Lee con cuidado las etiquetas.',
        'Repasa las conexiones entre elementos y vuelve a intentarlo.',
        'Fíjate bien en las características de cada elemento antes de arrastrarlo.'
      ],
      'point_and_click': [
        'Revisa los objetivos que debías eliminar. Presta atención a los detalles visuales.',
        'Algunos objetivos no fueron eliminados o clickeaste elementos incorrectos. Observa con cuidado.',
        'Repasa las instrucciones y los objetivos del reto antes de volver a intentarlo.',
        'Fíjate bien en qué elementos debes clickear y cuáles debes evitar.'
      ]
    };

    const messages = fallbackMessages[mechanicType] || fallbackMessages['quiz'];
    return messages[Math.floor(Math.random() * messages.length)];
  }

  /**
   * Limpia toda la caché (útil para testing)
   */
  static clearCache(): void {
    this.cache.clear();
  }
}

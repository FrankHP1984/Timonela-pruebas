// Setup type definitions for built-in Supabase Runtime APIs
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

console.info('Failed answer feedback server started');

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

Deno.serve(async (req) => {
  try {
    // Manejo de CORS
    if (req.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
        }
      });
    }

    if (req.method !== 'POST') {
      return new Response(JSON.stringify({
        error: 'Method not allowed'
      }), {
        status: 405,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }

    const { challenge_id, mechanic_type, failed_questions, total_questions }: FeedbackRequest = await req.json();

    if (!challenge_id || !mechanic_type || !failed_questions || !total_questions) {
      return new Response(JSON.stringify({
        error: 'challenge_id, mechanic_type, failed_questions, and total_questions are required'
      }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }

    // Obtener API keys
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    const openrouterApiKey = Deno.env.get('OPENROUTER_API_KEY');

    if (!openaiApiKey && !openrouterApiKey) {
      console.error('No API keys found, using fallback');
      return new Response(JSON.stringify({
        feedback: getFallbackMessage(mechanic_type),
        source: 'fallback'
      }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }

    const failedCount = failed_questions.length;
    const prompt = buildPrompt(mechanic_type, failed_questions, failedCount, total_questions);

    console.log('Generating feedback with AI...');
    console.log('Failed questions:', failedCount, 'of', total_questions);

    let model = 'gpt-3.5-turbo';
    let apiUrl = 'https://api.openai.com/v1/chat/completions';
    let apiKey;
    let headers;

    if (openrouterApiKey) {
      model = 'deepseek/deepseek-chat:free';
      apiUrl = 'https://openrouter.ai/api/v1/chat/completions';
      apiKey = openrouterApiKey;
      headers = {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://timonela.app',
        'X-Title': 'Timonela - Failed Answer Feedback'
      };
    } else {
      apiKey = openaiApiKey;
      headers = {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 80,
          temperature: 0.7
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        console.error('AI API error:', response.status);
        throw new Error(`AI API error: ${response.status}`);
      }

      const data = await response.json();
      let feedback = data.choices?.[0]?.message?.content?.trim() || '';

      if (feedback.length > 150) {
        feedback = feedback.substring(0, 147) + '...';
      }

      console.log('AI feedback generated successfully');

      return new Response(JSON.stringify({
        feedback,
        source: 'ai',
        model
      }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        }
      });

    } catch (aiError) {
      console.error('AI generation failed:', aiError);

      return new Response(JSON.stringify({
        feedback: getFallbackMessage(mechanic_type),
        source: 'fallback',
        error: aiError.message
      }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }

  } catch (error) {
    console.error('Server error:', error);
    return new Response(JSON.stringify({
      error: 'Internal server error',
      details: error.message
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  }
});

function buildPrompt(mechanicType: string, failedQuestions: FailedQuestion[], failedCount: number, totalQuestions: number): string {
  let questionsDetail = '';

  if (failedQuestions.length > 0 && failedQuestions[0].question_text) {
    questionsDetail = '\n\nPreguntas en las que falló:\n';
    failedQuestions.slice(0, 3).forEach((q, i) => {
      questionsDetail += `${i + 1}. "${q.question_text}"\n`;
    });
  }

  const intro = failedCount === 1
    ? `El alumno falló 1 de ${totalQuestions} preguntas.`
    : `El alumno falló ${failedCount} de ${totalQuestions} preguntas.`;

  const instruction = failedCount === 1
    ? `Escribe UNA frase corta (máximo 150 caracteres) que, sin dar la respuesta, le dé una pista útil basada en el enunciado de esa pregunta. Sé alentador. Solo la frase.`
    : `Escribe DOS frases cortas (máximo 200 caracteres en total): la primera mencionando que falló ${failedCount} preguntas, la segunda dando una pista útil basada en los enunciados. Sé alentador. Solo las frases.`;

  return `Eres tutor educativo para niños. ${intro}${questionsDetail}

${instruction}`;
}

function getFallbackMessage(mechanicType: string): string {
  const fallbackMessages: Record<string, string[]> = {
    'quiz': [
      'Revisa las preguntas marcadas. Presta atención a los detalles clave de cada opción.',
      'Lee con cuidado cada opción antes de responder. Pequeños detalles marcan la diferencia.',
      'Repasa el contenido relacionado y vuelve a intentarlo. ¡Tú puedes!',
    ],
    'point_and_drag': [
      'Fíjate bien en las características de cada elemento antes de arrastrarlo.',
      'Revisa las relaciones entre elementos. ¡Casi lo tienes!',
      'Lee con cuidado las etiquetas de cada elemento. ¡Vuelve a intentarlo!',
    ],
    'point_and_click': [
      'Observa con atención qué elementos debes seleccionar. ¡Casi!',
      'Fíjate en los detalles visuales de cada objetivo. ¡Tú puedes!',
      'Repasa las instrucciones del reto antes de volver a intentarlo.',
    ]
  };

  const messages = fallbackMessages[mechanicType] || fallbackMessages['quiz'];
  return messages[Math.floor(Math.random() * messages.length)];
}

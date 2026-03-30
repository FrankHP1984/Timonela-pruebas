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

    // Construir prompt para IA
    const failedCount = failed_questions.length;
    const prompt = buildPrompt(mechanic_type, failed_questions, failedCount, total_questions);

    console.log('Generating feedback with AI...');
    console.log('Failed questions:', failedCount, 'of', total_questions);

    // Llamar a IA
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
    const timeoutId = setTimeout(() => controller.abort(), 8000); // 8 segundos timeout

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'system',
              content: 'Eres un tutor educativo experto en dar feedback constructivo y motivador. Tus mensajes son concisos, específicos y alentadores.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 100,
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

      // Validar longitud (máximo 250 caracteres)
      if (feedback.length > 250) {
        feedback = feedback.substring(0, 247) + '...';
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
      
      // Fallback si la IA falla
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
  let mechanicContext = '';
  
  switch (mechanicType) {
    case 'quiz':
      mechanicContext = 'un cuestionario de opción múltiple';
      break;
    case 'point_and_drag':
      mechanicContext = 'un ejercicio de arrastrar y soltar elementos';
      break;
    case 'point_and_click':
      mechanicContext = 'un ejercicio de identificar y clickear objetivos';
      break;
    default:
      mechanicContext = 'un reto educativo';
  }

  let questionsDetail = '';
  if (failedQuestions.length > 0 && failedQuestions[0].question_text) {
    questionsDetail = '\n\nPreguntas fallidas:\n';
    failedQuestions.slice(0, 3).forEach((q, i) => {
      questionsDetail += `${i + 1}. Pregunta: "${q.question_text}"\n`;
      questionsDetail += `   Respuesta del estudiante: "${q.user_answer}"\n`;
      questionsDetail += `   Respuesta correcta: "${q.correct_answer}"\n\n`;
    });
  }

  return `El estudiante falló ${failedCount} de ${totalQuestions} preguntas en ${mechanicContext}.${questionsDetail}

Genera un mensaje de feedback constructivo y motivador de MÁXIMO 200 caracteres que:
1. Identifique el error común o patrón
2. Dé una pista específica y útil
3. Sea alentador y positivo

Responde SOLO con el mensaje de feedback, sin explicaciones adicionales ni formato markdown.`;
}

function getFallbackMessage(mechanicType: string): string {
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

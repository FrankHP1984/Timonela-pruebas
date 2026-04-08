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

// Dominios permitidos para CORS
const ALLOWED_ORIGINS = [
  'https://timonela.app',
  'https://www.timonela.app',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000'
];

function getCorsHeaders(origin: string | null): HeadersInit {
  const allowedOrigin = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
  };
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);
  
  try {
    // Manejo de CORS
    if (req.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    if (req.method !== 'POST') {
      return new Response(JSON.stringify({
        error: 'Method not allowed'
      }), {
        status: 405,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders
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
          ...corsHeaders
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
          ...corsHeaders
        }
      });
    }

    const failedCount = failed_questions.length;
    const prompt = buildPrompt(mechanic_type, failed_questions, failedCount, total_questions);

    console.log('Generating feedback with AI...');
    console.log('Failed questions:', failedCount, 'of', total_questions);

    // Lista de modelos gratuitos de OpenRouter para intentar en orden
    // Ordenados por velocidad y confiabilidad
    const freeModels = [
      'openai/gpt-oss-20b:free',           // 21B - Rápido y confiable
      'nvidia/nemotron-nano-9b-v2:free',   // 9B - Muy rápido
      'meta-llama/llama-3.3-70b-instruct:free', // 70B - Más lento pero potente
      'qwen/qwen3-coder-480b-a35b:free'    // 480B MoE - Más lento
    ];

    let feedback = '';
    let usedModel = '';
    let lastError = null;

    // Intentar con OpenRouter primero (múltiples modelos)
    if (openrouterApiKey) {
      for (const model of freeModels) {
        try {
          console.log(`Intentando con modelo: ${model}`);
          
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 8000);

          const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${openrouterApiKey}`,
              'Content-Type': 'application/json',
              'HTTP-Referer': 'https://timonela.app',
              'X-Title': 'Timonela - Failed Answer Feedback'
            },
            body: JSON.stringify({
              model,
              messages: [{ role: 'user', content: prompt }],
              max_tokens: 120,
              temperature: 0.7
            }),
            signal: controller.signal
          });

          clearTimeout(timeoutId);

          if (response.ok) {
            const data = await response.json();
            feedback = data.choices?.[0]?.message?.content?.trim() || '';
            
            if (feedback) {
              usedModel = model;
              console.log(`✅ Éxito con modelo: ${model}`);
              break; // Salir del loop si funcionó
            }
          } else {
            console.log(`❌ Modelo ${model} falló con status: ${response.status}`);
            lastError = new Error(`Status ${response.status}`);
          }
        } catch (error) {
          console.log(`❌ Error con modelo ${model}:`, error.message);
          lastError = error;
          continue; // Intentar con el siguiente modelo
        }
      }
    }

    // Si OpenRouter falló con todos los modelos, intentar con OpenAI
    if (!feedback && openaiApiKey) {
      try {
        console.log('Intentando con OpenAI GPT-3.5-turbo');
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${openaiApiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 120,
            temperature: 0.7
          }),
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (response.ok) {
          const data = await response.json();
          feedback = data.choices?.[0]?.message?.content?.trim() || '';
          usedModel = 'gpt-3.5-turbo';
          console.log('✅ Éxito con OpenAI');
        }
      } catch (error) {
        console.log('❌ Error con OpenAI:', error.message);
        lastError = error;
      }
    }

    // Si obtuvimos feedback de algún modelo, devolverlo
    if (feedback) {
      // Truncar inteligentemente en el último espacio antes del límite
      if (feedback.length > 190) {
        const truncated = feedback.substring(0, 187);
        const lastSpace = truncated.lastIndexOf(' ');
        // Solo truncar en espacio si está después de la mitad del límite
        feedback = (lastSpace > 95 ? truncated.substring(0, lastSpace) : truncated) + '...';
      }

      console.log('AI feedback generated successfully');

      return new Response(JSON.stringify({
        feedback,
        source: 'ai',
        model: usedModel
      }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders
        }
      });
    } else {
      // Si todos los modelos fallaron, devolver mensaje de fallback
      console.error('All AI models failed, using fallback');

      return new Response(JSON.stringify({
        feedback: getFallbackMessage(mechanic_type),
        source: 'fallback',
        error: lastError ? (lastError as Error).message : 'All models failed'
      }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders
        }
      });
    }

  } catch (error) {
    console.error('Server error:', error);
    return new Response(JSON.stringify({
      error: 'Internal server error',
      details: (error as Error).message
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });
  }
});

function buildPrompt(mechanicType: string, failedQuestions: FailedQuestion[], failedCount: number, totalQuestions: number): string {
  let questionsDetail = '';

  if (failedQuestions.length > 0 && failedQuestions[0].question_text) {
    questionsDetail = '\n\nPreguntas en las que fallaste:\n';
    failedQuestions.slice(0, 3).forEach((q, i) => {
      questionsDetail += `${i + 1}. "${q.question_text}"\n`;
    });
  }

  const intro = failedCount === 1
    ? `Fallaste 1 de ${totalQuestions} preguntas.`
    : `Fallaste ${failedCount} de ${totalQuestions} preguntas.`;

  const instruction = failedCount === 1
    ? `Escribe UNA frase corta (máximo 190 caracteres) hablando directamente al alumno (usando "tú"), que sin dar la respuesta, le dé una pista útil basada en el enunciado de esa pregunta. Sé alentador. Solo la frase.`
    : `Escribe entre 3 y 4 frases cortas (máximo 240 caracteres en total) hablando directamente al alumno (usando "tú"): menciona que falló ${failedCount} preguntas y da pistas útiles basadas en los enunciados. Sé alentador y específico.`;

  return `Eres tutor educativo para niños. Habla directamente al alumno usando "tú". ${intro}${questionsDetail}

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

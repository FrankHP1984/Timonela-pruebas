// Setup type definitions for built-in Supabase Runtime APIs
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'npm:@supabase/supabase-js@2';
console.info('Challenge recommendations server started');
Deno.serve(async (req)=>{
  let prompt = "No se generó prompt de IA - se usaron recomendaciones por defecto";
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
          'Content-Type': 'application/json'
        }
      });
    }
    const { challenge_id, user_id } = await req.json();
    if (!challenge_id || !user_id) {
      return new Response(JSON.stringify({
        error: 'challenge_id and user_id are required'
      }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json'
        }
      });
    }
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    const openrouterApiKey = Deno.env.get('OPENROUTER_API_KEY');
    if (!openaiApiKey && !openrouterApiKey) {
      return new Response(JSON.stringify({
        error: 'No valid API key found'
      }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json'
        }
      });
    }
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    // 1. Obtener información del reto
    const { data: challengeData, error: challengeError } = await supabase.from('challenges').select(`
        id,
        name,
        mechanic_type_id,
        mechanic_types(id, name)
      `).eq('id', challenge_id).single();
    if (challengeError || !challengeData) {
      return new Response(JSON.stringify({
        error: 'Challenge not found'
      }), {
        status: 404,
        headers: {
          'Content-Type': 'application/json'
        }
      });
    }
    // 2. Obtener preguntas del reto
    const { data: questions, error: questionsError } = await supabase.from('challenge_questions').select('*').eq('challenge_id', challenge_id).order('order_num');
    if (questionsError) {
      console.error('Error fetching questions:', questionsError);
      return new Response(JSON.stringify({
        error: 'Failed to fetch challenge questions'
      }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json'
        }
      });
    }
    // Si no hay preguntas, generar recomendación genérica para la mecánica
    if (!questions || questions.length === 0) {
      return new Response(JSON.stringify({
        prompt: "Sin preguntas en el reto - recomendación genérica por mecánica",
        success: true,
        challenge_id,
        challenge_name: challengeData.name,
        mechanic_type: challengeData.mechanic_types?.name || 'Desconocido',
        recommendations: [
          {
            question_id: null,
            question_text: null,
            recommendation: `¡Excelente trabajo interactuando con esta mecánica de ${challengeData.mechanic_types?.name || 'juego'}! Continúa practicando para mejorar tus habilidades.`,
            has_enough_data: false
          }
        ],
        total_questions: 0,
        questions_with_data: 0,
        questions_without_data: 0
      }), {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }
    // 3. Analizar cada pregunta y obtener datos estadísticos de otros estudiantes
    const questionAnalyses: any[] = [];
    for (const question of questions){
      // Contar respuestas de otros estudiantes para esta pregunta (EXCLUYENDO al usuario actual)
      const { count: otherAnswersCount } = await supabase.from('user_answers').select('*', {
        count: 'exact',
        head: true
      }).eq('question_id', question.id).neq('user_id', user_id);
      questionAnalyses.push({
        question_id: question.id,
        question_text: question.question,
        question_type: question.question_type,
        other_answers_count: otherAnswersCount || 0,
        has_enough_data: (otherAnswersCount || 0) >= 10
      });
    }
    // 4. Generar recomendaciones - UNA SOLA LLAMADA A LA IA para todo el reto
    const recommendations: any[] = [];
    // Agrupar preguntas por tipo de análisis
    const questionsWithData = questionAnalyses.filter((q)=>q.has_enough_data);
    const questionsWithoutData = questionAnalyses.filter((q)=>!q.has_enough_data);
    // Para preguntas CON suficientes datos de otros estudiantes
    if (questionsWithData.length > 0) {
      // Obtener muestras de respuestas de los últimos 10 estudiantes para contexto
      const contextPromises = questionsWithData.map(async (analysis)=>{
        console.log(`🔍 DEBUG: Processing context for question ${analysis.question_id}: "${analysis.question_text}"`);
        
        const { data: otherAnswers } = await supabase.from('user_answers').select(`
            answer_text,
            answer_data,
            selected_option_id,
            is_correct,
            answered_at,
            challenge_questions!inner(
              question,
              question_type,
              answer_options(
                id,
                option_text,
                is_correct
              )
            )
          `).eq('question_id', analysis.question_id).neq('user_id', user_id).order('answered_at', {
          ascending: false
        }).limit(20); // Aumentado para drag & drop que puede tener múltiples registros por pregunta
        
        console.log(`   - Raw answers found: ${otherAnswers?.length || 0}`);
        
        // Procesar respuestas específicamente para drag & drop
        let processedAnswers = otherAnswers || [];
        
        // Si es mecánica drag & drop, agrupar respuestas por estudiante/intento
        if (challengeData.mechanic_types?.name === 'point_and_drag') {
          console.log(`🔍 DEBUG: Processing drag & drop for question ${analysis.question_id}`);
          console.log(`   - Original answers count: ${processedAnswers.length}`);
          
          const answersByAttempt = new Map();
          
          processedAnswers.forEach(answer => {
            const attemptKey = `${answer.user_id}_${answer.attempt_id || 'no_attempt'}`;
            if (!answersByAttempt.has(attemptKey)) {
              answersByAttempt.set(attemptKey, []);
            }
            answersByAttempt.get(attemptKey).push(answer);
          });
          
          console.log(`   - Grouped into ${answersByAttempt.size} attempts`);
          
          // Convertir a formato resumido por intento
          processedAnswers = Array.from(answersByAttempt.values()).map(attemptAnswers => {
            const totalItems = attemptAnswers.length;
            const correctItems = attemptAnswers.filter(a => a.is_correct).length;
            const incorrectItems = attemptAnswers.filter(a => !a.is_correct);
            
            // Analizar patrones de error específicos de drag & drop
            const errorPatterns = incorrectItems.map(item => {
              try {
                const answerData = typeof item.answer_data === 'string' 
                  ? JSON.parse(item.answer_data) 
                  : item.answer_data;
                
                return {
                  item_content: answerData?.item_content || 'Elemento desconocido',
                  target_selected: answerData?.target_label || answerData?.target_id || 'Destino desconocido',
                  correct_target: answerData?.correct_target_id || 'Destino correcto desconocido',
                  error_type: getDragDropErrorType(answerData)
                };
              } catch (e) {
                return {
                  item_content: item.answer_text?.split(' → ')[0] || 'Elemento desconocido',
                  target_selected: item.answer_text?.split(' → ')[1] || 'Destino desconocido',
                  error_type: 'unknown'
                };
              }
            });
            
            return {
              ...attemptAnswers[0], // Mantener estructura base
              total_items: totalItems,
              correct_items: correctItems,
              accuracy: totalItems > 0 ? (correctItems / totalItems) : 0,
              error_patterns: errorPatterns,
              is_drag_drop_summary: true
            };
          }).slice(0, 10); // Máximo 10 intentos para análisis
          
          console.log(`   - Final processed answers: ${processedAnswers.length}`);
          console.log(`   - Sample processed answer:`, processedAnswers[0] ? {
            total_items: processedAnswers[0].total_items,
            correct_items: processedAnswers[0].correct_items,
            is_drag_drop_summary: processedAnswers[0].is_drag_drop_summary
          } : 'No processed answers');
        }

        console.log(`✅ Finished processing question ${analysis.question_id} - Final answers: ${processedAnswers.length}`);

        return {
          ...analysis,
          context_answers: processedAnswers
        };
      });
      const questionsWithContext = await Promise.all(contextPromises);
      console.log('📋 Questions with context loaded:', questionsWithContext.length);
      console.log('🔍 DEBUG: questionsWithContext structure:', questionsWithContext.map(q => ({
        question_id: q.question_id,
        question_text: q.question_text,
        context_answers_count: q.context_answers?.length || 0,
        is_drag_drop: q.context_answers?.[0]?.is_drag_drop_summary || false
      })));
      
      // 🔍 DEBUG: Verificar que se obtuvieron respuestas de otros estudiantes
      questionsWithContext.forEach((q, index) => {
        console.log(`📊 Question ${index + 1} (${q.question_id}):`);
        console.log(`   - Question text: "${q.question_text}"`);
        console.log(`   - Context answers: ${q.context_answers?.length || 0}`);
        console.log(`   - Sample answers:`, q.context_answers?.slice(0, 2).map(a => ({
          answer_text: a.answer_text,
          selected_option_id: a.selected_option_id,
          is_correct: a.is_correct
        })));
      });
      
      // Crear prompt para recomendaciones PREVENTIVAS
      const unifiedPrompt = `
Eres un tutor educativo especializado en preparar estudiantes para retos académicos.

CONTEXTO DEL RETO:
- Nombre: "${challengeData.name}"
- Tipo de mecánica: "${challengeData.mechanic_types?.name || 'Desconocido'}"

ANÁLISIS DE LOS ÚLTIMOS ESTUDIANTES:
${questionsWithContext.map((q, index)=>{
  console.log(`🔍 DEBUG: Building prompt for question ${index + 1}:`, {
    question_id: q.question_id,
    question_text: q.question_text,
    has_context_answers: !!q.context_answers,
    context_answers_length: q.context_answers?.length || 0,
    is_drag_drop_summary: q.context_answers?.[0]?.is_drag_drop_summary || false
  });
  
  return `
PREGUNTA ${index + 1}:
- Texto: "${q.question_text}"
- Tipo: ${q.question_type}
${q.context_answers && q.context_answers[0]?.is_drag_drop_summary ? 
  // Formato especial para drag & drop
  `- Rendimiento en Drag & Drop de los últimos estudiantes:
${q.context_answers.map((attempt, idx) => `
  Intento ${idx + 1}: ${attempt.correct_items}/${attempt.total_items} correctos (${Math.round(attempt.accuracy * 100)}%)
  Errores comunes: ${attempt.error_patterns.map(err => 
    `"${err.item_content}" arrastrado a "${err.target_selected}" (debería ir a "${err.correct_target}")"`
  ).slice(0, 3).join(', ')}${attempt.error_patterns.length === 0 ? 'Ningún error' : ''}
`).join('')}` :
  // Formato para otros tipos de preguntas
  `- Rendimiento de los últimos estudiantes: ${q.context_answers.map((a)=>{
    let responseText = a.answer_text || 'Sin respuesta de texto';
    if (a.selected_option_id && q.question_type === 'multiple_choice' && a.challenge_questions?.answer_options) {
      try {
        const optionIds = typeof a.selected_option_id === 'string' ? [a.selected_option_id] : a.selected_option_id;
        const selectedOptions = a.challenge_questions.answer_options.filter((opt)=>Array.isArray(optionIds) ? optionIds.includes(opt.id) : optionIds === opt.id);
        if (selectedOptions.length > 0) {
          const optionTexts = selectedOptions.map((opt)=>opt.option_text).join(', ');
          responseText = `"${optionTexts}"`;
        }
      } catch (e) {}
    }
    return `${responseText} (${a.is_correct ? '✓ Correcto' : '✗ Incorrecto'})`;
  }).join(', ')}`
}
${q.context_answers && q.context_answers[0]?.is_drag_drop_summary ? 
  `- Patrones de error más frecuentes en Drag & Drop:
${q.context_answers.flatMap(a => a.error_patterns).slice(0, 5).map(err => 
    `  • "${err.item_content}" arrastrado incorrectamente a "${err.target_selected}"`
  ).join('\n')}` :
  `- Errores comunes observados: ${q.context_answers.filter((a)=>!a.is_correct).slice(0, 3).map((a)=>{
    if (a.selected_option_id && q.question_type === 'multiple_choice' && a.challenge_questions?.answer_options) {
      try {
        const optionIds = typeof a.selected_option_id === 'string' ? [a.selected_option_id] : a.selected_option_id;
        const selectedOptions = a.challenge_questions.answer_options.filter((opt)=>Array.isArray(optionIds) ? optionIds.includes(opt.id) : optionIds === opt.id);
        if (selectedOptions.length > 0) {
          return selectedOptions.map((opt)=>`"${opt.option_text}"`).join(', ');
        }
      } catch (e) {}
    }
    return a.answer_text || 'Respuesta incorrecta sin texto';
  }).join(', ')}`
}
`;
}).join('\n')}

INSTRUCCIONES:
Genera UNA recomendación PREVENTIVA por cada pregunta para preparar al estudiante ANTES de hacer el reto.

${challengeData.mechanic_types?.name === 'point_and_drag' ? 
`Para mecánicas de DRAG & DROP (arrastrar y soltar), enfócate en:
- Consejos sobre cómo analizar las relaciones entre elementos
- Advertencias sobre confusiones comunes entre categorías similares
- Técnicas para verificar conexiones antes de soltar elementos
- Patrones de error específicos observados en otros estudiantes` :
`Para este tipo de mecánica, enfócate en consejos generales de preparación.`}

Cada recomendación debe ser:
- Preparatoria y orientativa (no retroalimentación)
- Basada en los errores comunes de otros estudiantes
- Consejos específicos para evitar las equivocaciones más frecuentes
- Motivadora y apropiada para estudiantes jóvenes (1-2 líneas)

Ejemplos de enfoque:
- "Ten cuidado con X, muchos estudiantes se confunden en..."
- "Recuerda que Y es importante porque..."
- "Fíjate bien en Z antes de responder..."

Responde en formato JSON:
{
  "recommendations": [
    {
      "question_index": 1,
      "recommendation": "tu recomendación preventiva aquí"
    },
    ...
  ]
}
`;
      prompt = unifiedPrompt;
      console.log('🔍 DEBUG: Full prompt generated:');
      console.log('================== PROMPT START ==================');
      console.log(unifiedPrompt);
      console.log('================== PROMPT END ==================');
      console.log('🤖 Calling AI with prompt length:', unifiedPrompt.length);
      console.log('📊 Questions with data:', questionsWithContext.length);
      
      try {
        const aiRecommendations = await generateAIRecommendations(unifiedPrompt, openaiApiKey, openrouterApiKey);
        console.log('✅ AI Response received:', JSON.stringify(aiRecommendations, null, 2));
        
        // Mapear recomendaciones a las preguntas
        questionsWithContext.forEach((question, index)=>{
          const aiRec = aiRecommendations.recommendations?.[index];
          console.log(`📝 Question ${index + 1}:`);
          console.log(`   - Question ID: ${question.question_id}`);
          console.log(`   - AI recommendations array length: ${aiRecommendations.recommendations?.length || 0}`);
          console.log(`   - AI rec for index ${index}:`, aiRec);
          console.log(`   - AI rec text: "${aiRec?.recommendation}"`);
          console.log(`   - Will use: ${aiRec?.recommendation ? 'AI' : 'DEFAULT'}`);
          
          recommendations.push({
            question_id: question.question_id,
            question_text: question.question_text,
            recommendation: aiRec?.recommendation || getDefaultPreventiveRecommendation(question.question_type, challengeData.mechanic_types?.name),
            has_enough_data: true,
            source: aiRec?.recommendation ? 'ai' : 'default', // 🔍 DEBUG: Origen de la recomendación
            ai_recommendation_raw: aiRec // 🔍 DEBUG: Recomendación cruda de la IA
          });
        });
      } catch (error) {
        console.error('❌ Error generating AI recommendations:', error);
        // Fallback a recomendaciones por defecto
        questionsWithContext.forEach((question)=>{
          console.log(`🔄 Using fallback for question: ${question.question_text}`);
          recommendations.push({
            question_id: question.question_id,
            question_text: question.question_text,
            recommendation: getDefaultPreventiveRecommendation(question.question_type, challengeData.mechanic_types?.name),
            has_enough_data: true,
            source: 'fallback' // 🔍 DEBUG: Marca como fallback
          });
        });
      }
    }
    // Para preguntas SIN suficientes datos de otros estudiantes
    questionsWithoutData.forEach((question)=>{
      console.log(`📉 No enough data for question: ${question.question_text} (${question.other_answers_count} answers)`);
      recommendations.push({
        question_id: question.question_id,
        question_text: question.question_text,
        recommendation: getDefaultPreventiveRecommendation(question.question_type, challengeData.mechanic_types?.name),
        has_enough_data: false,
        source: 'no_data' // 🔍 DEBUG: Sin datos suficientes
      });
    });
    return new Response(JSON.stringify({
      prompt: prompt,
      success: true,
      challenge_id,
      challenge_name: challengeData.name,
      mechanic_type: challengeData.mechanic_types?.name || 'Desconocido',
      recommendations,
      total_questions: questions.length,
      questions_with_data: questionsWithData.length,
      questions_without_data: questionsWithoutData.length,
      // 🔍 DEBUG INFO
      debug_info: {
        questionAnalyses: questionAnalyses.map(q => ({
          question_id: q.question_id,
          other_answers_count: q.other_answers_count,
          has_enough_data: q.has_enough_data
        })),
        ai_was_called: questionsWithData.length > 0
      }
    }), {
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (error) {
    console.error('Error in challenge-recommendations:', error);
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
async function generateAIRecommendations(prompt, openaiApiKey, openrouterApiKey) {
  const freeModels = [
    'openai/gpt-oss-20b:free',
    'nvidia/nemotron-nano-9b-v2:free',
    'meta-llama/llama-3.3-70b-instruct:free',
    'qwen/qwen3-coder-480b-a35b:free'
  ];

  let content = '';
  let lastError = null;

  // Intentar con OpenRouter (múltiples modelos)
  if (openrouterApiKey) {
    for (const model of freeModels) {
      try {
        console.log(`🔄 Intentando con modelo: ${model}`);
        
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${openrouterApiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://timonela.app',
            'X-Title': 'Timonela - Smart Recommendations'
          },
          body: JSON.stringify({
            model,
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 500,
            temperature: 0.7
          })
        });

        const data = await response.json();
        console.log(`📊 ${model} - Status:`, response.status);

        if (response.ok && !data.error) {
          content = data.choices?.[0]?.message?.content?.trim() || '';
          if (content) {
            console.log(`✅ Éxito con modelo: ${model}`);
            break;
          }
        } else {
          console.log(`❌ ${model} falló:`, data.error || response.status);
          lastError = new Error(`Status ${response.status}`);
        }
      } catch (error) {
        console.log(`❌ Error con ${model}:`, error.message);
        lastError = error;
        continue;
      }
    }
  }

  // Intentar con OpenAI si OpenRouter falló
  if (!content && openaiApiKey) {
    try {
      console.log('🔄 Intentando con OpenAI GPT-3.5-turbo');
      
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openaiApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 500,
          temperature: 0.7
        })
      });

      const data = await response.json();
      
      if (response.ok && !data.error) {
        content = data.choices?.[0]?.message?.content?.trim() || '';
        console.log('✅ Éxito con OpenAI');
      }
    } catch (error) {
      console.log('❌ Error con OpenAI:', error.message);
      lastError = error;
    }
  }

  if (!content) {
    throw new Error(lastError ? lastError.message : 'All AI models failed');
  }

  console.log('🔍 AI Raw Content:', content);
  
  try {
    const parsed = JSON.parse(content);
    console.log('✅ AI Parsed Successfully:', JSON.stringify(parsed, null, 2));
    return parsed;
  } catch (parseError) {
    console.error('❌ Error parsing AI response:', parseError);
    console.error('❌ Raw content that failed to parse:', content);
    throw new Error('Invalid AI response format');
  }
}
function getDragDropErrorType(answerData) {
  if (!answerData || !answerData.target_id || !answerData.correct_target_id) {
    return 'unknown';
  }
  
  // Si son exactamente iguales, no es error
  if (answerData.target_id === answerData.correct_target_id) {
    return 'none'; // No es error
  }
  
  // Diferentes tipos de errores comunes en drag & drop
  const targetSelected = answerData.target_id;
  const correctTarget = answerData.correct_target_id;
  
  // Error de categoría similar (ej: ecosistema ártico vs marino)
  if (targetSelected && correctTarget) {
    const selectedLower = targetSelected.toLowerCase();
    const correctLower = correctTarget.toLowerCase();
    
    // Errores de ecosistemas
    if ((selectedLower.includes('artico') && correctLower.includes('marino')) ||
        (selectedLower.includes('marino') && correctLower.includes('artico'))) {
      return 'ecosystem_confusion';
    }
    
    // Errores de secuencia (pasos intercambiados)
    if (selectedLower.includes('paso') && correctLower.includes('paso')) {
      return 'sequence_confusion';
    }
    
    // Errores de inventores/científicos
    if ((selectedLower.includes('edison') && correctLower.includes('bell')) ||
        (selectedLower.includes('bell') && correctLower.includes('edison'))) {
      return 'person_confusion';
    }
  }
  
  return 'category_mismatch';
}

function getDefaultRecommendation(userAnswers) {
  if (!userAnswers || userAnswers.length === 0) {
    return 'Sigue practicando este tipo de ejercicios para mejorar tus habilidades. ¡Cada intento te acerca más al éxito!';
  }
  const correctAnswers = userAnswers.filter((a)=>a.is_correct).length;
  const totalAnswers = userAnswers.length;
  const isCorrect = correctAnswers > totalAnswers / 2;
  if (isCorrect) {
    return '¡Excelente trabajo! Tu comprensión de este tema es muy buena. Sigue así para consolidar tu aprendizaje.';
  } else {
    return 'Te recomiendo repasar este tema y volver a intentarlo. ¡La práctica constante es la clave del éxito!';
  }
}
function getDefaultPreventiveRecommendation(questionType, mechanicType = null) {
  // Recomendaciones específicas para point_and_drag
  if (mechanicType === 'point_and_drag' || questionType === 'drag_drop') {
    return 'Observa cuidadosamente las relaciones entre elementos antes de arrastrar. Lee las etiquetas de destino y piensa en qué elementos pertenecen juntos antes de soltar.';
  }
  
  const recommendations = {
    'multiple_choice': 'Lee cuidadosamente todas las opciones antes de seleccionar tu respuesta. Muchos estudiantes se apresuran y eligen la primera que parece correcta.',
    'open_text': 'Estructura tu respuesta de manera clara y concisa. Piensa antes de escribir y revisa tu texto antes de enviarlo.',
    'drag_drop': 'Observa bien las relaciones entre los elementos antes de hacer las conexiones. Tómate tiempo para analizar cada elemento.',
    'point_click': 'Examina cuidadosamente toda la interfaz antes de hacer clic. Los elementos importantes suelen tener pistas visuales.',
    'default': 'Concéntrate y lee las instrucciones con atención. Tómate tu tiempo para entender bien qué se te está pidiendo antes de empezar.'
  };
  return recommendations[questionType] || recommendations['default'];
}

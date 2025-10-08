// Setup type definitions for built-in Supabase Runtime APIs
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'npm:@supabase/supabase-js@2';
console.info('Server started');
Deno.serve(async (req)=>{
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
    const { attempt_id } = await req.json();
    if (!attempt_id) {
      return new Response(JSON.stringify({
        error: 'attempt_id is required'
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
    // 1. Obtener respuestas del usuario
    const { data: userAnswers, error: userAnswersError } = await supabase.from('user_answers').select(`
        *,
        challenge_questions!inner(
          challenge_id,
          challenges!inner(
            id,
            name,
            mechanic_type_id,
            mechanic_types(id, name)
          )
        )
      `).eq('attempt_id', attempt_id);
    if (userAnswersError) {
      console.error('Error fetching user answers:', userAnswersError);
      return new Response(JSON.stringify({
        error: 'Failed to fetch user answers'
      }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json'
        }
      });
    }
    if (!userAnswers || userAnswers.length === 0) {
      return new Response(JSON.stringify({
        error: 'No answers found for this attempt'
      }), {
        status: 404,
        headers: {
          'Content-Type': 'application/json'
        }
      });
    }
    // 2. Agrupar por challenge y luego por pregunta
    const challengeGroups = userAnswers.reduce((groups, answer)=>{
      const challengeId = answer.challenge_questions.challenge_id;
      const challengeName = answer.challenge_questions.challenges.name;
      const mechanicTypeId = answer.challenge_questions.challenges.mechanic_type_id;
      const mechanicType = answer.challenge_questions?.challenges?.mechanic_types?.name || 'Desconocido';
      const questionId = answer.question_id;
      if (!groups[challengeId]) {
        groups[challengeId] = {
          challenge_id: challengeId,
          challenge_name: challengeName,
          mechanic_type: mechanicType,
          mechanic_type_id: mechanicTypeId,
          questions: {}
        };
      }
      // Agrupar por pregunta dentro del challenge
      if (questionId) {
        if (!groups[challengeId].questions[questionId]) {
          groups[challengeId].questions[questionId] = {
            question_id: questionId,
            user_answers: []
          };
        }
        groups[challengeId].questions[questionId].user_answers.push(answer);
      } else {
        // Para mecánicas sin preguntas (como PAUSE), crear una entrada especial
        if (!groups[challengeId].questions['mechanic_interaction']) {
          groups[challengeId].questions['mechanic_interaction'] = {
            question_id: null,
            user_answers: []
          };
        }
        groups[challengeId].questions['mechanic_interaction'].user_answers.push(answer);
      }
      return groups;
    }, {});
    const recommendations = [];
    // 3. Para cada reto y cada pregunta, generar recomendación
    for (const challengeId of Object.keys(challengeGroups)){
      const challengeData = challengeGroups[challengeId];
      // Iterar sobre cada pregunta del reto
      for (const questionKey of Object.keys(challengeData.questions)){
        const questionData = challengeData.questions[questionKey];
        const questionId = questionData.question_id;
        // Obtener respuestas de otros usuarios para esta pregunta específica
        let otherAnswers = [];
        if (questionId) {
          const { data: otherAnswersData } = await supabase.from('user_answers').select(`
              answer_text,
              selected_option_id,
              is_correct,
              answer_data,
              element_id,
              challenge_questions!inner(
                id,
                question,
                challenge_question_options(id, option_text)
              )
            `).eq('question_id', questionId).neq('attempt_id', attempt_id).order('answered_at', {
            ascending: false
          }).limit(5);
          otherAnswers = otherAnswersData || [];
        }
        const userAnswerSummary = formatUserAnswers(questionData.user_answers);
        const otherAnswersSummary = formatOtherAnswers(otherAnswers);
        // Obtener contexto de la pregunta específica
        let questionContext = '';
        if (questionId && questionData.user_answers.length > 0) {
          // Obtener el texto de la pregunta desde la primera respuesta
          const { data: questionInfo } = await supabase.from('challenge_questions').select('question, question_type').eq('id', questionId).single();
          questionContext = questionInfo ? `\nPREGUNTA ESPECÍFICA: "${questionInfo.question}"\nTipo: ${questionInfo.question_type}` : '';
        }
        const prompt = `
Eres un tutor educativo especializado en retroalimentación constructiva. 

CONTEXTO DEL RETO:
- Nombre: "${challengeData.challenge_name}"
- Tipo de mecánica: "${challengeData.mechanic_type}"${questionContext}

RESPUESTA DEL ESTUDIANTE:
${userAnswerSummary}

RESPUESTAS DE OTROS ESTUDIANTES (para contexto):
${otherAnswersSummary}

INSTRUCCIONES:
Genera una recomendación de 1-2 líneas que sea:
- Constructiva y motivadora
- Específica para esta pregunta/tema particular
- Orientada a mejorar el aprendizaje en este concepto específico
- Apropiada para estudiantes jóvenes

${questionId ? 'Enfócate en el tema específico de esta pregunta.' : 'Enfócate en la interacción general con la mecánica.'}

Responde SOLO con la recomendación, sin explicaciones adicionales.
`;
        let model;
        let apiUrl;
        let apiKey;
        let headers;
        if (openrouterApiKey) {
          model = 'deepseek/deepseek-chat:free';
          apiUrl = 'https://openrouter.ai/api/v1/chat/completions ';
          apiKey = openrouterApiKey;
          headers = {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          };
        } else {
          model = 'gpt-3.5-turbo';
          apiUrl = 'https://api.openai.com/v1/chat/completions ';
          apiKey = openaiApiKey;
          headers = {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          };
        }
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
              max_tokens: 120,
              temperature: 0.7
            })
          });
          const data = await response.json();
          if (!response.ok || data.error) {
            throw new Error(`API error: ${JSON.stringify(data.error)}`);
          }
          const recommendation = data.choices?.[0]?.message?.content?.trim() || 'Sigue practicando y mejorando. ¡Cada intento te acerca más al éxito!';
          const correctAnswers = questionData.user_answers.filter((a)=>a.is_correct).length;
          const totalAnswers = questionData.user_answers.length;
          const isCorrect = correctAnswers > totalAnswers / 2;
          recommendations.push({
            challenge_id: challengeId,
            challenge_name: challengeData.challenge_name,
            question_id: questionId,
            question_text: questionContext ? questionContext.split('"')[1] : null,
            user_answer: userAnswerSummary,
            recommendation,
            is_correct: isCorrect,
            mechanic_type_id: challengeData.mechanic_type_id,
            mechanic_type_name: challengeData.mechanic_type || 'Sin nombre'
          });
        } catch (error) {
          console.error('Error calling LLM:', error.message);
          const correctAnswers = questionData.user_answers.filter((a)=>a.is_correct).length;
          const totalAnswers = questionData.user_answers.length;
          const isCorrect = correctAnswers > totalAnswers / 2;
          recommendations.push({
            challenge_id: challengeId,
            challenge_name: challengeData.challenge_name,
            question_id: questionId,
            question_text: questionContext ? questionContext.split('"')[1] : null,
            user_answer: userAnswerSummary,
            recommendation: isCorrect ? '¡Excelente trabajo! Tu comprensión de este tema es muy buena.' : 'Te recomiendo repasar este tema. ¡Sigue practicando!',
            is_correct: isCorrect,
            mechanic_type_id: challengeData.mechanic_type_id,
            mechanic_type_name: challengeData.mechanic_type || 'Sin nombre'
          });
        }
      }
    }
    return new Response(JSON.stringify({
      success: true,
      recommendations,
      total_recommendations: recommendations.length,
      challenges_analyzed: Object.keys(challengeGroups).length
    }), {
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (error) {
    console.error('Error in generate-adventure-recommendations:', error);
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
function formatUserAnswers(userAnswers) {
  if (userAnswers.length === 0) return 'Sin respuestas';
  return userAnswers.map((answer, index)=>{
    let answerText = '';
    if (answer.answer_text) {
      answerText = answer.answer_text;
    } else if (answer.selected_option_id) {
      answerText = `Opción seleccionada: ${answer.selected_option_id}`;
    } else {
      answerText = 'Respuesta interactiva';
    }
    const status = answer.is_correct ? '✓' : '✗';
    return `${index + 1}. ${answerText} ${status}`;
  }).join('\n');
}
function formatOtherAnswers(otherAnswers) {
  if (otherAnswers.length === 0) return 'No hay respuestas de otros estudiantes disponibles';
  return otherAnswers.slice(0, 5).map((answer, index)=>{
    let answerText = '';
    if (answer.answer_text) {
      answerText = answer.answer_text;
    } else if (answer.selected_option_id && answer.challenge_questions?.challenge_question_options) {
      const option = answer.challenge_questions.challenge_question_options.find((opt)=>opt.id === answer.selected_option_id);
      answerText = option ? option.option_text : 'Opción seleccionada';
    } else {
      answerText = 'Respuesta interactiva';
    }
    const status = answer.is_correct ? '✓' : '✗';
    return `- ${answerText} ${status}`;
  }).join('\n');
}

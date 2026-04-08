// Setup type definitions for built-in Supabase Runtime APIs
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
console.info("Challenge recommendations server started");
Deno.serve(async (req) => {
  const prompt =
    "No se generó prompt de IA - se usaron recomendaciones por defecto";
  try {
    // Manejo de CORS
    if (req.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers":
            "authorization, x-client-info, apikey, content-type",
        },
      });
    }
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({
          error: "Method not allowed",
        }),
        {
          status: 405,
          headers: {
            "Content-Type": "application/json",
          },
        }
      );
    }
    const { adventure_id, user_id } = await req.json();
    if (!adventure_id || !user_id) {
      return new Response(
        JSON.stringify({
          error: "adventure_id and user_id are required",
        }),
        {
          status: 400,
          headers: {
            "Content-Type": "application/json",
          },
        }
      );
    }
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const openaiApiKey = Deno.env.get("OPENAI_API_KEY");
    const openrouterApiKey = Deno.env.get("OPENROUTER_API_KEY");
    if (!openaiApiKey && !openrouterApiKey) {
      return new Response(
        JSON.stringify({
          error: "No valid API key found",
        }),
        {
          status: 500,
          headers: {
            "Content-Type": "application/json",
          },
        }
      );
    }
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 1️⃣ Obtener los challenges de esa aventura
    const { data: challenges, error: challengesError } = await supabase
      .from("challenges")
      .select("id")
      .eq("adventure_id", adventure_id);

    if (challengesError || !challenges?.length) {
      return new Response(
        JSON.stringify({
          error: "No challenges found for this adventure",
          details: challengesError,
        }),
        { status: 404 }
      );
    }

    const challengeIds = challenges.map((c) => c.id);

    // 2️⃣ Obtener las respuestas de otros estudiantes (excluyendo al user_id)
    const { data: otherAnswers, error: answersError } = await supabase
      .from("user_after_challenge_answer")
      .select("*")
      .in("challenge_id", challengeIds)
      .neq("student_id", user_id)
      .eq("verified", true);

    if (answersError) {
      throw new Error(`Error fetching answers: ${answersError.message}`);
    }

    // 3️⃣ Agrupar respuestas por challenge
    const grouped = challenges.map((ch) => ({
      challenge_id: ch.id,
      challenge_name: ch.name,
      answers: otherAnswers.filter((a) => a.challenge_id === ch.id),
    }));

    // 4️⃣ Construir prompt resumen
    let prompt = `Resumen de respuestas de otros estudiantes para la aventura :\n\n`;

    grouped.forEach((g, i) => {
      prompt += `🧩 Reto ${i + 1}: ${g.challenge_name}\n`;
      if (g.answers.length === 0) {
        prompt += `   - No hay respuestas de otros estudiantes.\n`;
      } else {
        g.answers.forEach((a, idx) => {
          prompt += `   ${idx + 1}. ${a.answer || "(sin texto)"} \n`;
        });
      }
      prompt += "\n";
    });

    prompt +=
      "Con base en estas respuestas, redacta un texto de 250 palabras máximo que hable DIRECTAMENTE al estudiante (usando 'tú'). Haz un resumen incisivo y atractivo que destaque las ideas más importantes y sorprendentes de lo que otros estudiantes han compartido. Usa un lenguaje cercano, directo y motivador para jóvenes de 12-18 años. El texto debe captar la atención desde la primera frase y hacer que el estudiante quiera seguir leyendo. Conecta las ideas de forma natural y termina con una reflexión que prepare al estudiante para tomar una buena decisión en el próximo reto. Sé breve, impactante y auténtico.";

    console.log("🔍 DEBUG: Full prompt generated:");
    console.log("================== PROMPT START ==================");
    console.log(prompt);
    console.log("================== PROMPT END ==================");
    console.log("🤖 Calling AI with prompt length:", prompt.length);
    let aiRecommendations;
    try {
      aiRecommendations = await generateAIRecommendations(
        prompt,
        openaiApiKey,
        openrouterApiKey
      );
      console.log("✅ AI Response received:", aiRecommendations);

      // Mapear recomendaciones a las preguntas
      return new Response(
        JSON.stringify({
          prompt: prompt,
          success: true,
          adventure_id,
          aiRecommendations,
        }),
        {
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        }
      );
    } catch (error) {
      console.error("❌ Error generating AI recommendations:", error);
      // Fallback a recomendaciones por defecto
    }
  } catch (error) {
    console.error("Error in challenge-recommendations:", error);
    return new Response(
      JSON.stringify({
        error: "Internal server error",
        details: error.message,
      }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  }
});
async function generateAIRecommendations(
  prompt: string,
  openaiApiKey,
  openrouterApiKey
) {
  const freeModels = [
    "openai/gpt-oss-20b:free",
    "nvidia/nemotron-nano-9b-v2:free",
    "meta-llama/llama-3.3-70b-instruct:free",
    "qwen/qwen3-coder-480b-a35b:free"
  ];

  let content = "";
  let lastError = null;

  // Intentar con OpenRouter (múltiples modelos)
  if (openrouterApiKey) {
    for (const model of freeModels) {
      try {
        console.log(`🔄 Intentando con modelo: ${model}`);
        
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${openrouterApiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://timonela.app",
            "X-Title": "Timonela - Challenge Recommendations"
          },
          body: JSON.stringify({
            model,
            messages: [{ role: "user", content: prompt }],
            max_tokens: 300,
            temperature: 0.7,
          }),
        });

        const data = await response.json();
        console.log(`📊 ${model} - Status:`, response.status);

        if (response.ok && !data.error) {
          content = data.choices?.[0]?.message?.content?.trim() || "";
          if (content) {
            console.log(`✅ Éxito con modelo: ${model}`);
            return content;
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
      console.log("🔄 Intentando con OpenAI GPT-3.5-turbo");
      
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openaiApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-3.5-turbo",
          messages: [{ role: "user", content: prompt }],
          max_tokens: 300,
          temperature: 0.7,
        }),
      });

      const data = await response.json();
      
      if (response.ok && !data.error) {
        content = data.choices?.[0]?.message?.content?.trim() || "";
        console.log("✅ Éxito con OpenAI");
        return content;
      }
    } catch (error) {
      console.log("❌ Error con OpenAI:", error.message);
      lastError = error;
    }
  }

  // Si todos fallaron, lanzar error
  throw new Error(lastError ? lastError.message : "All AI models failed");
}

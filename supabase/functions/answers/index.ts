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
      "Con base en las respuestas seleccionadas anteriormente, redacta un resumen de opiniones en un solo texto coherente de aproximadamente 600 palabras. Escribe desde una perspectiva pedagógica, resaltando las ideas principales y las lecciones aprendidas presentes en esas opiniones. Utiliza un lenguaje cercano y apropiado para lectores de 12 a 18 años, asegurándote de que el texto sea fácil de entender y tenga un tono positivo y motivador. No uses lenguaje ofensivo ni palabras malsonantes. El objetivo del resumen es que quien lo lea pueda reflexionar sobre el tema tratado (por ejemplo, los riesgos de las drogas) y esté preparado para tomar la mejor decisión en el siguiente reto de la aventura";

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
  let model;
  let apiUrl;
  let apiKey;
  let headers;
  if (openrouterApiKey) {
    model = "deepseek/deepseek-chat:free";
    apiUrl = "https://openrouter.ai/api/v1/chat/completions";
    apiKey = openrouterApiKey;
    headers = {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    };
  } else if (openaiApiKey) {
    model = "gpt-3.5-turbo";
    apiUrl = "https://api.openai.com/v1/chat/completions";
    apiKey = openaiApiKey;
    headers = {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    };
  } else {
    throw new Error("No API key available");
  }
  const response = await fetch(apiUrl, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      max_tokens: 500,
      temperature: 0.7,
    }),
  });
  const data = await response.json();
  console.log("🔍 AI API Response Status:", response.status);
  console.log("🔍 AI API Response Data:", JSON.stringify(data, null, 2));

  if (!response.ok || data.error) {
    throw new Error(`API error: ${JSON.stringify(data.error)}`);
  }
  const content = data.choices?.[0]?.message?.content?.trim() || "{}";
  console.log("🔍 AI Raw Content:", content);

  return content;
}

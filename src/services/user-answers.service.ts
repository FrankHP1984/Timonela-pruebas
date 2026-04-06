import { supabase } from "@/lib/supabase/client";
import type { RepositoryResult } from "@/repositories/game-content.repository";

export interface UserAnswer {
  question_id?: string | null;
  selected_option_id?: string | string[]; // Ahora puede ser un ID único o array de IDs
  answer_text?: string;
  is_correct?: boolean;
  answer_data?: any;
  element_id?: string; // Identificador del elemento específico para evitar duplicados
}

export interface MechanicInteraction {
  challenge_id: string;
  mechanic_type: string;
  doubloons_earned: number;
  interaction_data?: any;
}

export interface AdventureFinalizationResult {
  result_attempt_id: string;
  new_doubloons_total: number;
  success: boolean;
  message: string;
}

/**
 * Servicio para gestionar respuestas de usuario y doblones
 * Maneja la acumulación local y persistencia al finalizar aventuras
 */
export class UserAnswersService {
  /**
   * Guarda una respuesta individual de usuario
   */ async saveUserAnswer(
    questionId: string,
    userId: string,
    attemptId: string,
    selectedOptionId?: string | string[], // Puede ser único o múltiple
    answerText?: string,
    isCorrect?: boolean,
    answerData?: any,
    elementId?: string // ✅ NUEVO PARÁMETRO
  ): Promise<{ data?: string; error?: string }> {
    try {
      // Convertir selectedOptionId a formato apropiado para la DB
      let dbSelectedOptionId = null;
      if (selectedOptionId) {
        if (Array.isArray(selectedOptionId)) {
          // Si es array, convertir a JSON
          dbSelectedOptionId = JSON.stringify(selectedOptionId);
        } else {
          // Si es string único, mantenerlo como está
          dbSelectedOptionId = selectedOptionId;
        }
      }

      const { data, error } = await supabase.rpc("save_user_answer", {
        p_question_id: questionId,
        p_user_id: userId,
        p_attempt_id: attemptId,
        p_selected_option_id: dbSelectedOptionId,
        p_answer_text: answerText,
        p_is_correct: isCorrect,
        p_answer_data: answerData,
        p_element_id: elementId, // ✅ NUEVO PARÁMETRO
      });

      if (error) {
        console.error("Error saving user answer:", error);
        return { error: error.message };
      }

      return { data };
    } catch (err) {
      console.error("Error in saveUserAnswer:", err);
      return { error: "Error al guardar respuesta" };
    }
  }

  /**
   * Registra una interacción de mecánica sin pregunta (ej: pause)
   */ async saveMechanicInteraction(
    studentId: string,
    attemptId: string,
    challengeId: string,
    mechanicType: string,
    doubloonsEarned: number = 0,
    interactionData?: any
  ): Promise<{ data?: string; error?: string }> {
    try {
      const { data, error } = await supabase.rpc("save_mechanic_interaction", {
        p_student_id: studentId,
        p_attempt_id: attemptId,
        p_challenge_id: challengeId,
        p_mechanic_type: mechanicType,
        p_doubloons_earned: doubloonsEarned,
        p_interaction_data: interactionData,
      });

      if (error) {
        console.error("Error saving mechanic interaction:", error);
        return { error: error.message };
      }

      return { data };
    } catch (err) {
      console.error("Error in saveMechanicInteraction:", err);
      return { error: "Error al registrar interacción" };
    }
  }

  /**
   * Guarda múltiples respuestas al finalizar aventura
   */
  async saveAdventureAnswers(
    studentId: string,
    attemptId: string,
    answers: UserAnswer[]
  ): Promise<{ data?: number; error?: string }> {
    try {
      const { data, error } = await supabase.rpc("save_adventure_answers", {
        p_student_id: studentId,
        p_attempt_id: attemptId,
        p_answers: answers,
      });

      if (error) {
        console.error("Error saving adventure answers:", error);
        return { error: error.message };
      }

      return { data };
    } catch (err) {
      console.error("Error in saveAdventureAnswers:", err);
      return { error: "Error al guardar respuestas de aventura" };
    }
  }

  /**
   * Anade la respuesta dada por el alumno para un reto en concreto
   * Límite: máximo 5 comentarios por usuario por reto
   * Si tiene <5: inserta nuevo
   * Si tiene 5+: reemplaza el más antiguo no verificado
   * Si todos están verificados: descarta silenciosamente
   */
  async saveChallengeAnswers(
    studentId: string,
    challengeId: string,
    answer: string
  ): Promise<RepositoryResult<boolean>> {
    try {
      // 1. Contar comentarios existentes del usuario para este reto
      const { count, error: countError } = await supabase
        .from("user_after_challenge_answer")
        .select("*", { count: "exact", head: true })
        .eq("student_id", studentId)
        .eq("challenge_id", challengeId);

      if (countError) {
        console.error("Error counting challenge answers:", countError);
        return { error: countError.message };
      }

      // 2. Si tiene menos de 5 comentarios, insertar normalmente
      if ((count ?? 0) < 5) {
        const { error } = await supabase
          .from("user_after_challenge_answer")
          .insert({
            student_id: studentId,
            challenge_id: challengeId,
            answer,
            verified: false,
          });

        if (error) {
          console.error("Error inserting challenge answer:", error);
          return { error: error.message };
        }

        return { data: true };
      }

      // 3. Si tiene 5 o más, buscar el más antiguo NO verificado
      const { data: oldestUnverified, error: findError } = await supabase
        .from("user_after_challenge_answer")
        .select("id")
        .eq("student_id", studentId)
        .eq("challenge_id", challengeId)
        .eq("verified", false)
        .order("created_at", { ascending: true })
        .limit(1)
        .single();

      if (findError && findError.code !== "PGRST116") {
        console.error("Error finding oldest unverified answer:", findError);
        return { error: findError.message };
      }

      // 4. Si encontró uno no verificado, reemplazarlo
      if (oldestUnverified) {
        const { error } = await supabase
          .from("user_after_challenge_answer")
          .update({ 
            answer, 
            created_at: new Date().toISOString() 
          })
          .eq("id", oldestUnverified.id);

        if (error) {
          console.error("Error updating oldest answer:", error);
          return { error: error.message };
        }

        return { data: true };
      }

      // 5. Si todos están verificados (5), descartar silenciosamente
      // El usuario ya tiene 5 comentarios verificados - no necesita más
      console.log(`User ${studentId} has 5 verified comments for challenge ${challengeId} - discarding new comment`);
      return { data: true };

    } catch (err) {
      console.error("Error in saveAdventureAnswers:", err);
      return { error: "Error al guardar respuestas de aventura" };
    }
  }

  /**
   * Finaliza un intento de aventura completo
   */
  async finalizeAdventureAttempt(
    studentId: string,
    adventureId: string,
    totalScore: number,
    totalDoubloons: number,
    success: boolean = true
  ): Promise<{ data?: AdventureFinalizationResult; error?: string }> {
    try {
      const { data, error } = await supabase.rpc("finalize_adventure_attempt", {
        p_student_id: studentId,
        p_adventure_id: adventureId,
        p_total_score: totalScore,
        p_total_doubloons: totalDoubloons,
        p_success: success,
      });

      if (error) {
        console.error("Error finalizing adventure attempt:", error);
        return { error: error.message };
      }

      // La función retorna una tabla, tomamos el primer resultado
      const result = Array.isArray(data) ? data[0] : data;
      return { data: result };
    } catch (err) {
      console.error("Error in finalizeAdventureAttempt:", err);
      return { error: "Error al finalizar aventura" };
    }
  }

  /**
   * Obtiene los doblones actuales de un estudiante
   */
  async getStudentDoubloons(
    studentId: string
  ): Promise<{ data?: number; error?: string }> {
    try {
      const { data, error } = await supabase.rpc("get_student_doubloons", {
        p_student_id: studentId,
      });

      if (error) {
        console.error("Error getting student doubloons:", error);
        return { error: error.message };
      }

      return { data };
    } catch (err) {
      console.error("Error in getStudentDoubloons:", err);
      return { error: "Error al obtener doblones" };
    }
  }

  /**
   * Actualiza los doblones de un estudiante
   */
  async updateStudentDoubloons(
    studentId: string,
    amount: number
  ): Promise<{ data?: number; error?: string }> {
    try {
      const { data, error } = await supabase.rpc("update_student_doubloons", {
        p_student_id: studentId,
        p_amount: amount,
      });

      if (error) {
        console.error("Error updating student doubloons:", error);
        return { error: error.message };
      }

      return { data };
    } catch (err) {
      console.error("Error in updateStudentDoubloons:", err);
      return { error: "Error al actualizar doblones" };
    }
  }
}

export const userAnswersService = new UserAnswersService();

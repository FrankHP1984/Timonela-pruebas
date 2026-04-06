import { supabase } from "@/lib/supabase/client";
import { BaseRepository } from "./base.repository";
import {
  World,
  Adventure,
  Challenge,
  MechanicType,
  Character,
  AdventureConfig,
  Scene,
  Dialogue,
  ChallengeQuestion,
  AnswerOption,
  MultimediaResource,
  CharacterExpression, // Nuevo
  CreateWorldData,
  UpdateWorldData,
  CreateAdventureData,
  UpdateAdventureData,
  CreateChallengeData,
  UpdateChallengeData,
  CreateMechanicTypeData,
  CreateCharacterData,
  UpdateCharacterData,
  CreateAdventureConfigData,
  UpdateAdventureConfigData,
  CreateSceneData,
  UpdateSceneData,
  CreateDialogueData,
  UpdateDialogueData,
  CreateChallengeQuestionData /* UpdateChallengeQuestionData, */,
  CreateAnswerOptionData,
  CreateMultimediaResourceData /* UpdateMultimediaResourceData, */,
  CreateCharacterExpressionData,
  UpdateCharacterExpressionData, // Nuevos
  WorldFilters,
  AdventureFilters,
  ChallengeFilters,
  type ChallengeStored,
  type ChallengeAnswer,
} from "@/types/game-content";
import type { ServiceResult } from "@/services/center-management.service";

export interface RepositoryResult<T> {
  data?: T;
  error?: string;
}

/**
 * Repositorio para la gestión de contenido del juego
 * Maneja mundos, aventuras, retos y contenido relacionado
 */
export class GameContentRepository extends BaseRepository {
  // =================== MUNDOS ===================

  async getAllWorlds(
    filters?: WorldFilters
  ): Promise<RepositoryResult<World[]>> {
    try {
      let query = supabase.from("worlds").select("*");

      // Aplicar filtros
      if (filters?.search) {
        query = query.ilike("name", `%${filters.search}%`);
      }

      if (filters?.active !== undefined) {
        query = query.eq("active", filters.active);
      }

      // Ordenamiento
      const orderBy = filters?.orderBy || "order_num";
      const orderDirection = filters?.orderDirection || "asc";
      query = query.order(orderBy, { ascending: orderDirection === "asc" });

      const { data, error } = await query;

      if (error) {
        return this.handleError(error, "getAllWorlds");
      }

      return { data: data || [] };
    } catch (err) {
      return this.handleError(err, "getAllWorlds");
    }
  }

  async getWorldById(id: string): Promise<RepositoryResult<World>> {
    try {
      const { data, error } = await supabase
        .from("worlds")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        return this.handleError(error, "getWorldById");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "getWorldById");
    }
  }

  async createWorld(
    worldData: CreateWorldData
  ): Promise<RepositoryResult<World>> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from("worlds")
        .insert({
          ...worldData,
          created_by: user?.id,
        })
        .select()
        .single();

      if (error) {
        return this.handleError(error, "createWorld");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "createWorld");
    }
  }

  async updateWorld(
    id: string,
    worldData: UpdateWorldData
  ): Promise<RepositoryResult<World>> {
    try {
      const { data, error } = await supabase
        .from("worlds")
        .update(worldData)
        .eq("id", id)
        .select()
        .single();

      if (error) {
        return this.handleError(error, "updateWorld");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "updateWorld");
    }
  }

  async deleteWorld(id: string): Promise<RepositoryResult<boolean>> {
    try {
      const { error } = await supabase.from("worlds").delete().eq("id", id);

      if (error) {
        return this.handleError(error, "deleteWorld");
      }

      return { data: true };
    } catch (err) {
      return this.handleError(err, "deleteWorld");
    }
  }

  async deleteCurrentChallengeAdventureStudent(
    adventureId: string,
    userId: string
  ): Promise<RepositoryResult<boolean>> {
    try {
      const { error } = await supabase
        .from("challenge_status")
        .delete()
        .eq("adventure_id", adventureId)
        .eq("student_id", userId);

      if (error) {
        return this.handleError(
          error,
          "deleteCurrentChallengeAdventureStudent"
        );
      }

      return { data: true };
    } catch (err) {
      return this.handleError(err, "deleteCurrentChallengeAdventureStudent");
    }
  }

  // =================== AVENTURAS ===================
  async getAllAdventures(
    filters?: AdventureFilters
  ): Promise<RepositoryResult<Adventure[]>> {
    try {
      let query = supabase.from("adventures").select(`
          *,
          world:worlds(*),
          config:adventure_config(*)
        `);

      // Aplicar filtros
      if (filters?.search) {
        query = query.ilike("name", `%${filters.search}%`);
      }

      if (filters?.world_id) {
        query = query.eq("world_id", filters.world_id);
      }

      if (filters?.active !== undefined) {
        query = query.eq("active", filters.active);
      }

      // Ordenamiento
      const orderBy = filters?.orderBy || "order_num";
      const orderDirection = filters?.orderDirection || "asc";
      query = query.order(orderBy, { ascending: orderDirection === "asc" });

      const { data, error } = await query;

      if (error) {
        return this.handleError(error, "getAllAdventures");
      }

      return { data: data || [] };
    } catch (err) {
      return this.handleError(err, "getAllAdventures");
    }
  }
  async getAdventureById(id: string): Promise<RepositoryResult<Adventure>> {
    try {
      const { data, error } = await supabase
        .from("adventures")
        .select(
          `
          *,
          world:worlds(*),
          config:adventure_config(*)
        `
        )
        .eq("id", id)
        .single();

      if (error) {
        return this.handleError(error, "getAdventureById");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "getAdventureById");
    }
  }

  async createAdventure(
    adventureData: CreateAdventureData
  ): Promise<RepositoryResult<Adventure>> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from("adventures")
        .insert({
          ...adventureData,
          created_by: user?.id,
        })
        .select(
          `
          *,
          world:worlds(*)
        `
        )
        .single();

      if (error) {
        return this.handleError(error, "createAdventure");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "createAdventure");
    }
  }

  async updateAdventure(
    id: string,
    adventureData: UpdateAdventureData
  ): Promise<RepositoryResult<Adventure>> {
    try {
      const { data, error } = await supabase
        .from("adventures")
        .update(adventureData)
        .eq("id", id)
        .select(
          `
          *,
          world:worlds(*)
        `
        )
        .single();

      if (error) {
        return this.handleError(error, "updateAdventure");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "updateAdventure");
    }
  }

  async deleteAdventure(id: string): Promise<RepositoryResult<boolean>> {
    try {
      const { error } = await supabase.from("adventures").delete().eq("id", id);

      if (error) {
        return this.handleError(error, "deleteAdventure");
      }

      return { data: true };
    } catch (err) {
      return this.handleError(err, "deleteAdventure");
    }
  }
  // =================== RETOS ===================

  async getAllChallenges(
    filters?: ChallengeFilters
  ): Promise<RepositoryResult<Challenge[]>> {
    try {
      let query = supabase.from("challenges").select(`
          *,
          adventure:adventures(*),
          mechanic_type:mechanic_types(*)
        `);

      // Aplicar filtros
      if (filters?.search) {
        query = query.ilike("name", `%${filters.search}%`);
      }

      if (filters?.adventure_id) {
        query = query.eq("adventure_id", filters.adventure_id);
      }

      if (filters?.mechanic_type_id) {
        query = query.eq("mechanic_type_id", filters.mechanic_type_id);
      }

      if (filters?.active !== undefined) {
        query = query.eq("active", filters.active);
      }

      // Ordenamiento
      const orderBy = filters?.orderBy || "order_num";
      const orderDirection = filters?.orderDirection || "asc";
      query = query.order(orderBy, { ascending: orderDirection === "asc" });

      const { data, error } = await query;

      if (error) {
        console.error("Error in getAllChallenges:", error);
        return this.handleError(error, "getAllChallenges");
      }

      return { data: data || [] };
    } catch (err) {
      return this.handleError(err, "getAllChallenges");
    }
  }

  async getChallengeById(id: string): Promise<RepositoryResult<Challenge>> {
    try {
      const { data, error } = await supabase
        .from("challenges")
        .select(
          `
          *,
          adventure:adventures(*),
          mechanic_type:mechanic_types(*)
        `
        )
        .eq("id", id)
        .single();

      if (error) {
        return this.handleError(error, "getChallengeById");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "getChallengeById");
    }
  }

  async createChallenge(
    challengeData: CreateChallengeData
  ): Promise<RepositoryResult<Challenge>> {
    try {
      const user = await this.getCurrentUser();

      const { data, error } = await supabase
        .from("challenges")
        .insert({
          ...challengeData,
          created_by: user?.id,
        })
        .select(
          `
          *,
          adventure:adventures(*),
          mechanic_type:mechanic_types(*)
        `
        )
        .single();

      if (error) {
        return this.handleError(error, "createChallenge");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "createChallenge");
    }
  }

  async updateChallenge(
    id: string,
    challengeData: UpdateChallengeData
  ): Promise<RepositoryResult<Challenge>> {
    try {
      const { data, error } = await supabase
        .from("challenges")
        .update(challengeData)
        .eq("id", id)
        .select(
          `
          *,
          adventure:adventures(*),
          mechanic_type:mechanic_types(*)
        `
        )
        .single();

      if (error) {
        return this.handleError(error, "updateChallenge");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "updateChallenge");
    }
  }

  async deleteChallenge(id: string): Promise<RepositoryResult<boolean>> {
    try {
      const { error } = await supabase.from("challenges").delete().eq("id", id);

      if (error) {
        return this.handleError(error, "deleteChallenge");
      }

      return { data: true };
    } catch (err) {
      return this.handleError(err, "deleteChallenge");
    }
  }

  /**
   * Obtiene todos los retos de una aventura específica con sus relaciones
   * Optimizado para el flujo de juego
   */

  async getChallengesByAdventureId(
    adventureId: string
  ): Promise<RepositoryResult<Challenge[]>> {
    try {
      const { data, error } = await supabase
        .from("challenges")
        .select(
          `
          *,
          adventure:adventures(
            id,
            name,
            description,
            world_id
          ),
          mechanic_type:mechanic_types(
            id,
            name,
            description,
            supports_questions,
            supports_multimedia,
            created_by,
            created_at
          )
        `
        )
        .eq("adventure_id", adventureId)
        .eq("active", true)
        .order("order_num", { ascending: true });

      if (error) {
        console.error("Error in getChallengesByAdventureId:", error);
        return this.handleError(error, "getChallengesByAdventureId");
      }

      return { data: data || [] };

      console.log("Challenges for adventure:", data);
      return { data: data || [] };
    } catch (err) {
      return this.handleError(err, "getChallengesByAdventureId");
    }
  }

  async getCurrentChallengesByAdventureStudent(
    studentId: string,
    adventureId: string
  ): Promise<RepositoryResult<ChallengeStored>> {
    try {
      const { data, error } = await supabase
        .from("challenge_status")
        .select(`*`)
        .eq("adventure_id", adventureId)
        .eq("student_id", studentId);

      if (error) {
        console.error(
          "Error in getCurrentChallengesByAdventureStudent:",
          error
        );
        return this.handleError(
          error,
          "getCurrentChallengesByAdventureStudent"
        );
      }

      return { data: data[0] || null };
    } catch (err) {
      return this.handleError(err, "getCurrentChallengesByAdventureStudent");
    }
  }

  // =================== TIPOS DE MECÁNICAS ===================

  async getAllMechanicTypes(): Promise<RepositoryResult<MechanicType[]>> {
    try {
      const { data, error } = await supabase
        .from("mechanic_types")
        .select("*")
        .order("name");

      if (error) {
        return this.handleError(error, "getAllMechanicTypes");
      }

      return { data: data || [] };
    } catch (err) {
      return this.handleError(err, "getAllMechanicTypes");
    }
  }

  async getAllowedQuestionTypesForMechanic(
    mechanicName: string
  ): Promise<RepositoryResult<string[]>> {
    try {
      const { data, error } = await supabase.rpc(
        "get_allowed_question_types_for_mechanic",
        { mechanic_name: mechanicName }
      );

      if (error) {
        return this.handleError(error, "getAllowedQuestionTypesForMechanic");
      }

      return { data: data || [] };
    } catch (err) {
      return this.handleError(err, "getAllowedQuestionTypesForMechanic");
    }
  }

  async createMechanicType(
    mechanicTypeData: CreateMechanicTypeData
  ): Promise<RepositoryResult<MechanicType>> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from("mechanic_types")
        .insert({
          ...mechanicTypeData,
          created_by: user?.id,
        })
        .select()
        .single();

      if (error) {
        return this.handleError(error, "createMechanicType");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "createMechanicType");
    }
  }

  // =================== PERSONAJES ===================
  async getAllCharacters(): Promise<RepositoryResult<Character[]>> {
    try {
      // Usar la vista que incluye URLs computadas
      const { data, error } = await supabase
        .from("characters_with_urls")
        .select("*")
        .order("name");

      if (error) {
        return this.handleError(error, "getAllCharacters");
      }

      return { data: data || [] };
    } catch (err) {
      return this.handleError(err, "getAllCharacters");
    }
  }

  async createCharacter(
    characterData: CreateCharacterData
  ): Promise<RepositoryResult<Character>> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from("characters")
        .insert({
          ...characterData,
          created_by: user?.id,
        })
        .select()
        .single();

      if (error) {
        return this.handleError(error, "createCharacter");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "createCharacter");
    }
  }

  async updateCharacter(
    id: string,
    characterData: UpdateCharacterData
  ): Promise<RepositoryResult<Character>> {
    try {
      const { data, error } = await supabase
        .from("characters")
        .update(characterData)
        .eq("id", id)
        .select()
        .single();

      if (error) {
        return this.handleError(error, "updateCharacter");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "updateCharacter");
    }
  }

  async deleteCharacter(id: string): Promise<RepositoryResult<boolean>> {
    try {
      const { error } = await supabase.from("characters").delete().eq("id", id);

      if (error) {
        return this.handleError(error, "deleteCharacter");
      }

      return { data: true };
    } catch (err) {
      return this.handleError(err, "deleteCharacter");
    }
  }

  // =================== CONFIGURACIÓN DE AVENTURAS ===================
  async getAnswersChallenge(
    challengeId: string
  ): Promise<
    RepositoryResult<{ answer: string; challengeName: string } | null>
  > {
    try {
      const { data, error } = await supabase
        .from("user_after_challenge_answer")
        .select(
          `
          *,
          challenge:challenge_id (
            name
          )
        `
        )
        .eq("challenge_id", challengeId)
        .eq("verified", true)
        .limit(10);

      if (error) {
        // Si no existe configuración, no es un error, devolvemos null
        if (error.code === "PGRST116") {
          return { data: null };
        }
        return this.handleError(error, "getAdventureConfig");
      }

      return {
        data: data.map((value) => ({
          answer: value.answer,
          challengeName: value.challenge.name,
        })),
        error,
      };
    } catch (err) {
      return this.handleError(err, "getAdventureConfig");
    }
  }
  async getAdventureConfig(
    adventureId: string
  ): Promise<RepositoryResult<AdventureConfig | null>> {
    try {
      const { data, error } = await supabase
        .from("adventure_config")
        .select(
          `
          *,
          adventure:adventures(*)
        `
        )
        .eq("adventure_id", adventureId)
        .single();

      if (error) {
        // Si no existe configuración, no es un error, devolvemos null
        if (error.code === "PGRST116") {
          return { data: null };
        }
        return this.handleError(error, "getAdventureConfig");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "getAdventureConfig");
    }
  }

  async getAllAdventureConfigs(): Promise<RepositoryResult<AdventureConfig[]>> {
    try {
      const { data, error } = await supabase
        .from("adventure_config")
        .select(
          `
          *,
          adventure:adventures(
            id,
            name,
            description,
            world_id,
            order_num,
            active,
            world:worlds(*)
          )
        `
        )
        .order("created_at", { ascending: false });

      if (error) {
        return this.handleError(error, "getAllAdventureConfigs");
      }

      return { data: data || [] };
    } catch (err) {
      return this.handleError(err, "getAllAdventureConfigs");
    }
  }

  async createAdventureConfig(
    configData: CreateAdventureConfigData
  ): Promise<RepositoryResult<AdventureConfig>> {
    try {
      const { data, error } = await supabase
        .from("adventure_config")
        .insert(configData)
        .select(
          `
          *,
          adventure:adventures(*)
        `
        )
        .single();

      if (error) {
        return this.handleError(error, "createAdventureConfig");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "createAdventureConfig");
    }
  }
  async updateAdventureConfig(
    configId: string,
    configData: UpdateAdventureConfigData
  ): Promise<RepositoryResult<AdventureConfig>> {
    try {
      const { data, error } = await supabase
        .from("adventure_config")
        .update(configData)
        .eq("id", configId)
        .select(
          `
          *,
          adventure:adventures(*)
        `
        )
        .single();

      if (error) {
        return this.handleError(error, "updateAdventureConfig");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "updateAdventureConfig");
    }
  }

  async deleteAdventureConfig(
    adventureId: string
  ): Promise<RepositoryResult<boolean>> {
    try {
      const { error } = await supabase
        .from("adventure_config")
        .delete()
        .eq("adventure_id", adventureId);

      if (error) {
        return this.handleError(error, "deleteAdventureConfig");
      }

      return { data: true };
    } catch (err) {
      return this.handleError(err, "deleteAdventureConfig");
    }
  }
  async setAdventureMaxAttempts(
    adventureId: string,
    maxAttempts: number | null
  ): Promise<RepositoryResult<boolean>> {
    try {
      const { error } = await supabase.rpc("set_adventure_max_attempts", {
        p_adventure_id: adventureId,
        p_max_attempts: maxAttempts,
      });

      if (error) {
        return this.handleError(error, "setAdventureMaxAttempts");
      }

      return { data: true };
    } catch (err) {
      return this.handleError(err, "setAdventureMaxAttempts");
    }
  }

  async setCurrentChallengeAdventureStudent(
    adventureId: string,
    studentId: string,
    challengeId: string
  ): Promise<RepositoryResult<boolean>> {
    try {
      const { error } = await supabase
        .from("challenge_status")
        .upsert(
          {
            student_id: studentId,
            adventure_id: adventureId,
            challenge_id: challengeId,
          },
          { onConflict: "student_id,adventure_id" }
        )
        .select();

      if (error) {
        return this.handleError(error, "setCurrentChallengeAdventureStudent");
      }

      return { data: true };
    } catch (err) {
      return this.handleError(err, "getChallengeQuestions");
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
      console.error("Error in saveChallengeAnswers:", err);
      return { error: "Error al guardar respuesta de reto" };
    }
  }

  // =================== PREGUNTAS DE RETOS ===================

  async getChallengeAnswers(
    challengeId: string
  ): Promise<RepositoryResult<ChallengeAnswer[]>> {
    try {
      const { data, error } = await supabase
        .from("user_after_challenge_answer")
        .select(
          `
          *,
          challenge:challenges(
            id,
            name,
            mechanic_type_id,
            reward_amount
          ),
          student:students(
            id,
            username
          )
        `
        )
        .eq("challenge_id", challengeId);

      if (error) {
        console.error("Error in getChallengeAnswers:", error);
        return this.handleError(error, "getChallengeAnswers");
      }

      return { data: data || [] };
    } catch (err) {
      return this.handleError(err, "getChallengeAnswers");
    }
  }
  async getChallengeQuestions(
    challengeId: string
  ): Promise<RepositoryResult<ChallengeQuestion[]>> {
    try {
      const { data, error } = await supabase
        .from("challenge_questions")
        .select(
          `
          *,
          challenge:challenges(
            id,
            name,
            mechanic_type_id,
            reward_amount
          ),
          answer_options(
            id,
            option_text,
            is_correct,
            order_num
          )
        `
        )
        .eq("challenge_id", challengeId)
        .order("order_num", { ascending: true });

      if (error) {
        console.error("Error in getChallengeQuestions:", error);
        return this.handleError(error, "getChallengeQuestions");
      }

      return { data: data || [] };
    } catch (err) {
      return this.handleError(err, "getChallengeQuestions");
    }
  }

  async getChallengeQuestionById(
    id: string
  ): Promise<RepositoryResult<ChallengeQuestion>> {
    try {
      const { data, error } = await supabase
        .from("challenge_questions")
        .select(
          `
          *,
          challenge:challenges(*)
        `
        )
        .eq("id", id)
        .single();

      if (error) {
        return this.handleError(error, "getChallengeQuestionById");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "getChallengeQuestionById");
    }
  }

  async createChallengeQuestion(
    questionData: CreateChallengeQuestionData
  ): Promise<RepositoryResult<ChallengeQuestion>> {
    try {
      const user = await this.getCurrentUser();

      const { data, error } = await supabase
        .from("challenge_questions")
        .insert({
          ...questionData,
          created_by: user?.id,
        })
        .select(
          `
          *,
          challenge:challenges(*)
        `
        )
        .single();

      if (error) {
        return this.handleError(error, "createChallengeQuestion");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "createChallengeQuestion");
    }
  }

  async updateChallengeQuestion(
    id: string,
    questionData: Partial<CreateChallengeQuestionData>
  ): Promise<RepositoryResult<ChallengeQuestion>> {
    try {
      const { data, error } = await supabase
        .from("challenge_questions")
        .update(questionData)
        .eq("id", id)
        .select(
          `
          *,
          challenge:challenges(*)
        `
        )
        .single();

      if (error) {
        return this.handleError(error, "updateChallengeQuestion");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "updateChallengeQuestion");
    }
  }

  async deleteChallengeQuestion(id: string): Promise<RepositoryResult<void>> {
    try {
      const { error } = await supabase
        .from("challenge_questions")
        .delete()
        .eq("id", id);

      if (error) {
        return this.handleError(error, "deleteChallengeQuestion");
      }

      return {};
    } catch (err) {
      return this.handleError(err, "deleteChallengeQuestion");
    }
  }

  // =================== OPCIONES DE RESPUESTA ===================

  async getAnswerOptions(
    questionId: string
  ): Promise<RepositoryResult<AnswerOption[]>> {
    try {
      const { data, error } = await supabase
        .from("answer_options")
        .select(
          `
          *,
          question:challenge_questions(*)
        `
        )
        .eq("question_id", questionId)
        .order("order_num", { ascending: true });

      if (error) {
        return this.handleError(error, "getAnswerOptions");
      }

      return { data: data || [] };
    } catch (err) {
      return this.handleError(err, "getAnswerOptions");
    }
  }

  async createAnswerOption(
    optionData: CreateAnswerOptionData
  ): Promise<RepositoryResult<AnswerOption>> {
    try {
      const user = await this.getCurrentUser();

      const { data, error } = await supabase
        .from("answer_options")
        .insert({
          ...optionData,
          created_by: user?.id,
        })
        .select(
          `
          *,
          question:challenge_questions(*)
        `
        )
        .single();

      if (error) {
        return this.handleError(error, "createAnswerOption");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "createAnswerOption");
    }
  }

  async updateAnswerOption(
    id: string,
    optionData: Partial<CreateAnswerOptionData>
  ): Promise<RepositoryResult<AnswerOption>> {
    try {
      const { data, error } = await supabase
        .from("answer_options")
        .update(optionData)
        .eq("id", id)
        .select(
          `
          *,
          question:challenge_questions(*)
        `
        )
        .single();

      if (error) {
        return this.handleError(error, "updateAnswerOption");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "updateAnswerOption");
    }
  }

  async deleteAnswerOption(id: string): Promise<RepositoryResult<void>> {
    try {
      const { error } = await supabase
        .from("answer_options")
        .delete()
        .eq("id", id);

      if (error) {
        return this.handleError(error, "deleteAnswerOption");
      }

      return {};
    } catch (err) {
      return this.handleError(err, "deleteAnswerOption");
    }
  }

  // =================== RECURSOS MULTIMEDIA ===================

  async getMultimediaResources(
    challengeId: string
  ): Promise<RepositoryResult<MultimediaResource[]>> {
    try {
      const { data, error } = await supabase
        .from("multimedia_resources")
        .select(
          `
          *,
          challenge:challenges(*)
        `
        )
        .eq("challenge_id", challengeId);

      if (error) {
        return this.handleError(error, "getMultimediaResources");
      }

      return { data: data || [] };
    } catch (err) {
      return this.handleError(err, "getMultimediaResources");
    }
  }

  async createMultimediaResource(
    resourceData: CreateMultimediaResourceData
  ): Promise<RepositoryResult<MultimediaResource>> {
    try {
      const { data, error } = await supabase
        .from("multimedia_resources")
        .insert(resourceData)
        .select(
          `
          *,
          challenge:challenges(*)
        `
        )
        .single();

      if (error) {
        return this.handleError(error, "createMultimediaResource");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "createMultimediaResource");
    }
  }

  async updateMultimediaResource(
    id: string,
    resourceData: Partial<CreateMultimediaResourceData>
  ): Promise<RepositoryResult<MultimediaResource>> {
    try {
      const { data, error } = await supabase
        .from("multimedia_resources")
        .update(resourceData)
        .eq("id", id)
        .select(
          `
          *,
          challenge:challenges(*)
        `
        )
        .single();

      if (error) {
        return this.handleError(error, "updateMultimediaResource");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "updateMultimediaResource");
    }
  }

  async deleteMultimediaResource(id: string): Promise<RepositoryResult<void>> {
    try {
      const { error } = await supabase
        .from("multimedia_resources")
        .delete()
        .eq("id", id);

      if (error) {
        return this.handleError(error, "deleteMultimediaResource");
      }

      return {};
    } catch (err) {
      return this.handleError(err, "deleteMultimediaResource");
    }
  }

  // =================== ESCENAS Y DIÁLOGOS ===================

  async getAllScenes(): Promise<RepositoryResult<Scene[]>> {
    try {
      const { data, error } = await supabase
        .from("scenes")
        .select(
          `
          *,
          challenge:challenges(*)
        `
        )
        .order("challenge_id", { ascending: true })
        .order("scene_type", { ascending: true })
        .order("order_num", { ascending: true });

      if (error) {
        return this.handleError(error, "getAllScenes");
      }

      return { data: data || [] };
    } catch (err) {
      return this.handleError(err, "getAllScenes");
    }
  }

  async getScenes(challengeId: string): Promise<RepositoryResult<Scene[]>> {
    try {
      const { data, error } = await supabase
        .from("scenes")
        .select(
          `
          *,
          challenge:challenges(*)
        `
        )
        .eq("challenge_id", challengeId)
        .order("order_num", { ascending: true });

      if (error) {
        return this.handleError(error, "getScenes");
      }

      return { data: data || [] };
    } catch (err) {
      return this.handleError(err, "getScenes");
    }
  }

  async createScene(
    sceneData: CreateSceneData
  ): Promise<RepositoryResult<Scene>> {
    try {
      const user = await this.getCurrentUser();

      const { data, error } = await supabase
        .from("scenes")
        .insert({
          ...sceneData,
          created_by: user?.id,
        })
        .select(
          `
          *,
          challenge:challenges(*)
        `
        )
        .single();

      if (error) {
        return this.handleError(error, "createScene");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "createScene");
    }
  }
  async updateScene(
    id: string,
    sceneData: UpdateSceneData
  ): Promise<RepositoryResult<Scene>> {
    try {
      const { data, error } = await supabase
        .from("scenes")
        .update(sceneData)
        .eq("id", id)
        .select(
          `
          *,
          challenge:challenges(*)
        `
        )
        .single();

      if (error) {
        return this.handleError(error, "updateScene");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "updateScene");
    }
  }

  async getDialogues(sceneId: string): Promise<RepositoryResult<Dialogue[]>> {
    try {
      const { data, error } = await supabase
        .from("dialogues")
        .select(
          `
          *,
          scene:scenes(*),
          character:characters_with_urls(
            *,
            expressions:character_expressions_with_urls(*)
          )
        `
        )
        .eq("scene_id", sceneId)
        .order("order_num", { ascending: true });

      if (error) {
        return this.handleError(error, "getDialogues");
      }

      return { data: data || [] };
    } catch (err) {
      return this.handleError(err, "getDialogues");
    }
  }
  async getDialoguesByChallenge(
    challengeId: string
  ): Promise<RepositoryResult<Dialogue[]>> {
    try {
      // Primero obtenemos las escenas del challenge
      const { data: scenes, error: scenesError } = await supabase
        .from("scenes")
        .select("id")
        .eq("challenge_id", challengeId)
        .order("order_num", { ascending: true });

      if (scenesError) {
        return this.handleError(scenesError, "getDialoguesByChallenge");
      }

      if (!scenes || scenes.length === 0) {
        return { data: [] };
      }

      // Luego obtenemos los diálogos de esas escenas
      const sceneIds = scenes.map((scene) => scene.id);

      const { data, error } = await supabase
        .from("dialogues")
        .select(
          `
          *,
          scene:scenes(
            *,
            challenge:challenges(*)
          ),
          character:characters_with_urls(
            *,
            expressions:character_expressions_with_urls(*)
          )
        `
        )
        .in("scene_id", sceneIds)
        .order("order_num", { ascending: true });

      if (error) {
        return this.handleError(error, "getDialoguesByChallenge");
      }

      // Ordenar manualmente por scene.order_num y luego por order_num
      const sortedData = (data || []).sort((a, b) => {
        const sceneA = scenes.find((s) => s.id === a.scene_id);
        const sceneB = scenes.find((s) => s.id === b.scene_id);

        if (sceneA && sceneB) {
          const sceneOrderA = scenes.indexOf(sceneA);
          const sceneOrderB = scenes.indexOf(sceneB);

          if (sceneOrderA !== sceneOrderB) {
            return sceneOrderA - sceneOrderB;
          }
        }

        return a.order_num - b.order_num;
      });

      return { data: sortedData };
    } catch (err) {
      return this.handleError(err, "getDialoguesByChallenge");
    }
  }

  async createDialogue(
    dialogueData: CreateDialogueData
  ): Promise<RepositoryResult<Dialogue>> {
    try {
      const user = await this.getCurrentUser();

      const { data, error } = await supabase
        .from("dialogues")
        .insert({
          ...dialogueData,
          created_by: user?.id,
        })
        .select(
          `
          *,
          scene:scenes(*),
          character:characters_with_urls(
            *,
            expressions:character_expressions_with_urls(*)
          )
        `
        )
        .single();

      if (error) {
        return this.handleError(error, "createDialogue");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "createDialogue");
    }
  }

  async updateDialogue(
    id: string,
    dialogueData: UpdateDialogueData
  ): Promise<RepositoryResult<Dialogue>> {
    try {
      const { data, error } = await supabase
        .from("dialogues")
        .update(dialogueData)
        .eq("id", id)
        .select(
          `
          *,
          scene:scenes(*),
          character:characters_with_urls(
            *,
            expressions:character_expressions_with_urls(*)
          )
        `
        )
        .single();

      if (error) {
        return this.handleError(error, "updateDialogue");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "updateDialogue");
    }
  }

  // =================== DELETE METHODS ===================
  async deleteScene(sceneId: string): Promise<RepositoryResult<boolean>> {
    try {
      const { supabase } = await import("../lib/supabase/client");
      const { error } = await supabase
        .from("scenes")
        .delete()
        .eq("id", sceneId);

      if (error) {
        return this.handleError(error, "deleteScene");
      }

      return { data: true };
    } catch (err) {
      return this.handleError(err, "deleteScene");
    }
  }

  async deleteDialogue(dialogueId: string): Promise<RepositoryResult<boolean>> {
    try {
      const { supabase } = await import("../lib/supabase/client");
      const { error } = await supabase
        .from("dialogues")
        .delete()
        .eq("id", dialogueId);

      if (error) {
        return this.handleError(error, "deleteDialogue");
      }

      return { data: true };
    } catch (err) {
      return this.handleError(err, "deleteDialogue");
    }
  }

  async getInfoAdventure(
    adventureId: string
  ): Promise<RepositoryResult<unknown>> {
    try {
      const { data, error } = await supabase
        .from("challenges")
        .select("name")
        .eq("adventure_id", adventureId)
        .order("order_num", { ascending: true });

      if (error) {
        return this.handleError(error, "getCharacterExpressions");
      }

      return { data: data || [] };
    } catch (err) {
      return this.handleError(err, "getCharacterExpressions");
    }
  }

  // =================== EXPRESIONES DE PERSONAJES ===================
  async getCharacterExpressions(
    characterId: string
  ): Promise<RepositoryResult<CharacterExpression[]>> {
    try {
      const { data, error } = await supabase
        .from("character_expressions_with_urls")
        .select("*")
        .eq("character_id", characterId)
        .order("emotion");

      if (error) {
        return this.handleError(error, "getCharacterExpressions");
      }

      return { data: data || [] };
    } catch (err) {
      return this.handleError(err, "getCharacterExpressions");
    }
  }

  async createCharacterExpression(
    expressionData: CreateCharacterExpressionData
  ): Promise<RepositoryResult<CharacterExpression>> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from("character_expressions")
        .insert({
          ...expressionData,
          created_by: user?.id,
        })
        .select()
        .single();

      if (error) {
        return this.handleError(error, "createCharacterExpression");
      }

      // Agregar URL pública
      const expressionWithUrl = {
        ...data,
        avatar_url: this.getStoragePublicUrl(data.avatar_file_path),
      };

      return { data: expressionWithUrl };
    } catch (err) {
      return this.handleError(err, "createCharacterExpression");
    }
  }

  async updateCharacterExpression(
    id: string,
    expressionData: UpdateCharacterExpressionData
  ): Promise<RepositoryResult<CharacterExpression>> {
    try {
      const { data, error } = await supabase
        .from("character_expressions")
        .update(expressionData)
        .eq("id", id)
        .select()
        .single();

      if (error) {
        return this.handleError(error, "updateCharacterExpression");
      }

      // Agregar URL pública
      const expressionWithUrl = {
        ...data,
        avatar_url: this.getStoragePublicUrl(data.avatar_file_path),
      };

      return { data: expressionWithUrl };
    } catch (err) {
      return this.handleError(err, "updateCharacterExpression");
    }
  }

  async deleteCharacterExpression(
    id: string
  ): Promise<RepositoryResult<boolean>> {
    try {
      const { error } = await supabase
        .from("character_expressions")
        .delete()
        .eq("id", id);

      if (error) {
        return this.handleError(error, "deleteCharacterExpression");
      }

      return { data: true };
    } catch (err) {
      return this.handleError(err, "deleteCharacterExpression");
    }
  }

  // Método mejorado para obtener personajes con sus expresiones
  async getCharactersWithExpressions(): Promise<RepositoryResult<Character[]>> {
    try {
      const { data, error } = await supabase
        .from("characters")
        .select(
          `
          *,
          expressions:character_expressions(*)
        `
        )
        .order("name");

      if (error) {
        return this.handleError(error, "getCharactersWithExpressions");
      }

      // Agregar URLs públicas a las expresiones
      const charactersWithUrls = (data || []).map((character) => ({
        ...character,
        expressions: (character.expressions || []).map((expression: any) => ({
          ...expression,
          avatar_url: this.getStoragePublicUrl(expression.avatar_file_path),
        })),
      }));

      return { data: charactersWithUrls };
    } catch (err) {
      return this.handleError(err, "getCharactersWithExpressions");
    }
  }
  async getCharacterWithExpressions(
    id: string
  ): Promise<RepositoryResult<Character | null>> {
    try {
      const { data, error } = await supabase
        .from("characters_with_urls")
        .select(
          `
          *,
          expressions:character_expressions_with_urls(*)
        `
        )
        .eq("id", id)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          return { data: null };
        }
        return this.handleError(error, "getCharacterWithExpressions");
      }

      return { data };
    } catch (err) {
      return this.handleError(err, "getCharacterWithExpressions");
    }
  }

  async verifyAnswer(answerId: string) {
    try {
      const { data, error } = await supabase
        .from("user_after_challenge_answer")
        .update({ verified: true })
        .eq("id", answerId)
        .select();

      return { data: data, error: error };
    } catch (err) {
      return { error: this.handleError(err, "verifyAnswer") };
    }
  }

  async unverifyAnswer(answerId: string) {
    try {
      const { data, error } = await supabase
        .from("user_after_challenge_answer")
        .update({ verified: false })
        .eq("id", answerId)
        .select();

      return { data: data, error: error };
    } catch (err) {
      return { error: this.handleError(err, "verifyAnswer") };
    }
  }

  // =================== UTILIDADES DE STORAGE ===================

  /**
   * Genera URL pública para archivos en el bucket de character-avatars
   */
  private getStoragePublicUrl(filePath: string): string {
    if (!filePath) return "";

    const { data } = supabase.storage
      .from("character-avatars")
      .getPublicUrl(filePath);

    return data.publicUrl;
  }
}

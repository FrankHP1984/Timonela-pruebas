import { AuthRepository } from "@/repositories/auth.repository";
import { GameContentRepository } from "@/repositories/game-content.repository";
import {
  World,
  Adventure,
  Challenge,
  MechanicType,
  Character,
  AdventureConfig,
  ChallengeQuestion,
  AnswerOption,
  MultimediaResource,
  Scene,
  Dialogue,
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
  CreateChallengeQuestionData,
  /* UpdateChallengeQuestionData, */ CreateAnswerOptionData,
  CreateMultimediaResourceData /* UpdateMultimediaResourceData, */,
  CreateSceneData,
  UpdateSceneData,
  CreateDialogueData,
  UpdateDialogueData,
  CreateCharacterExpressionData,
  UpdateCharacterExpressionData, // Nuevos
  WorldFilters,
  AdventureFilters,
  ChallengeFilters,
  ServiceResult,
  type ChallengeStored,
  type ChallengeAnswer,
} from "@/types/game-content";

/**
 * Servicio para la gestión de contenido del juego
 * Actúa como intermediario entre el repositorio y los componentes
 * Incluye validaciones de negocio y control de permisos
 */
export class GameContentService {
  private gameContentRepository: GameContentRepository;
  private userRepository: AuthRepository;

  constructor() {
    this.gameContentRepository = new GameContentRepository();
    this.userRepository = new AuthRepository();
  }

  private handleRepositoryError(error: any, context: string): Error {
    console.error(`Error in ${context}:`, error);
    return error instanceof Error
      ? error
      : new Error(`Error desconocido en ${context}`);
  }

  // =================== MUNDOS ===================

  async getAllWorlds(filters?: WorldFilters): Promise<ServiceResult<World[]>> {
    try {
      const result = await this.gameContentRepository.getAllWorlds(filters);
      return { data: result.data, error: result.error };
    } catch (err) {
      return { error: this.handleRepositoryError(err, "getAllWorlds").message };
    }
  }

  async getWorldById(id: string): Promise<ServiceResult<World>> {
    try {
      if (!id?.trim()) {
        return { error: "ID del mundo es obligatorio" };
      }

      const result = await this.gameContentRepository.getWorldById(id);
      return { data: result.data, error: result.error };
    } catch (err) {
      return { error: this.handleRepositoryError(err, "getWorldById").message };
    }
  }

  async createWorld(worldData: CreateWorldData): Promise<ServiceResult<World>> {
    try {
      // Validaciones de negocio
      if (!worldData.name?.trim()) {
        return { error: "El nombre del mundo es obligatorio" };
      }

      if (worldData.order_num < 0) {
        return { error: "El número de orden debe ser mayor o igual a 0" };
      }

      const result = await this.gameContentRepository.createWorld(worldData);
      return { data: result.data, error: result.error };
    } catch (err) {
      return { error: this.handleRepositoryError(err, "createWorld").message };
    }
  }

  async updateWorld(
    id: string,
    worldData: UpdateWorldData
  ): Promise<ServiceResult<World>> {
    try {
      if (!id?.trim()) {
        return { error: "ID del mundo es obligatorio" };
      }

      // Validaciones de negocio
      if (worldData.name !== undefined && !worldData.name?.trim()) {
        return { error: "El nombre del mundo no puede estar vacío" };
      }

      if (worldData.order_num !== undefined && worldData.order_num < 0) {
        return { error: "El número de orden debe ser mayor o igual a 0" };
      }

      const result = await this.gameContentRepository.updateWorld(
        id,
        worldData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return { error: this.handleRepositoryError(err, "updateWorld").message };
    }
  }

  async deleteWorld(id: string): Promise<ServiceResult<boolean>> {
    try {
      if (!id?.trim()) {
        return { error: "ID del mundo es obligatorio" };
      }

      const result = await this.gameContentRepository.deleteWorld(id);
      return { data: result.data, error: result.error };
    } catch (err) {
      return { error: this.handleRepositoryError(err, "deleteWorld").message };
    }
  }

  async deleteCurrentChallengeAdventureStudent(
    adventureId: string,
    userId: string
  ): Promise<ServiceResult<boolean>> {
    try {
      if (!adventureId.trim() || !userId.trim()) {
        return { error: "ID del mundo y Alumno es obligatorio" };
      }

      const result =
        await this.gameContentRepository.deleteCurrentChallengeAdventureStudent(
          adventureId,
          userId
        );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(
          err,
          "deleteCurrentChallengeAdventureStudent"
        ).message,
      };
    }
  }

  // =================== AVENTURAS ===================

  async getAllAdventures(
    filters?: AdventureFilters
  ): Promise<ServiceResult<Adventure[]>> {
    try {
      const result = await this.gameContentRepository.getAllAdventures(filters);
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getAllAdventures").message,
      };
    }
  }

  async getAdventureById(id: string): Promise<ServiceResult<Adventure>> {
    try {
      if (!id?.trim()) {
        return { error: "ID de la aventura es obligatorio" };
      }

      const result = await this.gameContentRepository.getAdventureById(id);
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getAdventureById").message,
      };
    }
  }

  async createAdventure(
    adventureData: CreateAdventureData
  ): Promise<ServiceResult<Adventure>> {
    try {
      // Validaciones de negocio
      if (!adventureData.name?.trim()) {
        return { error: "El nombre de la aventura es obligatorio" };
      }

      if (!adventureData.world_id?.trim()) {
        return { error: "El mundo es obligatorio" };
      }

      if (adventureData.order_num < 0) {
        return { error: "El número de orden debe ser mayor o igual a 0" };
      }

      const result = await this.gameContentRepository.createAdventure(
        adventureData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "createAdventure").message,
      };
    }
  }

  async updateAdventure(
    id: string,
    adventureData: UpdateAdventureData
  ): Promise<ServiceResult<Adventure>> {
    try {
      if (!id?.trim()) {
        return { error: "ID de la aventura es obligatorio" };
      }

      // Validaciones de negocio
      if (adventureData.name !== undefined && !adventureData.name?.trim()) {
        return { error: "El nombre de la aventura no puede estar vacío" };
      }

      if (adventureData.block !== undefined && !adventureData.block?.trim()) {
        return { error: "El nombre del bloque no puede estar vacío" };
      }

      if (
        adventureData.world_id !== undefined &&
        !adventureData.world_id?.trim()
      ) {
        return { error: "El mundo no puede estar vacío" };
      }

      if (
        adventureData.order_num !== undefined &&
        adventureData.order_num < 0
      ) {
        return { error: "El número de orden debe ser mayor o igual a 0" };
      }

      const result = await this.gameContentRepository.updateAdventure(
        id,
        adventureData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "updateAdventure").message,
      };
    }
  }

  async deleteAdventure(id: string): Promise<ServiceResult<boolean>> {
    try {
      if (!id?.trim()) {
        return { error: "ID de la aventura es obligatorio" };
      }

      const result = await this.gameContentRepository.deleteAdventure(id);
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "deleteAdventure").message,
      };
    }
  }

  // =================== RETOS ===================

  async getAllChallenges(
    filters?: ChallengeFilters
  ): Promise<ServiceResult<Challenge[]>> {
    try {
      const result = await this.gameContentRepository.getAllChallenges(filters);
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getAllChallenges").message,
      };
    }
  }

  /**
   * Obtiene todos los retos de una aventura específica
   * Optimizado para el flujo de juego
   */
  async getChallengesByAdventureId(
    adventureId: string
  ): Promise<ServiceResult<Challenge[]>> {
    try {
      if (!adventureId?.trim()) {
        return { error: "ID de la aventura es obligatorio" };
      }

      const result =
        await this.gameContentRepository.getChallengesByAdventureId(
          adventureId
        );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getChallengesByAdventureId")
          .message,
      };
    }
  }

  async getCurrentChallengesByAdventureStudent(
    studentId: string,
    adventureId: string
  ): Promise<ServiceResult<ChallengeStored>> {
    try {
      if (!adventureId?.trim()) {
        return { error: "ID de la aventura es obligatorio" };
      }

      const result =
        await this.gameContentRepository.getCurrentChallengesByAdventureStudent(
          studentId,
          adventureId
        );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(
          err,
          "getCurrentChallengesByAdventureStudent"
        ).message,
      };
    }
  }

  async getChallengeById(id: string): Promise<ServiceResult<Challenge>> {
    try {
      if (!id?.trim()) {
        return { error: "ID del reto es obligatorio" };
      }

      const result = await this.gameContentRepository.getChallengeById(id);
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getChallengeById").message,
      };
    }
  }

  async createChallenge(
    challengeData: CreateChallengeData
  ): Promise<ServiceResult<Challenge>> {
    try {
      // Validaciones de negocio
      if (!challengeData.name?.trim()) {
        return { error: "El nombre del reto es obligatorio" };
      }

      if (!challengeData.adventure_id?.trim()) {
        return { error: "La aventura es obligatoria" };
      }

      if (challengeData.order_num < 0) {
        return { error: "El número de orden debe ser mayor o igual a 0" };
      }

      if (
        challengeData.reward_amount !== undefined &&
        challengeData.reward_amount < 0
      ) {
        return {
          error: "La cantidad de recompensa debe ser mayor o igual a 0",
        };
      }

      const result = await this.gameContentRepository.createChallenge(
        challengeData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "createChallenge").message,
      };
    }
  }

  async updateChallenge(
    id: string,
    challengeData: UpdateChallengeData
  ): Promise<ServiceResult<Challenge>> {
    try {
      if (!id?.trim()) {
        return { error: "ID del reto es obligatorio" };
      }

      // Validaciones de negocio
      if (challengeData.name !== undefined && !challengeData.name?.trim()) {
        return { error: "El nombre del reto no puede estar vacío" };
      }

      if (
        challengeData.adventure_id !== undefined &&
        !challengeData.adventure_id?.trim()
      ) {
        return { error: "La aventura no puede estar vacía" };
      }

      if (
        challengeData.order_num !== undefined &&
        challengeData.order_num < 0
      ) {
        return { error: "El número de orden debe ser mayor o igual a 0" };
      }

      if (
        challengeData.reward_amount !== undefined &&
        challengeData.reward_amount < 0
      ) {
        return {
          error: "La cantidad de recompensa debe ser mayor o igual a 0",
        };
      }

      const result = await this.gameContentRepository.updateChallenge(
        id,
        challengeData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "updateChallenge").message,
      };
    }
  }

  async deleteChallenge(id: string): Promise<ServiceResult<boolean>> {
    try {
      if (!id?.trim()) {
        return { error: "ID del reto es obligatorio" };
      }

      const result = await this.gameContentRepository.deleteChallenge(id);
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "deleteChallenge").message,
      };
    }
  }

  // =================== TIPOS DE MECÁNICAS ===================

  async getAllMechanicTypes(): Promise<ServiceResult<MechanicType[]>> {
    try {
      const result = await this.gameContentRepository.getAllMechanicTypes();
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getAllMechanicTypes").message,
      };
    }
  }

  async getAllowedQuestionTypesForMechanic(
    mechanicName: string
  ): Promise<ServiceResult<string[]>> {
    try {
      if (!mechanicName?.trim()) {
        return { error: "El nombre de la mecánica es obligatorio" };
      }

      const result =
        await this.gameContentRepository.getAllowedQuestionTypesForMechanic(
          mechanicName
        );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(
          err,
          "getAllowedQuestionTypesForMechanic"
        ).message,
      };
    }
  }

  async createMechanicType(
    mechanicTypeData: CreateMechanicTypeData
  ): Promise<ServiceResult<MechanicType>> {
    try {
      // Validaciones de negocio
      if (!mechanicTypeData.name?.trim()) {
        return { error: "El nombre del tipo de mecánica es obligatorio" };
      }

      const result = await this.gameContentRepository.createMechanicType(
        mechanicTypeData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "createMechanicType").message,
      };
    }
  }

  // =================== PERSONAJES ===================

  async getAllCharacters(): Promise<ServiceResult<Character[]>> {
    try {
      const result = await this.gameContentRepository.getAllCharacters();
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getAllCharacters").message,
      };
    }
  }

  async createCharacter(
    characterData: CreateCharacterData
  ): Promise<ServiceResult<Character>> {
    try {
      // Validaciones de negocio
      if (!characterData.name?.trim()) {
        return { error: "El nombre del personaje es obligatorio" };
      }

      // Validar formato de color hexadecimal si se proporciona
      if (
        characterData.text_color &&
        !/^#[0-9A-F]{6}$/i.test(characterData.text_color)
      ) {
        return {
          error:
            "El color del texto debe ser un código hexadecimal válido (ej: #FF0000)",
        };
      }

      const result = await this.gameContentRepository.createCharacter(
        characterData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "createCharacter").message,
      };
    }
  }

  async updateCharacter(
    id: string,
    characterData: UpdateCharacterData
  ): Promise<ServiceResult<Character>> {
    try {
      if (!id?.trim()) {
        return { error: "ID del personaje es obligatorio" };
      }

      // Validaciones de negocio
      if (characterData.name !== undefined && !characterData.name?.trim()) {
        return { error: "El nombre del personaje no puede estar vacío" };
      }

      // Validar formato de color hexadecimal si se proporciona
      if (
        characterData.text_color &&
        !/^#[0-9A-F]{6}$/i.test(characterData.text_color)
      ) {
        return {
          error:
            "El color del texto debe ser un código hexadecimal válido (ej: #FF0000)",
        };
      }

      const result = await this.gameContentRepository.updateCharacter(
        id,
        characterData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "updateCharacter").message,
      };
    }
  }

  async deleteCharacter(id: string): Promise<ServiceResult<boolean>> {
    try {
      if (!id?.trim()) {
        return { error: "ID del personaje es obligatorio" };
      }

      const result = await this.gameContentRepository.deleteCharacter(id);
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "deleteCharacter").message,
      };
    }
  }

  // =================== CONFIGURACIONES DE AVENTURA ===================
  async getAdventureConfig(
    adventureId: string
  ): Promise<ServiceResult<AdventureConfig>> {
    try {
      if (!adventureId?.trim()) {
        return { error: "ID de aventura es obligatorio" };
      }

      const result = await this.gameContentRepository.getAdventureConfig(
        adventureId
      );
      if (result.error) {
        return { error: result.error };
      }
      if (!result.data) {
        return { error: "Configuración de aventura no encontrada" };
      }
      return { data: result.data };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getAdventureConfig").message,
      };
    }
  }

  async getAllAdventureConfigs(): Promise<ServiceResult<AdventureConfig[]>> {
    try {
      const result = await this.gameContentRepository.getAllAdventureConfigs();
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getAllAdventureConfigs")
          .message,
      };
    }
  }
  async createAdventureConfig(
    configData: CreateAdventureConfigData
  ): Promise<ServiceResult<AdventureConfig>> {
    try {
      // Validaciones de negocio
      if (!configData.adventure_id?.trim()) {
        return { error: "ID de aventura es obligatorio" };
      }

      if (
        configData.max_attempts !== undefined &&
        configData.max_attempts !== null
      ) {
        if (
          !Number.isInteger(configData.max_attempts) ||
          configData.max_attempts < 1
        ) {
          return {
            error: "El número máximo de intentos debe ser un entero positivo",
          };
        }
        if (configData.max_attempts > 100) {
          return {
            error: "El número máximo de intentos no puede ser mayor a 100",
          };
        }
      }

      // Verificar que la aventura existe
      const adventure = await this.gameContentRepository.getAdventureById(
        configData.adventure_id
      );
      if (adventure.error || !adventure.data) {
        return { error: "La aventura especificada no existe" };
      }

      // Verificar que no existe ya una configuración para esta aventura
      const existingConfig =
        await this.gameContentRepository.getAdventureConfig(
          configData.adventure_id
        );
      if (!existingConfig.error && existingConfig.data) {
        return { error: "Ya existe una configuración para esta aventura" };
      }

      const result = await this.gameContentRepository.createAdventureConfig(
        configData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "createAdventureConfig").message,
      };
    }
  }
  async updateAdventureConfig(
    configId: string,
    configData: UpdateAdventureConfigData
  ): Promise<ServiceResult<AdventureConfig>> {
    try {
      if (!configId?.trim()) {
        return { error: "ID de configuración es obligatorio" };
      }

      // Validaciones de negocio
      if (
        configData.max_attempts !== undefined &&
        configData.max_attempts !== null
      ) {
        if (
          !Number.isInteger(configData.max_attempts) ||
          configData.max_attempts < 1
        ) {
          return {
            error: "El número máximo de intentos debe ser un entero positivo",
          };
        }
        if (configData.max_attempts > 100) {
          return {
            error: "El número máximo de intentos no puede ser mayor a 100",
          };
        }
      }

      // Intentar actualizar directamente, si no existe fallará
      const result = await this.gameContentRepository.updateAdventureConfig(
        configId,
        configData
      );

      // Si el error indica que no se encontró la configuración
      if (result.error && result.error.includes("PGRST116")) {
        return { error: "La configuración especificada no existe" };
      }

      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "updateAdventureConfig").message,
      };
    }
  }

  async deleteAdventureConfig(id: string): Promise<ServiceResult<void>> {
    try {
      if (!id?.trim()) {
        return { error: "ID de configuración es obligatorio" };
      }

      // Verificar que la configuración existe
      const existingConfig =
        await this.gameContentRepository.getAdventureConfig(id);
      if (existingConfig.error || !existingConfig.data) {
        return { error: "La configuración especificada no existe" };
      }

      const result = await this.gameContentRepository.deleteAdventureConfig(id);
      return { error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "deleteAdventureConfig").message,
      };
    }
  }

  async setAdventureMaxAttempts(
    adventureId: string,
    maxAttempts: number
  ): Promise<ServiceResult<void>> {
    try {
      if (!adventureId?.trim()) {
        return { error: "ID de aventura es obligatorio" };
      }

      // Validaciones de negocio
      if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
        return {
          error: "El número máximo de intentos debe ser un entero positivo",
        };
      }
      if (maxAttempts > 100) {
        return {
          error: "El número máximo de intentos no puede ser mayor a 100",
        };
      }

      // Verificar que la aventura existe
      const adventure = await this.gameContentRepository.getAdventureById(
        adventureId
      );
      if (adventure.error || !adventure.data) {
        return { error: "La aventura especificada no existe" };
      }

      const result = await this.gameContentRepository.setAdventureMaxAttempts(
        adventureId,
        maxAttempts
      );
      return { error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "setAdventureMaxAttempts")
          .message,
      };
    }
  }

  async setCurrentChallengeAdventureStudent(
    adventureId: string,
    studentId: string,
    challengeId: string
  ): Promise<ServiceResult<void>> {
    try {
      // Verificar que la aventura existe
      const adventure = await this.gameContentRepository.getAdventureById(
        adventureId
      );
      if (adventure.error || !adventure.data) {
        return { error: "La aventura especificada no existe" };
      }
      //verificar que el challenge existe
      const challenge = await this.gameContentRepository.getChallengeById(
        challengeId
      );
      if (challenge.error || !challenge.data) {
        return { error: "El reto especificado no existe" };
      }
      //verificar que el student existe
      const student = await this.userRepository.getStudentById(studentId);
      if (student.error || !student.data) {
        return { error: "El alumno especificado no existe" };
      }

      const result =
        await this.gameContentRepository.setCurrentChallengeAdventureStudent(
          adventureId,
          studentId,
          challengeId
        );
      return { error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(
          err,
          "setCurrentChallengeAdventureStudent"
        ).message,
      };
    }
  }

  async saveChallengeAnswers(
    answer: string,
    studentId: string,
    challengeId: string
  ): Promise<ServiceResult<void>> {
    try {
      // Verificar que la challenge existe
      const challenge = await this.gameContentRepository.getChallengeById(
        challengeId
      );
      if (challenge.error || !challenge.data) {
        return { error: "La aventura especificada no existe" };
      }

      //verificar que el student existe
      const student = await this.userRepository.getStudentById(studentId);
      if (student.error || !student.data) {
        return { error: "El alumno especificado no existe" };
      }

      const result = await this.gameContentRepository.saveChallengeAnswers(
        studentId,
        challengeId,
        answer
      );
      return { error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "saveChallengeAnswers").message,
      };
    }
  }

  // =================== PREGUNTAS DE RETOS ===================

  async getChallengeQuestions(
    challengeId: string
  ): Promise<ServiceResult<ChallengeQuestion[]>> {
    try {
      if (!challengeId?.trim()) {
        return { error: "ID del reto es obligatorio" };
      }

      const result = await this.gameContentRepository.getChallengeQuestions(
        challengeId
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getChallengeQuestions").message,
      };
    }
  }

  async getChallengeAnswers(
    challengeId: string
  ): Promise<ServiceResult<ChallengeAnswer[]>> {
    try {
      if (!challengeId?.trim()) {
        return { error: "ID del reto es obligatorio" };
      }

      const result = await this.gameContentRepository.getChallengeAnswers(
        challengeId
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getChallengeAnswers").message,
      };
    }
  }

  async getChallengeQuestionById(
    id: string
  ): Promise<ServiceResult<ChallengeQuestion>> {
    try {
      if (!id?.trim()) {
        return { error: "ID de la pregunta es obligatorio" };
      }

      const result = await this.gameContentRepository.getChallengeQuestionById(
        id
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getChallengeQuestionById")
          .message,
      };
    }
  }

  async createChallengeQuestion(
    questionData: CreateChallengeQuestionData
  ): Promise<ServiceResult<ChallengeQuestion>> {
    try {
      // Validaciones de negocio
      if (!questionData.question?.trim()) {
        return { error: "El texto de la pregunta es obligatorio" };
      }

      if (!questionData.challenge_id?.trim()) {
        return { error: "El ID del reto es obligatorio" };
      }

      if (
        !["multiple_choice", "drag_drop", "open_text", "point_click"].includes(
          questionData.question_type
        )
      ) {
        return { error: "Tipo de pregunta inválido" };
      }

      if (questionData.order_num !== undefined && questionData.order_num < 0) {
        return { error: "El número de orden debe ser mayor o igual a 0" };
      }

      // Verificar que el reto existe
      const challenge = await this.gameContentRepository.getChallengeById(
        questionData.challenge_id
      );
      if (challenge.error || !challenge.data) {
        return { error: "El reto especificado no existe" };
      }

      const result = await this.gameContentRepository.createChallengeQuestion(
        questionData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "createChallengeQuestion")
          .message,
      };
    }
  }

  async updateChallengeQuestion(
    id: string,
    questionData: Partial<CreateChallengeQuestionData>
  ): Promise<ServiceResult<ChallengeQuestion>> {
    try {
      if (!id?.trim()) {
        return { error: "ID de la pregunta es obligatorio" };
      }

      // Validaciones de negocio
      if (
        questionData.question !== undefined &&
        !questionData.question?.trim()
      ) {
        return { error: "El texto de la pregunta no puede estar vacío" };
      }

      if (
        questionData.question_type !== undefined &&
        !["multiple_choice", "drag_drop", "open_text", "point_click"].includes(
          questionData.question_type
        )
      ) {
        return { error: "Tipo de pregunta inválido" };
      }

      if (questionData.order_num !== undefined && questionData.order_num < 0) {
        return { error: "El número de orden debe ser mayor o igual a 0" };
      }

      const result = await this.gameContentRepository.updateChallengeQuestion(
        id,
        questionData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "updateChallengeQuestion")
          .message,
      };
    }
  }

  async deleteChallengeQuestion(id: string): Promise<ServiceResult<void>> {
    try {
      if (!id?.trim()) {
        return { error: "ID de la pregunta es obligatorio" };
      }

      const result = await this.gameContentRepository.deleteChallengeQuestion(
        id
      );
      return { error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "deleteChallengeQuestion")
          .message,
      };
    }
  }

  // =================== OPCIONES DE RESPUESTA ===================

  async getAnswerOptions(
    questionId: string
  ): Promise<ServiceResult<AnswerOption[]>> {
    try {
      if (!questionId?.trim()) {
        return { error: "ID de la pregunta es obligatorio" };
      }

      const result = await this.gameContentRepository.getAnswerOptions(
        questionId
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getAnswerOptions").message,
      };
    }
  }

  async createAnswerOption(
    optionData: CreateAnswerOptionData
  ): Promise<ServiceResult<AnswerOption>> {
    try {
      // Validaciones de negocio
      if (!optionData.question_id?.trim()) {
        return { error: "El ID de la pregunta es obligatorio" };
      }

      if (!optionData.option_text?.trim()) {
        return { error: "El texto de la opción es obligatorio" };
      }

      if (optionData.order_num !== undefined && optionData.order_num < 0) {
        return { error: "El número de orden debe ser mayor o igual a 0" };
      }

      // Verificar que la pregunta existe
      const question =
        await this.gameContentRepository.getChallengeQuestionById(
          optionData.question_id
        );
      if (question.error || !question.data) {
        return { error: "La pregunta especificada no existe" };
      }

      const result = await this.gameContentRepository.createAnswerOption(
        optionData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "createAnswerOption").message,
      };
    }
  }

  async updateAnswerOption(
    id: string,
    optionData: Partial<CreateAnswerOptionData>
  ): Promise<ServiceResult<AnswerOption>> {
    try {
      if (!id?.trim()) {
        return { error: "ID de la opción es obligatorio" };
      }

      // Validaciones de negocio
      if (
        optionData.option_text !== undefined &&
        !optionData.option_text?.trim()
      ) {
        return { error: "El texto de la opción no puede estar vacío" };
      }

      if (optionData.order_num !== undefined && optionData.order_num < 0) {
        return { error: "El número de orden debe ser mayor o igual a 0" };
      }

      const result = await this.gameContentRepository.updateAnswerOption(
        id,
        optionData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "updateAnswerOption").message,
      };
    }
  }

  async deleteAnswerOption(id: string): Promise<ServiceResult<void>> {
    try {
      if (!id?.trim()) {
        return { error: "ID de la opción es obligatorio" };
      }

      const result = await this.gameContentRepository.deleteAnswerOption(id);
      return { error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "deleteAnswerOption").message,
      };
    }
  }

  // =================== RECURSOS MULTIMEDIA ===================

  async getMultimediaResources(
    challengeId: string
  ): Promise<ServiceResult<MultimediaResource[]>> {
    try {
      if (!challengeId?.trim()) {
        return { error: "ID del reto es obligatorio" };
      }

      const result = await this.gameContentRepository.getMultimediaResources(
        challengeId
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getMultimediaResources")
          .message,
      };
    }
  }

  async createMultimediaResource(
    resourceData: CreateMultimediaResourceData
  ): Promise<ServiceResult<MultimediaResource>> {
    try {
      // Validaciones de negocio
      if (!resourceData.challenge_id?.trim()) {
        return { error: "El ID del reto es obligatorio" };
      }

      if (!["video", "audio", "image"].includes(resourceData.resource_type)) {
        return {
          error: "Tipo de recurso inválido. Debe ser: video, audio o image",
        };
      }

      if (!resourceData.url?.trim()) {
        return { error: "La URL del recurso es obligatoria" };
      }

      // Validar formato básico de URL
      try {
        new URL(resourceData.url);
      } catch {
        return { error: "La URL del recurso no tiene un formato válido" };
      }

      // Verificar que el reto existe
      const challenge = await this.gameContentRepository.getChallengeById(
        resourceData.challenge_id
      );
      if (challenge.error || !challenge.data) {
        return { error: "El reto especificado no existe" };
      }

      const result = await this.gameContentRepository.createMultimediaResource(
        resourceData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "createMultimediaResource")
          .message,
      };
    }
  }

  async updateMultimediaResource(
    id: string,
    resourceData: Partial<CreateMultimediaResourceData>
  ): Promise<ServiceResult<MultimediaResource>> {
    try {
      if (!id?.trim()) {
        return { error: "ID del recurso es obligatorio" };
      }

      // Validaciones de negocio
      if (
        resourceData.resource_type !== undefined &&
        !["video", "audio", "image"].includes(resourceData.resource_type)
      ) {
        return {
          error: "Tipo de recurso inválido. Debe ser: video, audio o image",
        };
      }

      if (resourceData.url !== undefined) {
        if (!resourceData.url?.trim()) {
          return { error: "La URL del recurso no puede estar vacía" };
        }

        // Validar formato básico de URL
        try {
          new URL(resourceData.url);
        } catch {
          return { error: "La URL del recurso no tiene un formato válido" };
        }
      }

      const result = await this.gameContentRepository.updateMultimediaResource(
        id,
        resourceData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "updateMultimediaResource")
          .message,
      };
    }
  }

  async deleteMultimediaResource(id: string): Promise<ServiceResult<void>> {
    try {
      if (!id?.trim()) {
        return { error: "ID del recurso es obligatorio" };
      }

      const result = await this.gameContentRepository.deleteMultimediaResource(
        id
      );
      return { error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "deleteMultimediaResource")
          .message,
      };
    }
  }

  // =================== ESCENAS Y DIÁLOGOS ===================

  async getAllScenes(): Promise<ServiceResult<Scene[]>> {
    try {
      const result = await this.gameContentRepository.getAllScenes();
      return { data: result.data, error: result.error };
    } catch (err) {
      return { error: this.handleRepositoryError(err, "getAllScenes").message };
    }
  }

  async getScenes(challengeId: string): Promise<ServiceResult<Scene[]>> {
    try {
      if (!challengeId?.trim()) {
        return { error: "ID del reto es obligatorio" };
      }

      const result = await this.gameContentRepository.getScenes(challengeId);
      return { data: result.data, error: result.error };
    } catch (err) {
      return { error: this.handleRepositoryError(err, "getScenes").message };
    }
  }

  async createScene(sceneData: CreateSceneData): Promise<ServiceResult<Scene>> {
    try {
      // Validaciones de negocio
      if (!sceneData.challenge_id?.trim()) {
        return { error: "El ID del reto es obligatorio" };
      }
      if (!["intro", "closing"].includes(sceneData.scene_type)) {
        return { error: "Tipo de escena inválido. Debe ser: intro o closing" };
      }

      if (sceneData.order_num !== undefined && sceneData.order_num < 0) {
        return { error: "El número de orden debe ser mayor o igual a 0" };
      }

      // Verificar que el reto existe
      const challenge = await this.gameContentRepository.getChallengeById(
        sceneData.challenge_id
      );
      if (challenge.error || !challenge.data) {
        return { error: "El reto especificado no existe" };
      }
      const result = await this.gameContentRepository.createScene(sceneData);
      return { data: result.data, error: result.error };
    } catch (err) {
      return { error: this.handleRepositoryError(err, "createScene").message };
    }
  }

  async updateScene(
    id: string,
    sceneData: UpdateSceneData
  ): Promise<ServiceResult<Scene>> {
    try {
      if (!id?.trim()) {
        return { error: "ID de la escena es obligatorio" };
      } // Validaciones de negocio
      if (
        sceneData.scene_type !== undefined &&
        !["intro", "closing"].includes(sceneData.scene_type)
      ) {
        return { error: "Tipo de escena inválido. Debe ser: intro o closing" };
      }

      if (sceneData.order_num !== undefined && sceneData.order_num < 0) {
        return { error: "El número de orden debe ser mayor o igual a 0" };
      }

      const result = await this.gameContentRepository.updateScene(
        id,
        sceneData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return { error: this.handleRepositoryError(err, "updateScene").message };
    }
  }

  async getDialogues(sceneId: string): Promise<ServiceResult<Dialogue[]>> {
    try {
      if (!sceneId?.trim()) {
        return { error: "ID de la escena es obligatorio" };
      }

      const result = await this.gameContentRepository.getDialogues(sceneId);
      return { data: result.data, error: result.error };
    } catch (err) {
      return { error: this.handleRepositoryError(err, "getDialogues").message };
    }
  }

  async getDialoguesByChallenge(
    challengeId: string
  ): Promise<ServiceResult<Dialogue[]>> {
    try {
      if (!challengeId?.trim()) {
        return { error: "ID del reto es obligatorio" };
      }

      const result = await this.gameContentRepository.getDialoguesByChallenge(
        challengeId
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getDialoguesByChallenge")
          .message,
      };
    }
  }

  async createDialogue(
    dialogueData: CreateDialogueData
  ): Promise<ServiceResult<Dialogue>> {
    try {
      // Validaciones de negocio
      if (!dialogueData.scene_id?.trim()) {
        return { error: "El ID de la escena es obligatorio" };
      }

      if (!dialogueData.text?.trim()) {
        return { error: "El texto del diálogo es obligatorio" };
      }

      if (dialogueData.order_num !== undefined && dialogueData.order_num < 0) {
        return { error: "El número de orden debe ser mayor o igual a 0" };
      }

      const result = await this.gameContentRepository.createDialogue(
        dialogueData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "createDialogue").message,
      };
    }
  }

  async updateDialogue(
    id: string,
    dialogueData: UpdateDialogueData
  ): Promise<ServiceResult<Dialogue>> {
    try {
      if (!id?.trim()) {
        return { error: "ID del diálogo es obligatorio" };
      }

      // Validaciones de negocio
      if (dialogueData.text !== undefined && !dialogueData.text?.trim()) {
        return { error: "El texto del diálogo no puede estar vacío" };
      }

      if (dialogueData.order_num !== undefined && dialogueData.order_num < 0) {
        return { error: "El número de orden debe ser mayor o igual a 0" };
      }

      const result = await this.gameContentRepository.updateDialogue(
        id,
        dialogueData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "updateDialogue").message,
      };
    }
  }

  async deleteScene(sceneId: string): Promise<ServiceResult<boolean>> {
    try {
      if (!sceneId?.trim()) {
        return { error: "ID de la escena es obligatorio" };
      }

      const result = await this.gameContentRepository.deleteScene(sceneId);
      return { data: result.data, error: result.error };
    } catch (err) {
      return { error: this.handleRepositoryError(err, "deleteScene").message };
    }
  }

  async deleteDialogue(dialogueId: string): Promise<ServiceResult<boolean>> {
    try {
      if (!dialogueId?.trim()) {
        return { error: "ID del diálogo es obligatorio" };
      }

      const result = await this.gameContentRepository.deleteDialogue(
        dialogueId
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "deleteDialogue").message,
      };
    }
  }

  // =================== EXPRESIONES DE PERSONAJES ===================

  async getCharacterExpressions(
    characterId: string
  ): Promise<ServiceResult<CharacterExpression[]>> {
    try {
      if (!characterId?.trim()) {
        return { error: "Character ID es requerido" };
      }

      const result = await this.gameContentRepository.getCharacterExpressions(
        characterId
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getCharacterExpressions")
          .message,
      };
    }
  }

  async createCharacterExpression(
    expressionData: CreateCharacterExpressionData
  ): Promise<ServiceResult<CharacterExpression>> {
    try {
      // Validaciones
      if (!expressionData.character_id?.trim()) {
        return { error: "Character ID es requerido" };
      }
      if (!expressionData.emotion?.trim()) {
        return { error: "La emoción es requerida" };
      }
      if (!expressionData.avatar_file_path?.trim()) {
        return { error: "La ruta del archivo es requerida" };
      }

      // Validar que la emoción está en la lista permitida (opcional)
      const validEmotions = [
        "neutral",
        "sonriente",
        "desafiante",
        "preocupada",
        "pensativa",
        "enojada",
        "sorprendida",
        "triste",
        "determinada",
        "feliz",
        "confundida",
        "orgullosa",
      ];
      if (!validEmotions.includes(expressionData.emotion.toLowerCase())) {
        console.warn(
          `Emoción '${expressionData.emotion}' no está en la lista predefinida`
        );
      }

      const result = await this.gameContentRepository.createCharacterExpression(
        expressionData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "createCharacterExpression")
          .message,
      };
    }
  }

  async updateCharacterExpression(
    id: string,
    expressionData: UpdateCharacterExpressionData
  ): Promise<ServiceResult<CharacterExpression>> {
    try {
      if (!id?.trim()) {
        return { error: "ID de expresión es requerido" };
      }

      const result = await this.gameContentRepository.updateCharacterExpression(
        id,
        expressionData
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "updateCharacterExpression")
          .message,
      };
    }
  }

  async deleteCharacterExpression(id: string): Promise<ServiceResult<boolean>> {
    try {
      if (!id?.trim()) {
        return { error: "ID de expresión es requerido" };
      }

      const result = await this.gameContentRepository.deleteCharacterExpression(
        id
      );
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "deleteCharacterExpression")
          .message,
      };
    }
  }

  async getCharactersWithExpressions(): Promise<ServiceResult<Character[]>> {
    try {
      const result =
        await this.gameContentRepository.getCharactersWithExpressions();
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getCharactersWithExpressions")
          .message,
      };
    }
  }

  async getCharacterWithExpressions(
    id: string
  ): Promise<ServiceResult<Character | null>> {
    try {
      if (!id?.trim()) {
        return { error: "Character ID es requerido" };
      }

      const result =
        await this.gameContentRepository.getCharacterWithExpressions(id);
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getCharacterWithExpressions")
          .message,
      };
    }
  }

  async verifyAnswer(answerId: string) {
    try {
      const result = await this.gameContentRepository.verifyAnswer(answerId);
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "verifyAnswer").message,
      };
    }
  }

  async unverifyAnswer(answerId: string) {
    try {
      const result = await this.gameContentRepository.unverifyAnswer(answerId);
      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "unverifyAnswer").message,
      };
    }
  }

  async getAnswersChallenge(challengeId: string, userId: string) {
    try {
      const result = await this.gameContentRepository.getAnswersChallenge(
        challengeId,
        userId
      );

      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getAnswersChallenge").message,
      };
    }
  }

  async getInfoAdventure(adventureId: string) {
    try {
      const result = await this.gameContentRepository.getInfoAdventure(
        adventureId
      );

      return { data: result.data, error: result.error };
    } catch (err) {
      return {
        error: this.handleRepositoryError(err, "getInfoAdventure").message,
      };
    }
  }
}

// Crear instancia del servicio para exportar
export const gameContentService = new GameContentService();

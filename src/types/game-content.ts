/**
 * Tipos para la gestión de contenido del juego: mundos, aventuras y retos
 */

// MUNDOS
export interface World {
  id: string;
  name: string;
  description: string | null;
  menu_image: string | null;
  background_audio: string | null;
  order_num: number;
  active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateWorldData {
  name: string;
  description?: string;
  menu_image?: string;
  background_audio?: string;
  order_num: number;
  active?: boolean;
}

export interface UpdateWorldData {
  name?: string;
  description?: string;
  menu_image?: string | null;
  background_audio?: string | null;
  order_num?: number;
  active?: boolean;
}

// AVENTURAS
export interface Adventure {
  id: string;
  world_id: string;
  name: string;
  block: string;
  description: string | null;
  order_num: number;
  active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  world?: World; // Para cuando necesitemos información del mundo
  config?: AdventureConfig; // Para cuando necesitemos información de la configuración
}

export interface CreateAdventureData {
  world_id: string;
  name: string;
  block: string;
  description?: string;
  order_num: number;
  active?: boolean;
}

export interface UpdateAdventureData {
  world_id?: string;
  name?: string;
  block: string;
  description?: string;
  order_num?: number;
  active?: boolean;
}

// CONFIGURACIÓN DE AVENTURAS
export interface AdventureConfig {
  id: string;
  adventure_id: string;
  max_attempts: number | null; // null = intentos ilimitados
  created_at: string;
  updated_at: string;
  adventure?: Adventure; // Para cuando necesitemos información de la aventura
}

export interface CreateAdventureConfigData {
  adventure_id: string;
  max_attempts: number | null;
}

export interface UpdateAdventureConfigData {
  max_attempts?: number | null;
}

// TIPOS DE MECÁNICAS
export interface MechanicType {
  id: string;
  name: string;
  description: string | null;
  supports_questions: boolean;
  supports_multimedia: boolean;
  allowed_question_types: string[];
  created_by: string | null;
  created_at: string;
}

export interface CreateMechanicTypeData {
  name: string;
  description?: string;
  supports_questions?: boolean;
  supports_multimedia?: boolean;
  allowed_question_types?: string[];
}

// PERSONAJES
export interface Character {
  id: string;
  name: string;
  description: string | null;
  avatar_file_path: string | null; // Ruta del archivo en el bucket de storage
  avatar_file_size: number | null; // Tamaño del archivo en bytes
  avatar_file_type: string | null; // MIME type del archivo
  computed_avatar_url?: string; // URL pública generada (computed from view)
  text_color: string | null;
  created_by: string | null;
  created_at: string;
  expressions?: CharacterExpression[]; // Nueva propiedad opcional
}

export interface CreateCharacterData {
  name: string;
  description?: string;
  avatar_file_path?: string; // Para archivos subidos al storage
  avatar_file_size?: number;
  avatar_file_type?: string;
  text_color?: string;
}

export interface UpdateCharacterData {
  name?: string;
  description?: string;
  avatar_file_path?: string | null; // Para archivos subidos al storage (null para eliminar)
  avatar_file_size?: number | null;
  avatar_file_type?: string | null;
  text_color?: string;
}

// EXPRESIONES DE PERSONAJES
export interface CharacterExpression {
  id: string;
  character_id: string;
  emotion: string;
  avatar_file_path: string; // Ruta en el bucket de storage
  avatar_url?: string; // URL pública generada (computed)
  is_default: boolean;
  file_size: number | null;
  file_type: string | null; // MIME type
  created_at: string;
  updated_at: string;
  created_by: string | null;
  character_name?: string; // Para la vista con JOIN
}

export interface CreateCharacterExpressionData {
  character_id: string;
  emotion: string;
  avatar_file_path: string;
  is_default?: boolean;
  file_size?: number;
  file_type?: string;
}

export interface UpdateCharacterExpressionData {
  emotion?: string;
  avatar_file_path?: string;
  is_default?: boolean;
  file_size?: number;
  file_type?: string;
}

// RETOS
export interface Challenge {
  id: string;
  adventure_id: string;
  mechanic_type_id: string | null;
  name: string;
  order_num: number;
  reward_amount: number;
  instructions: string | null;
  game_configuration: any | null;
  background_image_url: string | null; // URL de imagen de fondo personalizada
  loading_image_url: string | null; // URL de imagen de carga/loading
  active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  adventure?: Adventure; // Para cuando necesitemos información de la aventura
  mechanic_type?: MechanicType; // Para cuando necesitemos información del tipo de mecánica
}
export interface ChallengeStored {
  id: string;
  adventure_id: string;
  student_id: string;
  challenge_id: string;
}

export interface CreateChallengeData {
  adventure_id: string;
  mechanic_type_id?: string;
  name: string;
  order_num: number;
  reward_amount?: number;
  instructions?: string;
  game_configuration?: any;
  background_image_url?: string;
  loading_image_url?: string;
  active?: boolean;
}

export interface UpdateChallengeData {
  adventure_id?: string;
  mechanic_type_id?: string;
  name?: string;
  order_num?: number;
  reward_amount?: number;
  instructions?: string;
  game_configuration?: any;
  background_image_url?: string;
  loading_image_url?: string;
  active?: boolean;
}

// ESCENAS
export interface Scene {
  id: string;
  challenge_id: string;
  scene_type: "intro" | "closing";
  name: string | null;
  environment_description: string | null;
  order_num: number;
  created_by: string | null;
  created_at: string;
  challenge?: Challenge;
}

export interface CreateSceneData {
  challenge_id: string;
  scene_type: "intro" | "closing";
  name?: string;
  environment_description?: string;
  order_num: number;
}

export interface UpdateSceneData {
  scene_type?: "intro" | "closing";
  name?: string;
  environment_description?: string;
  order_num?: number;
}

// DIÁLOGOS
export interface Dialogue {
  id: string;
  scene_id: string;
  character_id: string | null;
  text: string;
  emotion: string | null;
  order_num: number;
  created_by: string | null;
  created_at: string;
  scene?: Scene;
  character?: Character;
}

export interface CreateDialogueData {
  scene_id: string;
  character_id?: string;
  text: string;
  emotion?: string;
  order_num: number;
}

export interface UpdateDialogueData {
  character_id?: string;
  text?: string;
  emotion?: string;
  order_num?: number;
}

// PREGUNTAS DE RETO
export interface ChallengeQuestion {
  id: string;
  challenge_id: string;
  question: string;
  question_type: "multiple_choice" | "drag_drop" | "open_text" | "point_click";
  order_num: number;
  required: boolean;
  configuration: any | null;
  created_by: string | null;
  created_at: string;
  challenge?: Challenge;
}

export interface ChallengeAnswer {
  id: string;
  challenge_id: string;
  answer: string;
  verified: boolean;
  student: {
    id: string;
    username: string;
  };
}

export interface CreateChallengeQuestionData {
  challenge_id: string;
  question: string;
  question_type: "multiple_choice" | "drag_drop" | "open_text" | "point_click";
  order_num: number;
  required?: boolean;
  configuration?: any;
}

export interface UpdateChallengeQuestionData {
  question?: string;
  question_type?: "multiple_choice" | "drag_drop" | "open_text" | "point_click";
  order_num?: number;
  required?: boolean;
  configuration?: any;
}

// OPCIONES DE RESPUESTA
export interface AnswerOption {
  id: string;
  question_id: string;
  option_text: string | null;
  is_correct: boolean;
  order_num: number | null;
  drag_value: string | null;
  target_value: string | null;
  created_by: string | null;
  created_at: string;
  question?: ChallengeQuestion;
}

export interface CreateAnswerOptionData {
  question_id: string;
  option_text?: string;
  is_correct?: boolean;
  order_num?: number;
  drag_value?: string;
  target_value?: string;
}

export interface UpdateAnswerOptionData {
  question_id?: string; // Usually not changed, but included for completeness
  option_text?: string;
  is_correct?: boolean;
  order_num?: number;
  drag_value?: string;
  target_value?: string;
}

// RECURSOS MULTIMEDIA
export interface MultimediaResource {
  id: string;
  challenge_id: string | null;
  resource_type: "video" | "audio" | "image";
  url: string | null;
  description: string | null;
  created_at: string;
  challenge?: Challenge;
}

export interface CreateMultimediaResourceData {
  challenge_id?: string;
  resource_type: "video" | "audio" | "image";
  url?: string;
  description?: string;
}

export interface UpdateMultimediaResourceData {
  resource_type?: "video" | "audio" | "image";
  url?: string;
  description?: string;
}

// TIPOS DE RESPUESTA PARA SERVICIOS
export interface ServiceResult<T> {
  data?: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// FILTROS Y PAGINACIÓN
export interface WorldFilters {
  search?: string;
  active?: boolean;
  orderBy?: "name" | "order_num" | "created_at";
  orderDirection?: "asc" | "desc";
}

export interface AdventureFilters {
  search?: string;
  world_id?: string;
  active?: boolean;
  orderBy?: "name" | "order_num" | "created_at";
  orderDirection?: "asc" | "desc";
}

export interface ChallengeFilters {
  search?: string;
  adventure_id?: string;
  mechanic_type_id?: string;
  active?: boolean;
  orderBy?: "name" | "order_num" | "created_at";
  orderDirection?: "asc" | "desc";
}

// FILE UPLOAD TYPES
export interface FileUploadResult {
  success: boolean;
  filePath?: string;
  publicUrl?: string;
  error?: string;
  fileSize?: number;
  fileType?: string;
}

export interface ImageUploadOptions {
  maxSize?: number; // bytes
  allowedTypes?: string[];
  quality?: number; // 0-1 for compression
  maxWidth?: number;
  maxHeight?: number;
}

// EMOCIONES PREDEFINIDAS
export const EMOTIONS = [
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
] as const;

export type EmotionType = (typeof EMOTIONS)[number];

// CONSTANTES DE STORAGE
export const STORAGE_CONFIG = {
  BUCKET_NAME: "character-avatars",
  MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_TYPES: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  MAX_WIDTH: 512,
  MAX_HEIGHT: 512,
  QUALITY: 0.8,
} as const;

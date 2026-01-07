/**
 * Tipos para la gestión de centros y aulas
 */

export interface Center {
  id: string;
  name: string;
  type: "publico" | "concertado" | "privado";
  locality: string;
  province: string;
  country: string;
  created_at: string;
  updated_at: string;
  created_by?: string | null;
}

export interface Classroom {
  id: string;
  center_id: string;
  course: string;
  group_name: string;
  educational_stage:
    | "eso"
    | "bachillerato"
    | "fp_basico"
    | "fp_medio"
    | "fp_superior";
  created_at: string;
  updated_at: string;
  created_by?: string | null;
  center?: Center; // Para cuando necesitemos información del centro
}

export interface CreateCenterData {
  name: string;
  type: "publico" | "concertado" | "privado";
  locality: string;
  province: string;
  country: string;
}

export interface CreateClassroomData {
  center_id: string;
  course: string;
  group_name: string;
  educational_stage:
    | "eso"
    | "bachillerato"
    | "fp_basico"
    | "fp_medio"
    | "fp_superior";
}

export interface ClassroomUser {
  id: string;
  classroom_id: string;
  student_id: string;
  assigned_at: string;
  assigned_by?: string | null;
}

export interface CreateClassroomUserData {
  classroom_id: string;
  student_id: string;
}

export interface ClassroomUserAssignment {
  id: string;
  classroom_id: string;
  student_id: string;
  assigned_at: string;
  assigned_by?: string | null;
  student?: {
    id: string;
    username: string;
    mode: "classroom" | "free";
    is_group_account: boolean;
    profile?: {
      id: string;
      name: string;
      last_name: string;
      role: string;
    };
  };
  assigned_by_profile?: {
    id: string;
    name: string;
    last_name: string;
  };
}

export interface AvailableStudent {
  id: string;
  username: string;
  mode: "classroom" | "free";
  is_group_account: boolean;
  profile: {
    id: string;
    name: string;
    last_name: string;
    role: string;
  };
}

export const CENTER_TYPES = {
  publico: "Público",
  concertado: "Concertado",
  privado: "Privado",
} as const;

export const EDUCATIONAL_STAGES = {
  eso: "ESO",
  bachillerato: "Bachillerato",
  fp_basico: "FP Básico",
  fp_medio: "FP Medio",
  fp_superior: "FP Superior",
} as const;

// Adventure Access Management Types
export interface ClassroomAdventureAccess {
  id: string;
  classroom_id: string;
  adventure_id: string;
  access_type: "allowed" | "restricted";
  created_at: string;
  updated_at: string;
  created_by?: string | null;
  adventure?: {
    id: string;
    name: string;
    description?: string;
    world_id: string;
    order_num: number;
    active: boolean;
    world?: {
      id: string;
      name: string;
      description?: string;
    };
  };
}

export interface ClassroomAccessMode {
  id: string;
  classroom_id: string;
  mode: "full_access" | "whitelist" | "blacklist";
  created_at: string;
  updated_at: string;
  created_by?: string | null;
}

export interface CreateClassroomAdventureAccessData {
  classroom_id: string;
  adventure_id: string;
  access_type: "allowed" | "restricted";
}

export interface CreateClassroomAccessModeData {
  classroom_id: string;
  mode: "full_access" | "whitelist" | "blacklist";
}

export interface Adventure {
  id: string;
  world_id: string;
  name: string;
  description?: string;
  order_num: number;
  active: boolean;
  created_at: string;
  updated_at: string;
  created_by?: string | null;
  world?: World;
}

export interface World {
  id: string;
  name: string;
  description?: string;
  menu_image?: string;
  order_num: number;
  active: boolean;
  created_at: string;
  updated_at: string;
  created_by?: string | null;
}

export const ACCESS_MODES = {
  full_access: "Acceso Completo",
  whitelist: "Solo Permitidos",
  blacklist: "Todos Excepto Restringidos",
} as const;

export const ACCESS_TYPES = {
  allowed: "Permitido",
  restricted: "Restringido",
} as const;

export type CenterType = keyof typeof CENTER_TYPES;
export type EducationalStage = keyof typeof EDUCATIONAL_STAGES;

// Individual student adventure access types
export interface StudentAdventureAccess {
  id: string;
  student_id: string;
  adventure_id: string;
  access_type: "allowed" | "restricted";
  created_at: string;
  updated_at: string;
  created_by?: string | null;
  adventure?: {
    id: string;
    name: string;
    description?: string;
    world_id: string;
    order_num: number;
    active: boolean;
    world?: {
      id: string;
      name: string;
      description?: string;
    };
  };
  student?: {
    id: string;
    username: string;
    profile?: {
      name: string;
      last_name: string;
    };
  };
}

export interface CreateStudentAdventureAccessData {
  student_id: string;
  adventure_id: string;
  access_type: "allowed" | "restricted";
}

export interface StudentAdventureAccessRule {
  adventure_id: string;
  adventure_name: string;
  world_name: string;
  access_type: "allowed" | "restricted";
  created_at: string;
  created_by?: string | null;
}

export interface AccessibleAdventureWithSource extends Adventure {
  access_source: "individual" | "classroom" | "default";
}

// Additional Forms Types
export interface AdditionalForms {
  student_id: string;
  gender?: "Masculino" | "Femenino" | "Otro / Prefiero no contestar";
  abilities?: string[];
  abilities_other?: string;
  personal_state?: "Motivado" | "Desorientado" | "Estresado" | "Indiferente";
  personal_state_other?: string;
  influence_of_others?: "Mucho" | "Poco" | "Nada";
  guidance_needs?: string[];
  guidance_needs_other?: string;
  interest_topics?: string[];
  created_at: string;
  updated_at: string;
}

// Extended Student Information
export interface StudentDetail {
  id: string;
  username: string;
  mode: "classroom" | "free";
  is_group_account: boolean;
  created_at: string;
  updated_at: string;
  profile: {
    id: string;
    name: string;
    last_name: string;
    role: string;
  };
  classroom?: {
    id: string;
    course: string;
    group_name: string;
    educational_stage: string;
    center: {
      id: string;
      name: string;
      locality: string;
      province: string;
    };
  };
  additional_forms?: AdditionalForms;
  adventure_access_summary?: {
    total_adventures: number;
    accessible_adventures: number;
    completed_adventures: number;
    individual_rules: number;
    classroom_rules: number;
  };
}

// Student Management Filters
export interface StudentFilters {
  search?: string;
  center_id?: string;
  classroom_id?: string;
  mode?: "classroom" | "free" | "all" | "";
  gender?: string;
  abilities?: string[];
  personal_state?: string;
  influence_of_others?: string;
  guidance_needs?: string[];
  interest_topics?: string[];
  page: number;
  limit: number;
}

// Paginated Students Response
export interface PaginatedStudentsResponse {
  students: StudentDetail[];
  total_count: number;
  total_pages: number;
  current_page: number;
  has_next_page: boolean;
  has_previous_page: boolean;
}

// Extended student adventure information for dashboard
export interface StudentAdventureStatusAndWorlds {
  adventure_id: string;
  adventure_title: string;
  adventure_description?: string;
  adventure_block?: string;
  adventure_order_num: number;
  adventure_active: boolean;
  world_id: string;
  world_name: string;
  world_description?: string;
  world_active: boolean;
  access_source: "individual" | "classroom" | "default" | "blocked";
  has_access: boolean;
  attempts_used: number;
  attempts_total: number | null; // null = intentos ilimitados
  adventure_status: string;
  world_summary: {
    world_id: string;
    world_name: string;
    total_adventures: number;
    completed_adventures: number;
    world_status: string;
  };
}

// Adventure Attempt Management Types
export interface AdventureAttemptResult {
  attempt_id: string | null;
  attempt_number: number;
  can_start: boolean;
  message: string;
}

export interface AdventureCompletionResult {
  attempt_id: string | null;
  completed: boolean;
  message: string;
}

export interface StudentAttemptStatus {
  has_access: boolean;
  max_attempts: number | null; // null = unlimited
  attempts_used: number;
  attempts_completed: number;
  current_attempt_id: string | null;
  can_start_new_attempt: boolean;
  last_score: number | null;
}

// Adventure Configuration Types
export interface AdventureConfig {
  id: string;
  adventure_id: string;
  max_attempts: number | null; // null = unlimited attempts
  created_at: string;
  updated_at: string;
}

export interface CreateAdventureConfigData {
  adventure_id: string;
  max_attempts: number | null;
}

import { supabase } from "@/lib/supabase/client";
import { BaseRepository } from "./base.repository";
import {
  Center,
  Classroom,
  CreateCenterData,
  CreateClassroomData,
} from "@/types/centers";

export interface CenterResult<T> {
  data?: T;
  error?: string;
}

/**
 * Repositorio para la gestión de centros y aulas
 * Siguiendo el principio de responsabilidad única (SOLID)
 */
export class CenterManagementRepository extends BaseRepository {
  // CENTROS
  async getAllCenters(): Promise<CenterResult<Center[]>> {
    try {
      const { data, error } = await supabase
        .from("centers")
        .select("*")
        .order("name");

      if (error) throw error;
      return { data: data as Center[] };
    } catch (error) {
      return this.handleCenterError(error, "getAllCenters");
    }
  }

  async createCenter(
    centerData: CreateCenterData
  ): Promise<CenterResult<Center>> {
    try {
      const { data, error } = await supabase
        .from("centers")
        .insert([centerData])
        .select()
        .single();

      if (error) throw error;
      return { data: data as Center };
    } catch (error) {
      return this.handleCenterError(error, "createCenter");
    }
  }

  async updateCenter(
    id: string,
    centerData: Partial<CreateCenterData>
  ): Promise<CenterResult<Center>> {
    try {
      const { data, error } = await supabase
        .from("centers")
        .update(centerData)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return { data: data as Center };
    } catch (error) {
      return this.handleCenterError(error, "updateCenter");
    }
  }

  async deleteCenter(id: string): Promise<CenterResult<void>> {
    try {
      const { error } = await supabase.from("centers").delete().eq("id", id);

      if (error) throw error;
      return { data: undefined };
    } catch (error) {
      return this.handleCenterError(error, "deleteCenter");
    }
  }

  // AULAS
  async getAllClassrooms(): Promise<CenterResult<Classroom[]>> {
    try {
      const { data, error } = await supabase
        .from("classrooms")
        .select(
          `
          *,
          center:centers(*)
        `
        )
        .order("course");

      if (error) throw error;
      return { data: data as Classroom[] };
    } catch (error) {
      return this.handleCenterError(error, "getAllClassrooms");
    }
  }

  async getClassroomsByCenter(
    centerId: string
  ): Promise<CenterResult<Classroom[]>> {
    try {
      const { data, error } = await supabase
        .from("classrooms")
        .select(
          `
          *,
          center:centers(*)
        `
        )
        .eq("center_id", centerId)
        .order("course");

      if (error) throw error;
      return { data: data as Classroom[] };
    } catch (error) {
      return this.handleCenterError(error, "getClassroomsByCenter");
    }
  }

  async createClassroom(
    classroomData: CreateClassroomData
  ): Promise<CenterResult<Classroom>> {
    try {
      const { data, error } = await supabase
        .from("classrooms")
        .insert([classroomData])
        .select(
          `
          *,
          center:centers(*)
        `
        )
        .single();

      if (error) throw error;
      return { data: data as Classroom };
    } catch (error) {
      return this.handleCenterError(error, "createClassroom");
    }
  }

  async updateClassroom(
    id: string,
    classroomData: Partial<CreateClassroomData>
  ): Promise<CenterResult<Classroom>> {
    try {
      const { data, error } = await supabase
        .from("classrooms")
        .update(classroomData)
        .eq("id", id)
        .select(
          `
          *,
          center:centers(*)
        `
        )
        .single();

      if (error) throw error;
      return { data: data as Classroom };
    } catch (error) {
      return this.handleCenterError(error, "updateClassroom");
    }
  }

  async deleteClassroom(id: string): Promise<CenterResult<void>> {
    try {
      const { error } = await supabase.from("classrooms").delete().eq("id", id);

      if (error) throw error;
      return { data: undefined };
    } catch (error) {
      return this.handleCenterError(error, "deleteClassroom");
    }
  }

  // ASIGNACIONES DE ESTUDIANTES A AULAS
  async getClassroomUsers(classroomId: string): Promise<CenterResult<any[]>> {
    try {
      const { data, error } = await supabase
        .from("classroom_users")
        .select(
          `
          id,
          classroom_id,
          student_id,
          assigned_at,
          student:students!student_id(
            id,
            username,
            mode,
            is_group_account,
            profile:profiles!inner(
              id,
              name,
              last_name,
              role
            )
          ),
          assigned_by_profile:profiles!assigned_by(
            id,
            name,
            last_name
          )
        `
        )
        .eq("classroom_id", classroomId)
        .order("assigned_at", { ascending: false });

      if (error) throw error;
      return { data: data || [] };
    } catch (error) {
      return this.handleCenterError(error, "getClassroomUsers");
    }
  }

  async assignStudentToClassroom(assignmentData: {
    classroom_id: string;
    student_id: string;
  }): Promise<CenterResult<any>> {
    try {
      // Primero verificar si el estudiante existe y está en modo aula
      const { data: studentData, error: studentError } = await supabase
        .from("students")
        .select("mode")
        .eq("id", assignmentData.student_id)
        .single();

      if (studentError) {
        if (studentError.code === "PGRST116") {
          throw new Error("El estudiante no existe");
        }
        throw studentError;
      }

      if (studentData.mode !== "classroom") {
        throw new Error(
          "Solo los estudiantes en modo aula pueden ser asignados a un aula"
        );
      }

      // Verificar si ya está asignado a esta aula
      const { data: existingAssignment, error: checkError } = await supabase
        .from("classroom_users")
        .select("id")
        .eq("classroom_id", assignmentData.classroom_id)
        .eq("student_id", assignmentData.student_id)
        .maybeSingle();

      if (checkError) {
        throw checkError;
      }

      if (existingAssignment) {
        throw new Error("El estudiante ya está asignado a esta aula");
      }

      // Crear la asignación
      const { data, error } = await supabase
        .from("classroom_users")
        .insert([assignmentData])
        .select(
          `
          id,
          classroom_id,
          student_id,
          assigned_at,
          student:students!student_id(
            id,
            username,
            mode,
            is_group_account,
            profile:profiles!inner(
              id,
              name,
              last_name,
              role
            )
          )
        `
        )
        .single();

      if (error) throw error;
      return { data };
    } catch (error) {
      return this.handleCenterError(error, "assignStudentToClassroom");
    }
  }

  async removeStudentFromClassroom(
    classroomId: string,
    studentId: string
  ): Promise<CenterResult<void>> {
    try {
      const { error } = await supabase
        .from("classroom_users")
        .delete()
        .eq("classroom_id", classroomId)
        .eq("student_id", studentId);

      if (error) throw error;
      return { data: undefined };
    } catch (error) {
      return this.handleCenterError(error, "removeStudentFromClassroom");
    }
  }

  async getStudentsNotInClassroom(
    classroomId: string
  ): Promise<CenterResult<any[]>> {
    try {
      // Primero obtener los IDs de estudiantes ya asignados a esta aula
      const { data: assignedStudents, error: assignedError } = await supabase
        .from("classroom_users")
        .select("student_id")
        .eq("classroom_id", classroomId);

      if (assignedError) throw assignedError;

      const assignedStudentIds =
        assignedStudents?.map((u) => u.student_id) || [];

      // Luego obtener todos los estudiantes en modo aula que no están en la lista de asignados
      let query = supabase
        .from("students")
        .select(
          `
          id,
          username,
          mode,
          is_group_account,
          profile:profiles!inner(
            id,
            name,
            last_name,
            role
          )
        `
        )
        .eq("mode", "classroom");

      // Si hay estudiantes asignados, excluirlos
      if (assignedStudentIds.length > 0) {
        query = query.not("id", "in", `(${assignedStudentIds.join(",")})`);
      }

      const { data, error } = await query;

      if (error) throw error;
      return { data: data || [] };
    } catch (error) {
      return this.handleCenterError(error, "getStudentsNotInClassroom");
    }
  }

  // GESTIÓN DE ACCESO A AVENTURAS
  async getClassroomAccessMode(
    classroomId: string
  ): Promise<CenterResult<any>> {
    try {
      const { data, error } = await supabase
        .from("classroom_access_mode")
        .select("*")
        .eq("classroom_id", classroomId)
        .single();

      if (error && error.code !== "PGRST116") throw error;

      // Si no existe, retornar modo por defecto
      return {
        data: data || {
          classroom_id: classroomId,
          mode: "full_access",
        },
      };
    } catch (error) {
      return this.handleCenterError(error, "getClassroomAccessMode");
    }
  }
  async setClassroomAccessMode(
    classroomId: string,
    mode: "full_access" | "whitelist" | "blacklist"
  ): Promise<CenterResult<any>> {
    try {
      // First, get the current mode to see if we're changing
      const { data: currentMode } = await supabase
        .from("classroom_access_mode")
        .select("mode")
        .eq("classroom_id", classroomId)
        .single();

      // If changing to a different mode, clear existing adventure access rules
      if (currentMode && currentMode.mode !== mode) {
        await supabase
          .from("classroom_adventure_access")
          .delete()
          .eq("classroom_id", classroomId);
      }

      // Set the new access mode
      const { data, error } = await supabase
        .from("classroom_access_mode")
        .upsert(
          {
            classroom_id: classroomId,
            mode: mode,
          },
          {
            onConflict: "classroom_id",
          }
        )
        .select()
        .single();

      if (error) throw error;
      return { data };
    } catch (error) {
      return this.handleCenterError(error, "setClassroomAccessMode");
    }
  }

  async getClassroomAdventureAccess(
    classroomId: string
  ): Promise<CenterResult<any[]>> {
    try {
      const { data, error } = await supabase
        .from("classroom_adventure_access")
        .select(
          `
          *,
          adventure:adventures!adventure_id(
            id,
            name,
            description,
            world_id,
            order_num,
            active,
            world:worlds!world_id(
              id,
              name,
              description
            )
          )
        `
        )
        .eq("classroom_id", classroomId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return { data: data || [] };
    } catch (error) {
      return this.handleCenterError(error, "getClassroomAdventureAccess");
    }
  }

  async addClassroomAdventureAccess(accessData: {
    classroom_id: string;
    adventure_id: string;
    access_type: "allowed" | "restricted";
  }): Promise<CenterResult<any>> {
    try {
      // Verificar si ya existe una regla para esta aventura
      const { data: existing, error: checkError } = await supabase
        .from("classroom_adventure_access")
        .select("id")
        .eq("classroom_id", accessData.classroom_id)
        .eq("adventure_id", accessData.adventure_id)
        .single();

      if (checkError && checkError.code !== "PGRST116") {
        throw checkError;
      }

      if (existing) {
        // Actualizar regla existente
        const { data, error } = await supabase
          .from("classroom_adventure_access")
          .update({ access_type: accessData.access_type })
          .eq("id", existing.id)
          .select(
            `
            *,
            adventure:adventures!adventure_id(
              id,
              name,
              description,
              world_id,
              order_num,
              active,
              world:worlds!world_id(
                id,
                name,
                description
              )
            )
          `
          )
          .single();

        if (error) throw error;
        return { data };
      } else {
        // Crear nueva regla
        const { data, error } = await supabase
          .from("classroom_adventure_access")
          .insert([accessData])
          .select(
            `
            *,
            adventure:adventures!adventure_id(
              id,
              name,
              description,
              world_id,
              order_num,
              active,
              world:worlds!world_id(
                id,
                name,
                description
              )
            )
          `
          )
          .single();

        if (error) throw error;
        return { data };
      }
    } catch (error) {
      return this.handleCenterError(error, "addClassroomAdventureAccess");
    }
  }

  async removeClassroomAdventureAccess(
    classroomId: string,
    adventureId: string
  ): Promise<CenterResult<void>> {
    try {
      const { error } = await supabase
        .from("classroom_adventure_access")
        .delete()
        .eq("classroom_id", classroomId)
        .eq("adventure_id", adventureId);

      if (error) throw error;
      return { data: undefined };
    } catch (error) {
      return this.handleCenterError(error, "removeClassroomAdventureAccess");
    }
  }
  async getAllAdventures(): Promise<CenterResult<any[]>> {
    try {
      const { data, error } = await supabase
        .from("adventures")
        .select(
          `
          *,
          world:worlds!world_id(
            id,
            name,
            description,
            order_num
          )
        `
        )
        .eq("active", true)
        .order("order_num", { ascending: true });

      if (error) throw error;

      // Ordenar por world.order_num y luego por adventure.order_num en JavaScript
      const sortedData = (data || []).sort((a, b) => {
        const worldOrderDiff =
          (a.world?.order_num || 0) - (b.world?.order_num || 0);
        if (worldOrderDiff !== 0) return worldOrderDiff;
        return (a.order_num || 0) - (b.order_num || 0);
      });

      return { data: sortedData };
    } catch (error) {
      return this.handleCenterError(error, "getAllAdventures");
    }
  }

  async getStudentAccessibleAdventures(
    studentId: string
  ): Promise<CenterResult<any[]>> {
    try {
      // Usar la función de base de datos para verificar acceso
      const { data, error } = await supabase.rpc(
        "get_student_accessible_adventures",
        { p_student_id: studentId }
      );

      if (error) throw error;
      return { data: data || [] };
    } catch (error) {
      return this.handleCenterError(error, "getStudentAccessibleAdventures");
    }
  }

  // INDIVIDUAL STUDENT ADVENTURE ACCESS
  async getStudentAdventureAccess(
    studentId: string
  ): Promise<CenterResult<any[]>> {
    try {
      const { data, error } = await supabase
        .from("student_adventure_access")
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
            world:worlds(id, name, description)
          )
        `
        )
        .eq("student_id", studentId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return { data: data || [] };
    } catch (error) {
      return this.handleCenterError(error, "getStudentAdventureAccess");
    }
  }

  async addStudentAdventureAccess(accessData: {
    student_id: string;
    adventure_id: string;
    access_type: "allowed" | "restricted";
  }): Promise<CenterResult<any>> {
    try {
      const { data, error } = await supabase
        .from("student_adventure_access")
        .upsert(
          {
            student_id: accessData.student_id,
            adventure_id: accessData.adventure_id,
            access_type: accessData.access_type,
            created_by: (await supabase.auth.getUser()).data.user?.id,
          },
          {
            onConflict: "student_id,adventure_id",
          }
        )
        .select()
        .single();

      if (error) throw error;
      return { data };
    } catch (error) {
      return this.handleCenterError(error, "addStudentAdventureAccess");
    }
  }

  async removeStudentAdventureAccess(
    studentId: string,
    adventureId: string
  ): Promise<CenterResult<void>> {
    try {
      const { error } = await supabase
        .from("student_adventure_access")
        .delete()
        .eq("student_id", studentId)
        .eq("adventure_id", adventureId);

      if (error) throw error;
      return {};
    } catch (error) {
      return this.handleCenterError(error, "removeStudentAdventureAccess");
    }
  }

  async getStudentIndividualAccessRules(
    studentId: string
  ): Promise<CenterResult<any[]>> {
    try {
      const { data, error } = await supabase.rpc(
        "get_student_individual_access_rules",
        {
          p_student_id: studentId,
        }
      );

      if (error) throw error;
      return { data: data || [] };
    } catch (error) {
      return this.handleCenterError(error, "getStudentIndividualAccessRules");
    }
  }

  async getAccessibleAdventuresWithHierarchy(
    studentId: string
  ): Promise<CenterResult<any[]>> {
    try {
      const { data, error } = await supabase.rpc(
        "get_student_accessible_adventures_with_hierarchy",
        {
          p_student_id: studentId,
        }
      );

      if (error) throw error;
      return { data: data || [] };
    } catch (error) {
      return this.handleCenterError(
        error,
        "getAccessibleAdventuresWithHierarchy"
      );
    }
  }

  // STUDENT MANAGEMENT
  async getStudentsWithFilters(filters: {
    search?: string;
    center_id?: string;
    classroom_id?: string;
    mode?: string;
    gender?: string;
    abilities?: string[];
    personal_state?: string;
    influence_of_others?: string;
    guidance_needs?: string[];
    interest_topics?: string[];
    page: number;
    limit: number;
  }): Promise<CenterResult<any>> {
    try {
      // Preparar parámetros para el RPC
      const rpcParams = {
        p_search: filters.search || null,
        p_center_id: filters.center_id || null,
        p_classroom_id: filters.classroom_id || null,
        p_mode:
          filters.mode === "all" || filters.mode === "" ? null : filters.mode,
        p_gender: filters.gender || null,
        p_abilities:
          filters.abilities && filters.abilities.length > 0
            ? filters.abilities
            : null,
        p_personal_state: filters.personal_state || null,
        p_influence_of_others: filters.influence_of_others || null,
        p_guidance_needs:
          filters.guidance_needs && filters.guidance_needs.length > 0
            ? filters.guidance_needs
            : null,
        p_interest_topics:
          filters.interest_topics && filters.interest_topics.length > 0
            ? filters.interest_topics
            : null,
        p_page: filters.page,
        p_limit: filters.limit,
      };

      const { data, error } = await supabase.rpc(
        "get_students_with_filters",
        rpcParams
      );

      if (error) throw error;

      // Procesar los datos para estructurarlos correctamente
      const students = data || [];
      const totalCount = students.length > 0 ? students[0].total_count : 0;
      const totalPages = Math.ceil(totalCount / filters.limit);

      const result = {
        students: students.map((row: any) => {
          return {
            id: row.id,
            username: row.username,
            mode: row.mode,
            is_group_account: row.is_group_account,
            created_at: row.created_at,
            updated_at: row.updated_at,
            profile: {
              id: row.profile_id,
              name: row.profile_name,
              last_name: row.profile_last_name,
              role: row.profile_role,
            },
            classroom: row.classroom_id
              ? {
                  id: row.classroom_id,
                  course: row.classroom_course,
                  group_name: row.classroom_group_name,
                  educational_stage: row.classroom_educational_stage,
                  center: {
                    id: row.center_id,
                    name: row.center_name,
                    locality: row.center_locality,
                    province: row.center_province,
                  },
                }
              : null,
            additional_forms: {
              student_id: row.id,
              gender: row.gender,
              abilities: row.abilities,
              abilities_other: row.abilities_other,
              personal_state: row.personal_state,
              personal_state_other: row.personal_state_other,
              influence_of_others: row.influence_of_others,
              guidance_needs: row.guidance_needs,
              guidance_needs_other: row.guidance_needs_other,
              interest_topics: row.interest_topics,
              created_at: row.created_at,
              updated_at: row.updated_at,
            },
          };
        }),
        total_count: totalCount,
        total_pages: totalPages,
        current_page: filters.page,
        has_next_page: filters.page < totalPages,
        has_previous_page: filters.page > 1,
      };

      return { data: result };
    } catch (error) {
      return this.handleCenterError(error, "getStudentsWithFilters");
    }
  }

  async getStudentDetail(studentId: string): Promise<CenterResult<any>> {
    try {
      const { data, error } = await supabase.rpc("get_student_detail", {
        p_student_id: studentId,
      });

      if (error) throw error;

      if (!data || data.length === 0) {
        return { error: "Estudiante no encontrado" };
      }

      const row = data[0];
      const result = {
        id: row.id,
        username: row.username,
        mode: row.mode,
        is_group_account: row.is_group_account,
        created_at: row.student_created_at,
        updated_at: row.student_updated_at,
        profile: {
          id: row.profile_id,
          name: row.profile_name,
          last_name: row.profile_last_name,
          role: row.profile_role,
        },
        classroom: row.classroom_id
          ? {
              id: row.classroom_id,
              course: row.classroom_course,
              group_name: row.classroom_group_name,
              educational_stage: row.classroom_educational_stage,
              center: {
                id: row.center_id,
                name: row.center_name,
                type: row.center_type,
                locality: row.center_locality,
                province: row.center_province,
                country: row.center_country,
              },
            }
          : null,
        additional_forms: row.gender
          ? {
              student_id: row.id,
              gender: row.gender,
              abilities: row.abilities,
              abilities_other: row.abilities_other,
              personal_state: row.personal_state,
              personal_state_other: row.personal_state_other,
              influence_of_others: row.influence_of_others,
              guidance_needs: row.guidance_needs,
              guidance_needs_other: row.guidance_needs_other,
              interest_topics: row.interest_topics,
              created_at: row.forms_created_at,
              updated_at: row.forms_updated_at,
            }
          : null,
      };

      return { data: result };
    } catch (error) {
      return this.handleCenterError(error, "getStudentDetail");
    }
  }

  async getStudentAdventureAccessSummary(
    studentId: string
  ): Promise<CenterResult<any>> {
    try {
      const { data, error } = await supabase.rpc(
        "get_student_adventure_access_summary",
        { p_student_id: studentId }
      );

      if (error) throw error;

      return { data: data?.[0] || null };
    } catch (error) {
      return this.handleCenterError(error, "getStudentAdventureAccessSummary");
    }
  }
  async getStudentAdventureStatusAndWorlds(
    studentId: string
  ): Promise<CenterResult<any[]>> {
    try {
      const { data, error } = await supabase.rpc(
        "get_student_adventure_status_and_worlds",
        { p_student_id: studentId }
      );
      debugger;
      if (error) throw error;
      return { data: data || [] };
    } catch (error) {
      return this.handleCenterError(
        error,
        "getStudentAdventureStatusAndWorlds"
      );
    }
  }

  // Adventure Attempt Management Methods
  async startAdventureAttempt(
    studentId: string,
    adventureId: string
  ): Promise<CenterResult<any>> {
    try {
      const { data, error } = await supabase.rpc("start_adventure_attempt", {
        p_student_id: studentId,
        p_adventure_id: adventureId,
      });

      if (error) throw error;
      return { data: data?.[0] || null };
    } catch (error) {
      return this.handleCenterError(error, "startAdventureAttempt");
    }
  }

  async completeAdventureAttempt(
    studentId: string,
    adventureId: string,
    score?: number,
    success: boolean = true
  ): Promise<CenterResult<any>> {
    try {
      const { data, error } = await supabase.rpc("complete_adventure_attempt", {
        p_student_id: studentId,
        p_adventure_id: adventureId,
        p_score: score,
        p_success: success,
      });

      if (error) throw error;
      return { data: data?.[0] || null };
    } catch (error) {
      return this.handleCenterError(error, "completeAdventureAttempt");
    }
  }

  async getStudentAttemptStatus(
    studentId: string,
    adventureId: string
  ): Promise<CenterResult<any>> {
    try {
      const { data, error } = await supabase.rpc("get_student_attempt_status", {
        p_student_id: studentId,
        p_adventure_id: adventureId,
      });

      if (error) throw error;
      return { data: data?.[0] || null };
    } catch (error) {
      return this.handleCenterError(error, "getStudentAttemptStatus");
    }
  }

  // =================== DOBLONES Y RESPUESTAS ===================
  async getStudentDoubloons(studentId: string): Promise<CenterResult<number>> {
    try {
      const { data, error } = await supabase.rpc(
        "get_student_total_doubloons",
        {
          p_student_id: studentId,
        }
      );

      if (error) throw error;
      return { data: data || 0 };
    } catch (error) {
      return this.handleCenterError(error, "getStudentDoubloons");
    }
  }

  async updateStudentDoubloons(
    studentId: string,
    amount: number
  ): Promise<CenterResult<number>> {
    try {
      const { data, error } = await supabase.rpc("update_student_doubloons", {
        p_student_id: studentId,
        p_amount: amount,
      });

      if (error) throw error;
      return { data: data || 0 };
    } catch (error) {
      return this.handleCenterError(error, "updateStudentDoubloons");
    }
  }

  async finalizeAdventureAttempt(
    studentId: string,
    adventureId: string,
    totalScore: number,
    totalDoubloons: number,
    success: boolean = true
  ): Promise<CenterResult<any>> {
    try {
      const { data, error } = await supabase.rpc("finalize_adventure_attempt", {
        p_student_id: studentId,
        p_adventure_id: adventureId,
        p_total_score: totalScore,
        p_total_doubloons: totalDoubloons,
        p_success: success,
      });

      if (error) throw error;
      return { data: Array.isArray(data) ? data[0] : data };
    } catch (error) {
      return this.handleCenterError(error, "finalizeAdventureAttempt");
    }
  }

  private handleCenterError(
    error: any,
    operation: string
  ): CenterResult<never> {
    console.error(`Error en ${operation}:`, error);
    return {
      error: error.message || `Error en la operación ${operation}`,
    };
  }
}

import { CenterManagementRepository } from '@/repositories/center-management.repository'
import { 
  Center, 
  Classroom, 
  CreateCenterData, 
  CreateClassroomData,
  StudentFilters,
  PaginatedStudentsResponse,
  StudentDetail,
  StudentAdventureStatusAndWorlds
} from '@/types/centers'

export interface ServiceResult<T> {
  data?: T
  error?: string
}

/**
 * Servicio para la gestión de centros y aulas
 * Actúa como intermediario entre el repositorio y los componentes
 * Siguiendo el principio de segregación de interfaces (SOLID)
 */
export class CenterManagementService {
  private centerRepository: CenterManagementRepository

  constructor() {
    this.centerRepository = new CenterManagementRepository()
  }

  // CENTROS
  async getAllCenters(): Promise<ServiceResult<Center[]>> {
    try {
      const result = await this.centerRepository.getAllCenters()
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getAllCenters') }
    }
  }

  async createCenter(centerData: CreateCenterData): Promise<ServiceResult<Center>> {
    try {
      // Validaciones de negocio
      if (!centerData.name?.trim()) {
        return { error: 'El nombre del centro es obligatorio' }
      }
      if (!centerData.locality?.trim()) {
        return { error: 'La localidad es obligatoria' }
      }
      if (!centerData.province?.trim()) {
        return { error: 'La provincia es obligatoria' }
      }
      if (!centerData.country?.trim()) {
        return { error: 'El país es obligatorio' }
      }

      const result = await this.centerRepository.createCenter(centerData)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'createCenter') }
    }
  }

  async updateCenter(id: string, centerData: Partial<CreateCenterData>): Promise<ServiceResult<Center>> {
    try {
      const result = await this.centerRepository.updateCenter(id, centerData)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'updateCenter') }
    }
  }

  async deleteCenter(id: string): Promise<ServiceResult<void>> {
    try {
      const result = await this.centerRepository.deleteCenter(id)
      return { error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'deleteCenter') }
    }
  }

  // AULAS
  async getAllClassrooms(): Promise<ServiceResult<Classroom[]>> {
    try {
      const result = await this.centerRepository.getAllClassrooms()
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getAllClassrooms') }
    }
  }

  async getClassroomsByCenter(centerId: string): Promise<ServiceResult<Classroom[]>> {
    try {
      const result = await this.centerRepository.getClassroomsByCenter(centerId)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getClassroomsByCenter') }
    }
  }

  async createClassroom(classroomData: CreateClassroomData): Promise<ServiceResult<Classroom>> {
    try {
      // Validaciones de negocio
      if (!classroomData.center_id) {
        return { error: 'Debe seleccionar un centro' }
      }
      if (!classroomData.course?.trim()) {
        return { error: 'El curso es obligatorio' }
      }
      if (!classroomData.group_name?.trim()) {
        return { error: 'El grupo es obligatorio' }
      }
      if (!classroomData.educational_stage) {
        return { error: 'Debe seleccionar una etapa educativa' }
      }

      const result = await this.centerRepository.createClassroom(classroomData)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'createClassroom') }
    }
  }

  async updateClassroom(id: string, classroomData: Partial<CreateClassroomData>): Promise<ServiceResult<Classroom>> {
    try {
      const result = await this.centerRepository.updateClassroom(id, classroomData)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'updateClassroom') }
    }
  }

  async deleteClassroom(id: string): Promise<ServiceResult<void>> {
    try {
      const result = await this.centerRepository.deleteClassroom(id)
      return { error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'deleteClassroom') }
    }
  }

  // ASIGNACIONES DE USUARIOS A AULAS
  async getClassroomUsers(classroomId: string): Promise<ServiceResult<any[]>> {
    try {
      if (!classroomId) {
        return { error: 'ID del aula es obligatorio' }
      }

      const result = await this.centerRepository.getClassroomUsers(classroomId)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getClassroomUsers') }
    }
  }
  async assignStudentToClassroom(assignmentData: {
    classroom_id: string
    student_id: string
  }): Promise<ServiceResult<any>> {
    try {
      // Validaciones de negocio
      if (!assignmentData.classroom_id) {
        return { error: 'ID del aula es obligatorio' }
      }
      if (!assignmentData.student_id) {
        return { error: 'ID del estudiante es obligatorio' }
      }

      const result = await this.centerRepository.assignStudentToClassroom(assignmentData)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'assignStudentToClassroom') }
    }
  }

  async removeStudentFromClassroom(classroomId: string, studentId: string): Promise<ServiceResult<void>> {
    try {
      if (!classroomId) {
        return { error: 'ID del aula es obligatorio' }
      }
      if (!studentId) {
        return { error: 'ID del estudiante es obligatorio' }
      }

      const result = await this.centerRepository.removeStudentFromClassroom(classroomId, studentId)
      return { error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'removeStudentFromClassroom') }
    }
  }

  async getStudentsNotInClassroom(classroomId: string): Promise<ServiceResult<any[]>> {
    try {
      if (!classroomId) {
        return { error: 'ID del aula es obligatorio' }
      }

      const result = await this.centerRepository.getStudentsNotInClassroom(classroomId)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getStudentsNotInClassroom') }
    }
  }

  // GESTIÓN DE ACCESO A AVENTURAS
  async getClassroomAccessMode(classroomId: string): Promise<ServiceResult<any>> {
    try {
      if (!classroomId) {
        return { error: 'ID del aula es obligatorio' }
      }

      const result = await this.centerRepository.getClassroomAccessMode(classroomId)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getClassroomAccessMode') }
    }
  }

  async setClassroomAccessMode(classroomId: string, mode: 'full_access' | 'whitelist' | 'blacklist'): Promise<ServiceResult<any>> {
    try {
      if (!classroomId) {
        return { error: 'ID del aula es obligatorio' }
      }
      if (!mode) {
        return { error: 'Modo de acceso es obligatorio' }
      }
      if (!['full_access', 'whitelist', 'blacklist'].includes(mode)) {
        return { error: 'Modo de acceso no válido' }
      }

      const result = await this.centerRepository.setClassroomAccessMode(classroomId, mode)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'setClassroomAccessMode') }
    }
  }

  async getClassroomAdventureAccess(classroomId: string): Promise<ServiceResult<any[]>> {
    try {
      if (!classroomId) {
        return { error: 'ID del aula es obligatorio' }
      }

      const result = await this.centerRepository.getClassroomAdventureAccess(classroomId)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getClassroomAdventureAccess') }
    }
  }

  async addClassroomAdventureAccess(accessData: {
    classroom_id: string
    adventure_id: string
    access_type: 'allowed' | 'restricted'
  }): Promise<ServiceResult<any>> {
    try {
      if (!accessData.classroom_id) {
        return { error: 'ID del aula es obligatorio' }
      }
      if (!accessData.adventure_id) {
        return { error: 'ID de la aventura es obligatorio' }
      }
      if (!accessData.access_type) {
        return { error: 'Tipo de acceso es obligatorio' }
      }
      if (!['allowed', 'restricted'].includes(accessData.access_type)) {
        return { error: 'Tipo de acceso no válido' }
      }

      const result = await this.centerRepository.addClassroomAdventureAccess(accessData)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'addClassroomAdventureAccess') }
    }
  }

  async removeClassroomAdventureAccess(classroomId: string, adventureId: string): Promise<ServiceResult<void>> {
    try {
      if (!classroomId) {
        return { error: 'ID del aula es obligatorio' }
      }
      if (!adventureId) {
        return { error: 'ID de la aventura es obligatorio' }
      }

      const result = await this.centerRepository.removeClassroomAdventureAccess(classroomId, adventureId)
      return { error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'removeClassroomAdventureAccess') }
    }
  }

  async getAllAdventures(): Promise<ServiceResult<any[]>> {
    try {
      const result = await this.centerRepository.getAllAdventures()
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getAllAdventures') }
    }
  }

  async getStudentAccessibleAdventures(studentId: string): Promise<ServiceResult<any[]>> {
    try {
      if (!studentId) {
        return { error: 'ID del estudiante es obligatorio' }
      }

      const result = await this.centerRepository.getStudentAccessibleAdventures(studentId)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getStudentAccessibleAdventures') }
    }
  }

  // INDIVIDUAL STUDENT ADVENTURE ACCESS
  async getStudentAdventureAccess(studentId: string): Promise<ServiceResult<any[]>> {
    try {
      if (!studentId) {
        return { error: 'ID del estudiante es obligatorio' }
      }

      const result = await this.centerRepository.getStudentAdventureAccess(studentId)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getStudentAdventureAccess') }
    }
  }

  async addStudentAdventureAccess(accessData: {
    student_id: string
    adventure_id: string
    access_type: 'allowed' | 'restricted'
  }): Promise<ServiceResult<any>> {
    try {
      if (!accessData.student_id || !accessData.adventure_id || !accessData.access_type) {
        return { error: 'Todos los campos son obligatorios' }
      }

      const result = await this.centerRepository.addStudentAdventureAccess(accessData)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'addStudentAdventureAccess') }
    }
  }

  async removeStudentAdventureAccess(studentId: string, adventureId: string): Promise<ServiceResult<void>> {
    try {
      if (!studentId || !adventureId) {
        return { error: 'ID del estudiante y de la aventura son obligatorios' }
      }

      const result = await this.centerRepository.removeStudentAdventureAccess(studentId, adventureId)
      return { error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'removeStudentAdventureAccess') }
    }
  }

  async getStudentIndividualAccessRules(studentId: string): Promise<ServiceResult<any[]>> {
    try {
      if (!studentId) {
        return { error: 'ID del estudiante es obligatorio' }
      }

      const result = await this.centerRepository.getStudentIndividualAccessRules(studentId)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getStudentIndividualAccessRules') }
    }
  }

  async getAccessibleAdventuresWithHierarchy(studentId: string): Promise<ServiceResult<any[]>> {
    try {
      if (!studentId) {
        return { error: 'ID del estudiante es obligatorio' }
      }

      const result = await this.centerRepository.getAccessibleAdventuresWithHierarchy(studentId)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getAccessibleAdventuresWithHierarchy') }
    }  }


  // STUDENT MANAGEMENT
  async getStudentsWithFilters(filters: StudentFilters): Promise<ServiceResult<PaginatedStudentsResponse>> {
    try {
      // Validaciones
      if (filters.page < 1) {
        return { error: 'La página debe ser mayor a 0' }
      }
      if (filters.limit < 1 || filters.limit > 100) {
        return { error: 'El límite debe estar entre 1 y 100' }
      }

      const result = await this.centerRepository.getStudentsWithFilters(filters)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getStudentsWithFilters') }
    }
  }

  async getStudentDetail(studentId: string): Promise<ServiceResult<StudentDetail>> {
    try {
      if (!studentId?.trim()) {
        return { error: 'ID de estudiante es obligatorio' }
      }

      const result = await this.centerRepository.getStudentDetail(studentId)
      if (result.error) {
        return { error: result.error }
      }

      // Obtener resumen de acceso a aventuras
      const accessResult = await this.centerRepository.getStudentAdventureAccessSummary(studentId)
      
      const studentDetail = {
        ...result.data,        adventure_access_summary: accessResult.data || {
          total_adventures: 0,
          accessible_adventures: 0,
          completed_adventures: 0,
          individual_rules: 0,
          classroom_rules: 0
        }
      }

      return { data: studentDetail }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getStudentDetail') }
    }
  }

  async getStudentAdventureAccessSummary(studentId: string): Promise<ServiceResult<any>> {
    try {
      if (!studentId?.trim()) {
        return { error: 'ID de estudiante es obligatorio' }
      }

      const result = await this.centerRepository.getStudentAdventureAccessSummary(studentId)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getStudentAdventureAccessSummary') }
    }
  }
  async getStudentAdventureStatusAndWorlds(studentId: string): Promise<ServiceResult<StudentAdventureStatusAndWorlds[]>> {
    try {
      if (!studentId?.trim()) {
        return { error: 'ID de estudiante es obligatorio' }
      }

      const result = await this.centerRepository.getStudentAdventureStatusAndWorlds(studentId)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getStudentAdventureStatusAndWorlds') }
    }
  }

  // Adventure Attempt Management Methods
  async startAdventureAttempt(studentId: string, adventureId: string): Promise<ServiceResult<any>> {
    try {
      if (!studentId?.trim()) {
        return { error: 'ID de estudiante es obligatorio' }
      }
      if (!adventureId?.trim()) {
        return { error: 'ID de aventura es obligatorio' }
      }

      const result = await this.centerRepository.startAdventureAttempt(studentId, adventureId)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'startAdventureAttempt') }
    }
  }

  async completeAdventureAttempt(
    studentId: string, 
    adventureId: string, 
    score?: number, 
    success: boolean = true
  ): Promise<ServiceResult<any>> {
    try {
      if (!studentId?.trim()) {
        return { error: 'ID de estudiante es obligatorio' }
      }
      if (!adventureId?.trim()) {
        return { error: 'ID de aventura es obligatorio' }
      }

      const result = await this.centerRepository.completeAdventureAttempt(studentId, adventureId, score, success)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'completeAdventureAttempt') }
    }
  }

  async getStudentAttemptStatus(studentId: string, adventureId: string): Promise<ServiceResult<any>> {
    try {
      if (!studentId?.trim()) {
        return { error: 'ID de estudiante es obligatorio' }
      }
      if (!adventureId?.trim()) {
        return { error: 'ID de aventura es obligatorio' }
      }

      const result = await this.centerRepository.getStudentAttemptStatus(studentId, adventureId)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getStudentAttemptStatus') }
    }
  }

  // =================== DOBLONES Y RESPUESTAS ===================

  /**
   * Obtiene los doblones actuales de un estudiante
   */
  async getStudentDoubloons(studentId: string): Promise<ServiceResult<number>> {
    try {
      if (!studentId?.trim()) {
        return { error: 'ID de estudiante es obligatorio' }
      }

      const result = await this.centerRepository.getStudentDoubloons(studentId)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getStudentDoubloons') }
    }
  }

  /**
   * Actualiza los doblones de un estudiante
   */
  async updateStudentDoubloons(studentId: string, amount: number): Promise<ServiceResult<number>> {
    try {
      if (!studentId?.trim()) {
        return { error: 'ID de estudiante es obligatorio' }
      }
      if (typeof amount !== 'number') {
        return { error: 'La cantidad de doblones debe ser un número' }
      }

      const result = await this.centerRepository.updateStudentDoubloons(studentId, amount)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'updateStudentDoubloons') }
    }
  }

  /**
   * Finaliza un intento de aventura con el nuevo sistema
   */
  async finalizeAdventureAttempt(
    studentId: string,
    adventureId: string,
    totalScore: number,
    totalDoubloons: number,
    success: boolean = true
  ): Promise<ServiceResult<any>> {
    try {
      if (!studentId?.trim()) {
        return { error: 'ID de estudiante es obligatorio' }
      }
      if (!adventureId?.trim()) {
        return { error: 'ID de aventura es obligatorio' }
      }
      if (typeof totalScore !== 'number') {
        return { error: 'El score total debe ser un número' }
      }
      if (typeof totalDoubloons !== 'number') {
        return { error: 'Los doblones totales deben ser un número' }
      }

      const result = await this.centerRepository.finalizeAdventureAttempt(
        studentId,
        adventureId,
        totalScore,
        totalDoubloons,
        success
      )
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'finalizeAdventureAttempt') }
    }
  }

  private handleRepositoryError(err: any, operation: string): string {
    console.error(`Error en servicio de centros - ${operation}:`, err)
    return err?.message || `Error en la operación ${operation}`
  }
}

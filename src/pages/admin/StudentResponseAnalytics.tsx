import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { AlertCircle, BarChart3, TrendingUp, Users, Target, BookOpen, Activity, Download, RefreshCw, FileText, FileSpreadsheet, Eye, HelpCircle } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { toast } from 'sonner'

// Hooks
import { useDebounce } from '@/hooks/useDebounce'

// Service import
import StudentResponseAnalyticsService from '@/services/studentResponseAnalytics.service'

// UI Components
import { SearchSelect } from '@/components/ui/search-select'

// Component imports - These will be created
import StudentQuestionResponsesTab from '@/components/admin/analytics/StudentQuestionResponsesTab'
import StudentAttemptAnalysisTab from '@/components/admin/analytics/StudentAttemptAnalysisTab'
import StudentAdventureProgressTab from '@/components/admin/analytics/StudentAdventureProgressTab'
import StudentChallengePerformanceTab from '@/components/admin/analytics/StudentChallengePerformanceTab'
import StudentResponsePatternsTab from '@/components/admin/analytics/StudentResponsePatternsTab'
import StudentComparativeAnalysisTab from '@/components/admin/analytics/StudentComparativeAnalysisTab'

interface StudentOption {
  value: string
  label: string
  description: string
}

interface AdventureOption {
  id: string
  name: string
  world_name: string
}

interface ChallengeOption {
  id: string
  name: string
  adventure_name: string
  mechanic_type: string
}

// =====================================
// INTERFACES PARA EXPORTACIÓN
// =====================================

interface ExportField {
  key: string;
  label: string;
  description: string;
  selected: boolean;
  category: 'basic' | 'response' | 'performance' | 'metadata';
}

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: string;
  studentId: string;
  adventureId?: string;
  challengeId?: string;
  onExport: (selectedFields: string[], filename: string, format: 'csv' | 'excel') => void;
  loading?: boolean;
  students: StudentOption[]; // Agregar lista de estudiantes
}

// =====================================
// COMPONENTE DE EXPORTACIÓN
// =====================================

function ExportModal({ isOpen, onClose, activeTab, studentId, adventureId, challengeId, onExport, loading, students }: ExportModalProps) {
  const [exportFields, setExportFields] = useState<ExportField[]>([]);
  const [filename, setFilename] = useState(() => {
    const date = new Date().toISOString().split('T')[0];
    return `analisis_respuestas_${date}`;
  });
  const [exportFormat, setExportFormat] = useState<'csv' | 'excel'>('csv');
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  // Configurar campos según el tab activo
  useEffect(() => {
    const fieldsConfig = getFieldsForTab(activeTab);
    setExportFields(fieldsConfig);
    loadPreviewData();
  }, [activeTab, studentId, adventureId, challengeId]);

  const getFieldsForTab = (tab: string): ExportField[] => {
    // Obtener el nombre real del estudiante desde la lista de estudiantes
    const currentStudent = students.find((s: StudentOption) => s.value === studentId);
    const studentDisplayName = currentStudent?.label || 'Estudiante Desconocido';
    
    const baseFields = [
      { 
        key: 'student_id', 
        label: 'ID Estudiante', 
        description: 'Identificador único del estudiante en la base de datos (UUID). Se obtiene de la tabla "students".', 
        selected: true, 
        category: 'basic' as const 
      },
      { 
        key: 'student_display_name', 
        label: 'Nombre Estudiante', 
        description: `Nombre completo del estudiante: ${studentDisplayName}. Se obtiene de la tabla "profiles".`, 
        selected: true, 
        category: 'basic' as const 
      },
      { 
        key: 'student_username', 
        label: 'Username', 
        description: 'Nombre de usuario único del estudiante. Campo "username" de la tabla "students".', 
        selected: false, 
        category: 'basic' as const 
      },
    ];

    switch (tab) {
      case 'question-responses':
        return [
          ...baseFields,
          { 
            key: 'question_text', 
            label: 'Pregunta', 
            description: 'Texto completo de la pregunta extraído de la tabla "challenge_questions". Campo "question".', 
            selected: true, 
            category: 'response' as const 
          },
          { 
            key: 'answer_text', 
            label: 'Respuesta Escrita', 
            description: 'Texto de respuesta proporcionado por el estudiante para preguntas abiertas. Para preguntas de opción múltiple, ver "Opción Seleccionada".', 
            selected: true, 
            category: 'response' as const 
          },
          { 
            key: 'selected_option_text', 
            label: 'Opción Seleccionada', 
            description: 'Texto de la opción seleccionada para preguntas de opción múltiple. Para preguntas abiertas este campo estará vacío.', 
            selected: true, 
            category: 'response' as const 
          },
          { 
            key: 'is_correct', 
            label: '¿Es Correcta?', 
            description: 'Indica si la respuesta del estudiante es correcta (true/false). Se calcula comparando la respuesta del usuario con la respuesta correcta.', 
            selected: true, 
            category: 'performance' as const 
          },
          { 
            key: 'response_sequence', 
            label: 'Secuencia de Respuesta', 
            description: 'Número que indica el orden de la respuesta si el estudiante respondió múltiples veces la misma pregunta. 1 = respuesta más reciente.', 
            selected: false, 
            category: 'performance' as const 
          },
          { 
            key: 'question_type', 
            label: 'Tipo de Pregunta', 
            description: 'Tipo de pregunta (ej: "multiple_choice", "open_text", etc.). Indica el formato de la pregunta.', 
            selected: false, 
            category: 'basic' as const 
          },
          { 
            key: 'challenge_name', 
            label: 'Nombre del Reto', 
            description: 'Nombre del reto al que pertenece esta pregunta. Obtenido de la tabla "challenges".', 
            selected: true, 
            category: 'basic' as const 
          },
          { 
            key: 'adventure_name', 
            label: 'Nombre de la Aventura', 
            description: 'Nombre de la aventura a la que pertenece el reto. Obtenido de la tabla "adventures".', 
            selected: true, 
            category: 'basic' as const 
          },
          { 
            key: 'answered_at', 
            label: 'Fecha de Respuesta', 
            description: 'Timestamp exacto cuando se registró la respuesta en la base de datos. Campo "answered_at" de la tabla "user_answers".', 
            selected: true, 
            category: 'metadata' as const 
          },
        ];
      
      case 'attempt-analysis':
        return [
          ...baseFields,
          { 
            key: 'adventure_name', 
            label: 'Aventura', 
            description: 'Nombre de la aventura obtenido de la tabla "adventures". Campo "name".', 
            selected: true, 
            category: 'basic' as const 
          },
          { 
            key: 'attempt_number', 
            label: 'Número de Intento', 
            description: 'Orden secuencial del intento para esta aventura específica. Se incrementa automáticamente en la tabla "student_adventure_attempts".', 
            selected: true, 
            category: 'performance' as const 
          },
          { 
            key: 'total_questions', 
            label: 'Total Preguntas', 
            description: 'Número total de preguntas disponibles en la aventura. Se cuenta desde todas las preguntas de todos los retos activos de la aventura.', 
            selected: true, 
            category: 'performance' as const 
          },
          { 
            key: 'correct_answers', 
            label: 'Respuestas Correctas', 
            description: 'Número de respuestas correctas en este intento específico. Se cuenta donde user_answers.is_correct = true para el attempt_id.', 
            selected: true, 
            category: 'performance' as const 
          },
          { 
            key: 'accuracy_percentage', 
            label: 'Tasa de Éxito (%)', 
            description: 'Porcentaje de respuestas correctas calculado como: (respuestas_correctas / preguntas_respondidas) * 100. Redondeado a 2 decimales.', 
            selected: true, 
            category: 'performance' as const 
          },
          { 
            key: 'duration_seconds', 
            label: 'Duración del Intento (segundos)', 
            description: 'Tiempo total que duró el intento completo. Calculado como: completed_at - started_at usando EXTRACT(EPOCH FROM ...). NULL si el intento no está completado.', 
            selected: false, 
            category: 'performance' as const 
          },
          { 
            key: 'started_at', 
            label: 'Fecha de Inicio', 
            description: 'Timestamp cuando el estudiante comenzó el intento. Campo "started_at" de la tabla "student_adventure_attempts".', 
            selected: true, 
            category: 'metadata' as const 
          },
        ];

      case 'adventure-progress':
        return [
          // Campos específicos para este tab ya que la función no devuelve info del estudiante
          { 
            key: 'student_id', 
            label: 'ID Estudiante', 
            description: 'Identificador único del estudiante en la base de datos (UUID). Valor fijo para este análisis.', 
            selected: true, 
            category: 'basic' as const 
          },
          { 
            key: 'student_display_name', 
            label: 'Nombre Estudiante', 
            description: 'Nombre del estudiante seleccionado para este análisis. Valor fijo extraído del filtro activo.', 
            selected: true, 
            category: 'basic' as const 
          },
          { 
            key: 'adventure_name', 
            label: 'Aventura', 
            description: 'Nombre de la aventura obtenido de la tabla "adventures". Campo "name".', 
            selected: true, 
            category: 'basic' as const 
          },
          { 
            key: 'world_name', 
            label: 'Mundo', 
            description: 'Nombre del mundo al que pertenece la aventura. Obtenido de la tabla "worlds" mediante JOIN con adventures.world_id.', 
            selected: true, 
            category: 'basic' as const 
          },
          { 
            key: 'overall_accuracy', 
            label: 'Precisión General (%)', 
            description: 'Porcentaje de respuestas correctas en toda la aventura. Calculado como: (total_respuestas_correctas / total_respuestas) * 100 para todos los intentos.', 
            selected: true, 
            category: 'performance' as const 
          },
          { 
            key: 'completed_attempts', 
            label: 'Intentos Completados', 
            description: 'Número de intentos que el estudiante ha completado exitosamente en esta aventura. Se cuenta donde status = "completed".', 
            selected: true, 
            category: 'performance' as const 
          },
          { 
            key: 'total_attempts', 
            label: 'Total de Intentos', 
            description: 'Número total de intentos realizados en la aventura, incluyendo completados, fallidos y en progreso.', 
            selected: false, 
            category: 'performance' as const 
          },
          { 
            key: 'total_doubloons_earned', 
            label: 'Doblones Ganados', 
            description: 'Total de doblones obtenidos en esta aventura. Suma de todas las recompensas registradas en "student_adventure_doubloons".', 
            selected: true, 
            category: 'performance' as const 
          },
          { 
            key: 'latest_attempt_date', 
            label: 'Último Acceso', 
            description: 'Fecha del último intento realizado en esta aventura. MAX(started_at) de todos los intentos del estudiante.', 
            selected: true, 
            category: 'metadata' as const 
          },
        ];

      case 'challenge-performance':
        return [
          { 
            key: 'student_id', 
            label: 'ID Estudiante', 
            description: 'Identificador único del estudiante en la base de datos (UUID). Se obtiene de la tabla "students".', 
            selected: true, 
            category: 'basic' as const 
          },
          { 
            key: 'student_display_name', 
            label: 'Nombre Estudiante', 
            description: `Nombre completo del estudiante: ${studentDisplayName}. Se obtiene de la tabla "profiles".`, 
            selected: true, 
            category: 'basic' as const 
          },
          { 
            key: 'challenge_name', 
            label: 'Reto', 
            description: 'Nombre del reto/desafío obtenido de la tabla "challenges". Campo "name".', 
            selected: true, 
            category: 'basic' as const 
          },
          { 
            key: 'adventure_name', 
            label: 'Aventura', 
            description: 'Nombre de la aventura a la que pertenece el reto. Obtenido mediante JOIN challenges -> adventures.', 
            selected: true, 
            category: 'basic' as const 
          },
          { 
            key: 'mechanic_type', 
            label: 'Tipo de Mecánica', 
            description: 'Tipo de mecánica del reto (ej: "quiz", "dragdrop", "connect"). Obtenido de la tabla "mechanic_types" mediante challenges.mechanic_type_id.', 
            selected: false, 
            category: 'basic' as const 
          },
          { 
            key: 'best_attempt_score', 
            label: 'Mejor Puntuación', 
            description: 'Mayor puntuación obtenida en este reto específico. MAX(score) de todos los intentos del estudiante para este reto.', 
            selected: true, 
            category: 'performance' as const 
          },
          { 
            key: 'times_attempted', 
            label: 'Total de Intentos', 
            description: 'Número total de veces que el estudiante ha intentado este reto específico. Conteo de intentos únicos.', 
            selected: true, 
            category: 'performance' as const 
          },
          { 
            key: 'accuracy_percentage', 
            label: 'Tasa de Acierto (%)', 
            description: 'Porcentaje de respuestas correctas en este reto. Calculado como: (respuestas_correctas / total_respuestas) * 100 para este reto específico.', 
            selected: true, 
            category: 'performance' as const 
          },
          { 
            key: 'average_response_time', 
            label: 'Tiempo Promedio de Respuesta (seg)', 
            description: 'Tiempo promedio que tarda en responder preguntas en este reto específico. Calculado en segundos.', 
            selected: false, 
            category: 'performance' as const 
          },
          { 
            key: 'last_attempt_date', 
            label: 'Último Intento', 
            description: 'Fecha del último intento realizado en este reto específico. MAX(started_at) para este challenge_id.', 
            selected: false, 
            category: 'metadata' as const 
          },
        ];

      case 'response-patterns':
        return [
          ...baseFields,
          { 
            key: 'overall_accuracy', 
            label: 'Precisión General (%)', 
            description: 'Precisión promedio del estudiante en todo el sistema. Calculado como: (total_respuestas_correctas / total_respuestas) * 100 para todas las actividades.', 
            selected: true, 
            category: 'performance' as const 
          },
          { 
            key: 'total_responses', 
            label: 'Total Respuestas', 
            description: 'Número total de respuestas registradas por el estudiante en toda la plataforma. Conteo de registros en "user_answers".', 
            selected: true, 
            category: 'performance' as const 
          },
          { 
            key: 'average_response_time', 
            label: 'Tiempo Promedio de Respuesta (seg)', 
            description: 'Tiempo promedio que tarda en responder preguntas. AVG(answered_at - attempt.started_at) para todas las respuestas del estudiante.', 
            selected: false, 
            category: 'performance' as const 
          },
          { 
            key: 'most_active_hour', 
            label: 'Hora Más Activa', 
            description: 'Hora del día (0-23) en la que el estudiante es más activo. Calculado usando EXTRACT(HOUR FROM answered_at) y encontrando la moda estadística.', 
            selected: false, 
            category: 'metadata' as const 
          },
          { 
            key: 'preferred_mechanic_type', 
            label: 'Mecánica Preferida', 
            description: 'Tipo de mecánica más utilizada por el estudiante. Se determina contando respuestas por mechanic_type y seleccionando la más frecuente.', 
            selected: true, 
            category: 'response' as const 
          },
        ];

      case 'comparative-analysis':
        return [
          ...baseFields,
          { 
            key: 'student_accuracy', 
            label: 'Precisión del Estudiante (%)', 
            description: 'Precisión individual del estudiante. Calculado como: (respuestas_correctas_estudiante / total_respuestas_estudiante) * 100.', 
            selected: true, 
            category: 'performance' as const 
          },
          { 
            key: 'peer_avg_accuracy', 
            label: 'Promedio de la Clase (%)', 
            description: 'Precisión promedio de todos los estudiantes en el mismo contexto (aula/centro/global). AVG(precisión_individual) de todos los pares.', 
            selected: true, 
            category: 'performance' as const 
          },
          { 
            key: 'student_percentile', 
            label: 'Percentil de Precisión', 
            description: 'Posición percentil del estudiante respecto a sus pares. Calculado ordenando por precisión y determinando posición relativa (0-100).', 
            selected: true, 
            category: 'performance' as const 
          },
          { 
            key: 'total_peers', 
            label: 'Total de Pares', 
            description: 'Total de estudiantes incluidos en el análisis comparativo para el contexto seleccionado (aula/centro/global).', 
            selected: false, 
            category: 'performance' as const 
          },
          { 
            key: 'student_rank', 
            label: 'Posición en Ranking', 
            description: 'Posición ordinal del estudiante en el ranking de su grupo. 1 = mejor, números mayores = posición más baja en el ranking.', 
            selected: false, 
            category: 'metadata' as const 
          },
        ];

      default:
        return baseFields;
    }
  };

  const loadPreviewData = async () => {
    setIsLoadingPreview(true);
    try {
      // Validar que tengamos un studentId válido
      if (!studentId || studentId.trim() === '') {
        console.warn('StudentId is required for preview data');
        setPreviewData([]);
        return;
      }

      let realData: any[] = [];

      switch (activeTab) {
        case 'question-responses':
          const questionResponses = await StudentResponseAnalyticsService.getStudentQuestionResponses({
            studentId,
            adventureId: adventureId === 'all' ? undefined : adventureId,
            challengeId: challengeId === 'all' ? undefined : challengeId
          });
          // Obtener el nombre real del estudiante
          const currentStudentQR = students.find((s: StudentOption) => s.value === studentId);
          const studentDisplayNameQR = currentStudentQR?.label || 'Estudiante Desconocido';
          
          realData = questionResponses.slice(0, 5).map(response => ({
            ...response,
            student_id: studentId,
            student_display_name: studentDisplayNameQR
          }));
          break;

        case 'attempt-analysis':
          const attempts = await StudentResponseAnalyticsService.getStudentAttemptsList(
            studentId,
            adventureId === 'all' ? undefined : adventureId
          );
          // Obtener el nombre real del estudiante
          const currentStudentAttempt = students.find((s: StudentOption) => s.value === studentId);
          const studentDisplayNameAttempt = currentStudentAttempt?.label || 'Estudiante Desconocido';
          
          realData = attempts.slice(0, 5).map(attempt => ({
            ...attempt,
            student_id: studentId,
            student_display_name: studentDisplayNameAttempt
          }));
          console.log('🔍 DEBUG attempt-analysis data:', realData);
          console.log('🔍 First item student_display_name:', realData[0]?.student_display_name);
          console.log('🔍 First item student_username:', realData[0]?.student_username);
          break;

        case 'adventure-progress':
          const adventureProgress = await StudentResponseAnalyticsService.getStudentAdventureProgressDetail(
            studentId,
            adventureId === 'all' ? undefined : adventureId,
            5, // pageSize para preview
            0   // pageOffset
          );
          // Obtener el nombre real del estudiante desde la lista de estudiantes
          const currentStudent = students.find((s: StudentOption) => s.value === studentId);
          const studentDisplayName = currentStudent?.label || 'Estudiante Desconocido';
          
          // Agregar información del estudiante manualmente ya que la función no la incluye
          realData = adventureProgress.map(adventure => ({
            ...adventure,
            student_id: studentId,
            student_display_name: studentDisplayName
          }));
          break;

        case 'challenge-performance':
          const challengePerformance = await StudentResponseAnalyticsService.getStudentChallengePerformance(
            studentId,
            challengeId === 'all' ? undefined : challengeId,
            adventureId === 'all' ? undefined : adventureId,
            undefined, // mechanicFilter
            5, // pageSize para preview
            0  // pageOffset
          );
          // Obtener el nombre real del estudiante
          const currentStudentChallenge = students.find((s: StudentOption) => s.value === studentId);
          const studentDisplayNameChallenge = currentStudentChallenge?.label || 'Estudiante Desconocido';
          
          realData = challengePerformance.map(performance => ({
            ...performance,
            student_id: studentId,
            student_display_name: studentDisplayNameChallenge
          }));
          break;

        case 'response-patterns':
          const patterns = await StudentResponseAnalyticsService.getStudentResponsePatterns(studentId);
          // Obtener el nombre real del estudiante
          const currentStudentPatterns = students.find((s: StudentOption) => s.value === studentId);
          const studentDisplayNamePatterns = currentStudentPatterns?.label || 'Estudiante Desconocido';
          
          realData = patterns ? [{
            ...patterns,
            student_id: studentId,
            student_display_name: studentDisplayNamePatterns
          }] : [];
          break;

        case 'comparative-analysis':
          const comparative = await StudentResponseAnalyticsService.getStudentComparativeAnalysis(
            studentId,
            'classroom',
            adventureId === 'all' ? undefined : adventureId
          );
          
          console.log('🔍 DEBUG comparative-analysis data:', comparative);
          console.log('🔍 Fields available:', comparative ? Object.keys(comparative) : 'no data');
          
          // Obtener el nombre real del estudiante
          const currentStudentComparative = students.find((s: StudentOption) => s.value === studentId);
          const studentDisplayNameComparative = currentStudentComparative?.label || 'Estudiante Desconocido';
          
          // Corregir: La función devuelve un objeto, no un array
          realData = comparative ? [{
            ...comparative,
            student_id: studentId,
            student_display_name: studentDisplayNameComparative
          }] : [];
          
          console.log('🔍 Final realData for comparative:', realData);
          console.log('🔍 First item keys:', realData[0] ? Object.keys(realData[0]) : 'no data');
          break;

        default:
          realData = [];
      }

      setPreviewData(realData);
    } catch (error) {
      console.error('Error loading preview data:', error);
      // En caso de error, mostrar datos simulados como fallback
      const fallbackData = Array(3).fill(null).map((_, index) => ({
        student_id: studentId,
        error_message: `Error cargando datos reales - Item ${index + 1}`,
        fallback_data: true,
      }));
      setPreviewData(fallbackData);
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleFieldToggle = (fieldKey: string) => {
    setExportFields(prev => 
      prev.map(field => 
        field.key === fieldKey 
          ? { ...field, selected: !field.selected }
          : field
      )
    );
  };

  const handleSelectAllInCategory = (category: string, selected: boolean) => {
    setExportFields(prev => 
      prev.map(field => 
        field.category === category 
          ? { ...field, selected }
          : field
      )
    );
  };

  const handleExport = () => {
    const selectedFieldKeys = exportFields
      .filter(field => field.selected)
      .map(field => field.key);
    
    if (selectedFieldKeys.length === 0) {
      toast.error('Selecciona al menos un campo para exportar');
      return;
    }

    onExport(selectedFieldKeys, filename, exportFormat);
  };

  const selectedFields = exportFields.filter(f => f.selected);
  const categories = [...new Set(exportFields.map(f => f.category))];

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'basic': return <Target className="h-4 w-4" />;
      case 'response': return <BookOpen className="h-4 w-4" />;
      case 'performance': return <BarChart3 className="h-4 w-4" />;
      case 'metadata': return <Activity className="h-4 w-4" />;
      default: return <Target className="h-4 w-4" />;
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'basic': return 'Información Básica';
      case 'response': return 'Respuestas';
      case 'performance': return 'Rendimiento';
      case 'metadata': return 'Metadatos';
      default: return 'Otros';
    }
  };

  const getCategoryDescription = (category: string) => {
    switch (category) {
      case 'basic': return 'Datos identificatorios fundamentales como nombres, IDs y contexto educativo (aventuras, retos, etc.).';
      case 'response': return 'Información sobre las respuestas específicas: preguntas, respuestas del usuario, respuestas correctas y patrones de comportamiento.';
      case 'performance': return 'Métricas de rendimiento calculadas: precisión, tiempos, puntuaciones, intentos y estadísticas de progreso.';
      case 'metadata': return 'Información contextual y temporal: fechas, timestamps, posiciones en rankings y datos de seguimiento.';
      default: return 'Otros campos de datos no categorizados.';
    }
  };

  const getTabLabel = (tab: string) => {
    switch (tab) {
      case 'question-responses': return 'Por Pregunta';
      case 'attempt-analysis': return 'Por Intento';
      case 'adventure-progress': return 'Por Aventura';
      case 'challenge-performance': return 'Por Reto';
      case 'response-patterns': return 'Patrones de Respuesta';
      case 'comparative-analysis': return 'Análisis Comparativo';
      default: return 'Análisis';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Exportar {getTabLabel(activeTab)} - Datos Reales
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button 
                    type="button"
                    className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-blue-100 hover:bg-blue-200 transition-colors"
                  >
                    <HelpCircle className="h-4 w-4 text-blue-600" />
                  </button>
                </TooltipTrigger>
                <TooltipContent 
                  className="max-w-md text-sm bg-gray-900 text-white p-4 rounded-lg shadow-lg"
                  side="bottom"
                >
                  <div className="space-y-3">
                    <div className="font-semibold text-blue-200">
                      📊 Sistema de Cálculo de Datos
                    </div>
                    <div className="text-gray-200 leading-relaxed space-y-2">
                      <div><strong>⏱️ Tiempos:</strong> Calculados usando diferencias de timestamps con EXTRACT(EPOCH FROM ...) para precisión en segundos</div>
                      <div><strong>📈 Precisión:</strong> (Respuestas correctas / Total respuestas) × 100</div>
                      <div><strong>🎯 Duraciones:</strong> completed_at - started_at para intentos completos</div>
                      <div><strong>📋 Datos:</strong> Extraídos directamente de PostgreSQL mediante funciones PL/pgSQL</div>
                    </div>
                    <div className="text-xs text-gray-400 border-t border-gray-700 pt-2">
                      💡 Todos los cálculos son en tiempo real desde la base de datos
                    </div>
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </DialogTitle>
          <DialogDescription>
            Selecciona los campos que deseas incluir en la exportación. 
            Los datos corresponden al análisis "{getTabLabel(activeTab)}" con datos reales del sistema.
            {previewData.length > 0 && (
              <span className="block mt-1 text-green-600 font-medium">
                ✓ {previewData.length}+ registros disponibles para exportar
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Configuración del archivo */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Nombre del archivo</label>
              <Input
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                placeholder="nombre_archivo"
                className="flex-1"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Formato de exportación</label>
              <Select
                value={exportFormat}
                onValueChange={(value: 'csv' | 'excel') => setExportFormat(value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar formato" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      <span>CSV (.csv)</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="excel">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="h-4 w-4 text-green-600" />
                      <span>Excel (.xlsx)</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Selección de campos por categoría */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium">Campos a exportar</h3>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 rounded-lg border border-blue-200 cursor-help">
                      <HelpCircle className="h-4 w-4 text-blue-600" />
                      <span className="text-sm text-blue-700 font-medium">Cálculos de Tiempo</span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent 
                    className="max-w-lg text-sm bg-gray-900 text-white p-4 rounded-lg shadow-lg"
                    side="left"
                  >
                    <div className="space-y-3">
                      <div className="font-semibold text-blue-200">
                        ⏱️ Explicación Detallada de Tiempos
                      </div>
                      <div className="text-gray-200 leading-relaxed space-y-2">
                        <div><strong>🎯 Tiempo de Respuesta:</strong> answered_at - attempt.started_at<br/>
                        <span className="text-xs text-gray-400">Tiempo desde inicio del intento hasta responder cada pregunta</span></div>
                        
                        <div><strong>⏱️ Duración del Intento:</strong> completed_at - started_at<br/>
                        <span className="text-xs text-gray-400">Tiempo total que duró un intento completo</span></div>
                        
                        <div><strong>📊 Tiempo Promedio:</strong> AVG(tiempos_individuales)<br/>
                        <span className="text-xs text-gray-400">Promedio estadístico de todos los tiempos</span></div>
                        
                        <div><strong>🔄 Fórmula SQL:</strong> EXTRACT(EPOCH FROM timestamp_diff)<br/>
                        <span className="text-xs text-gray-400">Convierte diferencias de tiempo a segundos enteros</span></div>
                      </div>
                      <div className="text-xs text-gray-400 border-t border-gray-700 pt-2">
                        ℹ️ Los tiempos NULL indican intentos no completados o datos faltantes
                      </div>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            
            {categories.map(category => {
              const categoryFields = exportFields.filter(f => f.category === category);
              const selectedCount = categoryFields.filter(f => f.selected).length;
              const allSelected = selectedCount === categoryFields.length;

              return (
                <Card key={category} className="p-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {getCategoryIcon(category)}
                        <span className="font-medium">{getCategoryLabel(category)}</span>
                        <Badge variant="outline">
                          {selectedCount}/{categoryFields.length}
                        </Badge>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button 
                                type="button"
                                className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
                              >
                                <HelpCircle className="h-3 w-3 text-gray-600" />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent 
                              className="max-w-sm text-sm bg-gray-900 text-white p-3 rounded-lg shadow-lg"
                              side="top"
                            >
                              <div className="space-y-2">
                                <div className="font-semibold text-blue-200">
                                  {getCategoryLabel(category)}
                                </div>
                                <div className="text-gray-200 leading-relaxed">
                                  {getCategoryDescription(category)}
                                </div>
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSelectAllInCategory(category, true)}
                          disabled={allSelected}
                        >
                          Todos
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSelectAllInCategory(category, false)}
                          disabled={selectedCount === 0}
                        >
                          Ninguno
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {categoryFields.map(field => (
                        <div
                          key={field.key}
                          className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer"
                          onClick={() => handleFieldToggle(field.key)}
                        >
                          <Checkbox
                            checked={field.selected}
                            onCheckedChange={() => handleFieldToggle(field.key)}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-sm">{field.label}</span>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button 
                                      type="button"
                                      className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-blue-100 hover:bg-blue-200 transition-colors"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <HelpCircle className="h-3 w-3 text-blue-600" />
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent 
                                    className="max-w-xs text-sm bg-gray-900 text-white p-3 rounded-lg shadow-lg"
                                    side="top"
                                  >
                                    <div className="space-y-2">
                                      <div className="font-semibold text-blue-200">
                                        {field.label}
                                      </div>
                                      <div className="text-gray-200 leading-relaxed">
                                        {field.description}
                                      </div>
                                      <div className="text-xs text-gray-400 border-t border-gray-700 pt-1 mt-2">
                                        💡 Cálculo automático desde la base de datos
                                      </div>
                                    </div>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </div>
                            <div className="text-xs text-muted-foreground line-clamp-2">
                              {field.description.split('.')[0]}...
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Vista previa */}
          {selectedFields.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4" />
                <h3 className="text-lg font-medium">Vista previa</h3>
                <Badge variant="secondary">
                  {selectedFields.length} campos seleccionados
                </Badge>
              </div>
              
              {isLoadingPreview ? (
                <div className="flex items-center justify-center p-8">
                  <RefreshCw className="h-6 w-6 animate-spin" />
                  <span className="ml-2">Cargando datos reales...</span>
                </div>
              ) : previewData.length === 0 ? (
                <div className="flex items-center justify-center p-8 text-muted-foreground">
                  <div className="text-center">
                    <AlertCircle className="h-8 w-8 mx-auto mb-2" />
                    <p>No hay datos disponibles para exportar</p>
                    <p className="text-xs">Verifica los filtros seleccionados</p>
                  </div>
                </div>
              ) : (
                <div className="border rounded-lg overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {selectedFields.map(field => (
                          <TableHead key={field.key} className="whitespace-nowrap">
                            {field.label}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {previewData.slice(0, 3).map((row, index) => (
                        <TableRow key={index}>
                          {selectedFields.map(field => (
                            <TableCell key={field.key} className="whitespace-nowrap">
                              {row[field.key] || 'N/A'}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
              
              <p className="text-xs text-muted-foreground">
                Vista previa de los datos reales que se exportarán. El archivo completo incluirá todos los datos disponibles ({previewData.length > 0 ? `${previewData.length}+ registros` : 'sin datos'}) para el análisis "{getTabLabel(activeTab)}" con los filtros seleccionados.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button 
            onClick={handleExport}
            disabled={selectedFields.length === 0 || loading}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            {loading 
              ? 'Exportando...' 
              : `Exportar ${selectedFields.length} campos (${exportFormat.toUpperCase()})`
            }
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function StudentResponseAnalytics() {
  const [students, setStudents] = useState<StudentOption[]>([])
  const [adventures, setAdventures] = useState<AdventureOption[]>([])
  const [challenges, setChallenges] = useState<ChallengeOption[]>([])
  const [selectedStudent, setSelectedStudent] = useState<string>('')
  const [selectedAdventure, setSelectedAdventure] = useState<string>('all')
  const [selectedChallenge, setSelectedChallenge] = useState<string>('all')
  const [isLoading, setIsLoading] = useState(false)
  const [isSearchingStudents, setIsSearchingStudents] = useState(false)
  const [studentSearchQuery, setStudentSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState('question-responses')
  
  // Estados para exportación
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)
  const [isExporting, setIsExporting] = useState(false)

  // Debounce search query para evitar hacer demasiadas requests
  const debouncedSearchQuery = useDebounce(studentSearchQuery, 500)

  // Load initial data
  useEffect(() => {
    loadInitialStudents()
    loadAdventures()
    loadChallenges()
  }, [])

  // Search students when debounced query changes
  useEffect(() => {
    if (debouncedSearchQuery !== '') {
      searchStudents(debouncedSearchQuery)
    } else {
      loadInitialStudents()
    }
  }, [debouncedSearchQuery])

  // Reload challenges when adventure changes
  useEffect(() => {
    loadChallenges()
  }, [selectedAdventure])

  const loadInitialStudents = async () => {
    try {
      setIsLoading(true)
      const studentsList = await StudentResponseAnalyticsService.getStudentsList()
      
      const studentOptions = studentsList.map(student => ({
        value: student.id,
        label: student.name,
        description: `ID: ${student.id}`
      }))

      setStudents(studentOptions)
    } catch (error) {
      console.error('Error loading students:', error)
      toast.error('Error al cargar la lista de estudiantes')
    } finally {
      setIsLoading(false)
    }
  }

  const searchStudents = async (query: string) => {
    if (!query || query.trim().length < 2) {
      return
    }

    try {
      setIsSearchingStudents(true)
      const searchResults = await StudentResponseAnalyticsService.searchStudents(query, 20)
      
      const studentOptions = searchResults.map(student => ({
        value: student.id,
        label: student.name,
        description: student.description
      }))

      setStudents(studentOptions)
    } catch (error) {
      console.error('Error searching students:', error)
      toast.error('Error al buscar estudiantes')
    } finally {
      setIsSearchingStudents(false)
    }
  }

  const handleStudentSearch = (query: string) => {
    setStudentSearchQuery(query)
  }

  const loadAdventures = async () => {
    try {
      const adventuresList = await StudentResponseAnalyticsService.getAdventuresList()
      
      const adventureOptions = adventuresList.map(adventure => ({
        id: adventure.id,
        name: adventure.name,
        world_name: adventure.world_name
      }))

      setAdventures(adventureOptions)
    } catch (error) {
      console.error('Error loading adventures:', error)
      toast.error('Error al cargar la lista de aventuras')
    }
  }

  const loadChallenges = async () => {
    try {
      const challengesList = await StudentResponseAnalyticsService.getChallengesList(
        selectedAdventure !== 'all' ? selectedAdventure : undefined
      )
      
      const challengeOptions = challengesList.map(challenge => ({
        id: challenge.id,
        name: challenge.name,
        adventure_name: challenge.adventure_name,
        mechanic_type: challenge.mechanic_type
      }))

      setChallenges(challengeOptions)
    } catch (error) {
      console.error('Error loading challenges:', error)
      toast.error('Error al cargar la lista de desafíos')
    }
  }

  const resetFilters = () => {
    setSelectedStudent('')
    setSelectedAdventure('all')
    setSelectedChallenge('all')
  }

  const handleExportClick = () => {
    if (!selectedStudent) {
      toast.error('Selecciona un estudiante antes de exportar');
      return;
    }
    setIsExportModalOpen(true);
  };

  const handleExport = async (selectedFields: string[], filename: string, format: 'csv' | 'excel') => {
    setIsExporting(true);
    
    try {
      // Validar que tengamos un selectedStudent válido
      if (!selectedStudent || selectedStudent.trim() === '') {
        toast.error('Debe seleccionar un estudiante válido para exportar');
        return;
      }

      // Obtener todos los datos reales para el tab activo (no solo preview)
      let exportData: any[] = [];

      switch (activeTab) {
        case 'question-responses':
          const questionResponses = await StudentResponseAnalyticsService.getStudentQuestionResponses({
            studentId: selectedStudent,
            adventureId: selectedAdventure === 'all' ? undefined : selectedAdventure,
            challengeId: selectedChallenge === 'all' ? undefined : selectedChallenge
          });
          // Obtener el nombre real del estudiante
          const currentStudentQRExport = students.find((s: StudentOption) => s.value === selectedStudent);
          const studentDisplayNameQRExport = currentStudentQRExport?.label || 'Estudiante Desconocido';
          
          exportData = questionResponses.map(response => ({
            ...response,
            student_id: selectedStudent,
            student_display_name: studentDisplayNameQRExport
          }));
          break;

        case 'attempt-analysis':
          const attempts = await StudentResponseAnalyticsService.getStudentAttemptsList(
            selectedStudent,
            selectedAdventure === 'all' ? undefined : selectedAdventure
          );
          // Obtener el nombre real del estudiante
          const currentStudentAttemptExport = students.find((s: StudentOption) => s.value === selectedStudent);
          const studentDisplayNameAttemptExport = currentStudentAttemptExport?.label || 'Estudiante Desconocido';
          
          exportData = attempts.map(attempt => ({
            ...attempt,
            student_id: selectedStudent,
            student_display_name: studentDisplayNameAttemptExport
          }));
          break;

        case 'adventure-progress':
          // Para aventuras, obtenemos todas las páginas
          let allAdventures: any[] = [];
          let currentPage = 0;
          const pageSize = 50;
          
          while (true) {
            const adventureProgress = await StudentResponseAnalyticsService.getStudentAdventureProgressDetail(
              selectedStudent,
              selectedAdventure === 'all' ? undefined : selectedAdventure,
              pageSize,
              currentPage * pageSize
            );
            
            if (adventureProgress.length === 0) break;
            allAdventures = [...allAdventures, ...adventureProgress];
            
            if (adventureProgress.length < pageSize) break;
            currentPage++;
          }
          
          // Obtener el nombre real del estudiante desde la lista de estudiantes
          const currentStudent = students.find((s: StudentOption) => s.value === selectedStudent);
          const studentDisplayName = currentStudent?.label || 'Estudiante Desconocido';
          
          // Agregar información del estudiante manualmente ya que la función no la incluye
          exportData = allAdventures.map(adventure => ({
            ...adventure,
            student_id: selectedStudent,
            student_display_name: studentDisplayName
          }));
          break;

        case 'challenge-performance':
          // Para retos, obtenemos todas las páginas
          let allChallenges: any[] = [];
          let challengePage = 0;
          const challengePageSize = 50;
          
          while (true) {
            const challengePerformance = await StudentResponseAnalyticsService.getStudentChallengePerformance(
              selectedStudent,
              selectedChallenge === 'all' ? undefined : selectedChallenge,
              selectedAdventure === 'all' ? undefined : selectedAdventure,
              undefined, // mechanicFilter
              challengePageSize,
              challengePage * challengePageSize
            );
            
            if (challengePerformance.length === 0) break;
            allChallenges = [...allChallenges, ...challengePerformance];
            
            if (challengePerformance.length < challengePageSize) break;
            challengePage++;
          }
          // Obtener el nombre real del estudiante
          const currentStudentChallengeExport = students.find((s: StudentOption) => s.value === selectedStudent);
          const studentDisplayNameChallengeExport = currentStudentChallengeExport?.label || 'Estudiante Desconocido';
          
          exportData = allChallenges.map(challenge => ({
            ...challenge,
            student_id: selectedStudent,
            student_display_name: studentDisplayNameChallengeExport
          }));
          break;

        case 'response-patterns':
          const patterns = await StudentResponseAnalyticsService.getStudentResponsePatterns(selectedStudent);
          // Obtener el nombre real del estudiante
          const currentStudentPatternsExport = students.find((s: StudentOption) => s.value === selectedStudent);
          const studentDisplayNamePatternsExport = currentStudentPatternsExport?.label || 'Estudiante Desconocido';
          
          exportData = patterns ? [{
            ...patterns,
            student_id: selectedStudent,
            student_display_name: studentDisplayNamePatternsExport
          }] : [];
          break;

        case 'comparative-analysis':
          const comparative = await StudentResponseAnalyticsService.getStudentComparativeAnalysis(
            selectedStudent,
            'classroom',
            selectedAdventure === 'all' ? undefined : selectedAdventure
          );
          
          console.log('🔍 EXPORT comparative-analysis data:', comparative);
          console.log('🔍 EXPORT Fields available:', comparative ? Object.keys(comparative) : 'no data');
          
          // Obtener el nombre real del estudiante
          const currentStudentComparativeExport = students.find((s: StudentOption) => s.value === selectedStudent);
          const studentDisplayNameComparativeExport = currentStudentComparativeExport?.label || 'Estudiante Desconocido';
          
          // Corregir: La función devuelve un objeto, no un array
          exportData = comparative ? [{
            ...comparative,
            student_id: selectedStudent,
            student_display_name: studentDisplayNameComparativeExport
          }] : [];
          
          console.log('🔍 EXPORT Final exportData for comparative:', exportData);
          console.log('🔍 EXPORT First item keys:', exportData[0] ? Object.keys(exportData[0]) : 'no data');
          
          // Verificar campos específicos que están mostrando N/A
          if (exportData[0]) {
            console.log('🔍 EXPORT student_accuracy:', exportData[0].student_accuracy);
            console.log('🔍 EXPORT peer_avg_accuracy:', exportData[0].peer_avg_accuracy);
            console.log('🔍 EXPORT student_percentile:', exportData[0].student_percentile);
            console.log('🔍 EXPORT total_peers:', exportData[0].total_peers);
            console.log('🔍 EXPORT student_rank:', exportData[0].student_rank);
          }
          break;

        default:
          exportData = [];
      }

      if (exportData.length === 0) {
        toast.error('No hay datos disponibles para exportar con los filtros seleccionados');
        return;
      }

      if (format === 'csv') {
        const csvContent = generateCSV(exportData, selectedFields);
        downloadCSV(csvContent, `${filename}.csv`);
        toast.success(`Archivo ${filename}.csv descargado exitosamente con ${exportData.length} registros`);
      } else {
        await generateAndDownloadExcel(exportData, selectedFields, filename);
        toast.success(`Archivo ${filename}.xlsx descargado exitosamente con ${exportData.length} registros`);
      }
      
      setIsExportModalOpen(false);
      
    } catch (error) {
      console.error('Error al exportar:', error);
      toast.error('Error al generar el archivo de exportación');
    } finally {
      setIsExporting(false);
    }
  };

  const generateCSV = (data: any[], selectedFields: string[]): string => {
    if (data.length === 0) return '';

    // Crear headers simples desde los nombres de campos
    const headers = selectedFields.map(fieldKey => {
      return fieldKey.split('_').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
      ).join(' ');
    });
    
    // Crear filas de datos
    const rows = data.map(row => {
      return selectedFields.map(field => {
        const value = row[field];
        
        // Formatear valores especiales
        if (value === null || value === undefined) return 'N/A';
        if (typeof value === 'boolean') return value ? 'Sí' : 'No';
        if (typeof value === 'number') {
          // Formatear números con hasta 2 decimales
          return Number.isInteger(value) ? value.toString() : value.toFixed(2);
        }
        if (typeof value === 'object' && value !== null) {
          // Para arrays u objetos, convertir a JSON string
          return JSON.stringify(value);
        }
        
        // Para fechas, formatear apropiadamente
        if (field.includes('_at') || field.includes('date')) {
          try {
            const date = new Date(value);
            return date.toLocaleString('es-ES');
          } catch {
            return String(value);
          }
        }
        
        return String(value);
      });
    });

    // Combinar headers y datos
    const csvRows = [headers, ...rows];
    
    // Convertir a CSV (escapar comillas y comas)
    return csvRows.map(row => 
      row.map(cell => {
        const cellStr = String(cell);
        if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
          return `"${cellStr.replace(/"/g, '""')}"`;
        }
        return cellStr;
      }).join(',')
    ).join('\n');
  };

  const generateAndDownloadExcel = async (data: any[], selectedFields: string[], filename: string) => {
    const headers = selectedFields.map(fieldKey => {
      return fieldKey.split('_').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
      ).join(' ');
    });
    
    const rows = data.map(row => {
      return selectedFields.map(field => {
        const value = row[field];
        if (value === null || value === undefined) return 'N/A';
        if (typeof value === 'boolean') return value ? 'Sí' : 'No';
        if (typeof value === 'object' && value !== null) {
          return JSON.stringify(value);
        }
        return String(value);
      });
    });

    const excelContent = `
      <html>
        <head>
          <meta charset="UTF-8">
          <style>
            table { border-collapse: collapse; width: 100%; }
            th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; font-weight: bold; }
          </style>
        </head>
        <body>
          <table>
            <thead>
              <tr>
                ${headers.map(header => `<th>${header}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${rows.map(row => 
                `<tr>${row.map(cell => `<td>${String(cell)}</td>`).join('')}</tr>`
              ).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;

    const blob = new Blob([excelContent], { 
      type: 'application/vnd.ms-excel;charset=utf-8;' 
    });
    
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `${filename}.xlsx`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  const downloadCSV = (csvContent: string, filename: string) => {
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Análisis de Respuestas de Estudiantes
          </h1>
          <p className="text-gray-600 mt-2">
            Sistema completo de análisis detallado de respuestas, intentos y patrones de comportamiento
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportClick}
            disabled={!selectedStudent}
            className="flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Exportar
          </Button>
          <Badge variant="outline" className="bg-blue-50 text-blue-700">
            <Activity className="w-4 h-4 mr-1" />
            Analytics Avanzado
          </Badge>
        </div>
      </div>

      {/* Global Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Target className="w-5 h-5 mr-2" />
            Filtros Globales
          </CardTitle>
          <CardDescription>
            Selecciona los filtros que se aplicarán a todas las pestañas de análisis
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {/* Student Selection */}
            <div className="space-y-2">
              <Label htmlFor="student-select">Estudiante</Label>
              <SearchSelect
                options={students}
                value={selectedStudent}
                onValueChange={setSelectedStudent}
                placeholder={isLoading ? "Cargando..." : "Buscar estudiante..."}
                searchPlaceholder="Escribe nombre o username..."
                emptyMessage="No se encontraron estudiantes"
                isLoading={isSearchingStudents}
                onSearch={handleStudentSearch}
                disabled={isLoading}
              />
            </div>

            {/* Adventure Filter */}
            <div className="space-y-2">
              <Label htmlFor="adventure-select">Aventura (Opcional)</Label>
              <Select 
                value={selectedAdventure} 
                onValueChange={setSelectedAdventure}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Todas las aventuras" />
                </SelectTrigger>
                <SelectContent>
                  <ScrollArea className="h-[200px]">
                    <SelectItem value="all">Todas las aventuras</SelectItem>
                    {adventures.map(adventure => (
                      <SelectItem key={adventure.id} value={adventure.id}>
                        {adventure.name} ({adventure.world_name})
                      </SelectItem>
                    ))}
                  </ScrollArea>
                </SelectContent>
              </Select>
            </div>

            {/* Challenge Filter */}
            <div className="space-y-2">
              <Label htmlFor="challenge-select">Reto (Opcional)</Label>
              <Select 
                value={selectedChallenge} 
                onValueChange={setSelectedChallenge}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Todos los retos" />
                </SelectTrigger>
                <SelectContent>
                  <ScrollArea className="h-[200px]">
                    <SelectItem value="all">Todos los retos</SelectItem>
                    {challenges.map(challenge => (
                      <SelectItem key={challenge.id} value={challenge.id}>
                        <div className="flex flex-col items-start">
                          <span className="font-medium">{challenge.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {challenge.adventure_name} • {challenge.mechanic_type}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </ScrollArea>
                </SelectContent>
              </Select>
            </div>

            {/* Reset Filters */}
            <div className="flex items-end">
              <Button 
                variant="outline" 
                onClick={resetFilters}
                className="w-full"
              >
                Limpiar Filtros
              </Button>
            </div>
          </div>

          {!selectedStudent && (
            <Alert className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Busca y selecciona un estudiante</strong> para comenzar el análisis. 
                Puedes buscar por nombre, apellido o username. Los filtros de aventura y reto son opcionales.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Analytics Tabs */}
      {selectedStudent && (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="question-responses" className="text-xs">
              <BookOpen className="w-4 h-4 mr-1" />
              Por Pregunta
            </TabsTrigger>
            <TabsTrigger value="attempt-analysis" className="text-xs">
              <Target className="w-4 h-4 mr-1" />
              Por Intento
            </TabsTrigger>
            <TabsTrigger value="adventure-progress" className="text-xs">
              <TrendingUp className="w-4 h-4 mr-1" />
              Por Aventura
            </TabsTrigger>
            <TabsTrigger value="challenge-performance" className="text-xs">
              <BarChart3 className="w-4 h-4 mr-1" />
              Por Reto
            </TabsTrigger>
            <TabsTrigger value="response-patterns" className="text-xs">
              <Activity className="w-4 h-4 mr-1" />
              Patrones
            </TabsTrigger>
            <TabsTrigger value="comparative-analysis" className="text-xs">
              <Users className="w-4 h-4 mr-1" />
              Comparativo
            </TabsTrigger>
          </TabsList>

          <TabsContent value="question-responses" className="mt-6">
            <StudentQuestionResponsesTab
              studentId={selectedStudent}
              adventureId={selectedAdventure === 'all' ? undefined : selectedAdventure}
              challengeId={selectedChallenge === 'all' ? undefined : selectedChallenge}
            />
          </TabsContent>

          <TabsContent value="attempt-analysis" className="mt-6">
            <StudentAttemptAnalysisTab
              studentId={selectedStudent}
              adventureId={selectedAdventure === 'all' ? undefined : selectedAdventure}
            />
          </TabsContent>

          <TabsContent value="adventure-progress" className="mt-6">
            <StudentAdventureProgressTab
              studentId={selectedStudent}
              adventureId={selectedAdventure === 'all' ? undefined : selectedAdventure}
            />
          </TabsContent>

          <TabsContent value="challenge-performance" className="mt-6">
            <StudentChallengePerformanceTab
              studentId={selectedStudent}
              challengeId={selectedChallenge === 'all' ? undefined : selectedChallenge}
              adventureId={selectedAdventure === 'all' ? undefined : selectedAdventure}
            />
          </TabsContent>

          <TabsContent value="response-patterns" className="mt-6">
            <StudentResponsePatternsTab
              studentId={selectedStudent}
            />
          </TabsContent>

          <TabsContent value="comparative-analysis" className="mt-6">
            <StudentComparativeAnalysisTab
              studentId={selectedStudent}
            />
          </TabsContent>
        </Tabs>
      )}

      {/* Modal de exportación */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        activeTab={activeTab}
        studentId={selectedStudent}
        adventureId={selectedAdventure === 'all' ? undefined : selectedAdventure}
        challengeId={selectedChallenge === 'all' ? undefined : selectedChallenge}
        onExport={handleExport}
        loading={isExporting}
        students={students}
      />
    </div>
  )
}

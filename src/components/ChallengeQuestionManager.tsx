import React, { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { gameContentService } from '@/services/game-content.service'
import { Challenge, ChallengeQuestion } from '@/types/game-content'
import { useToast } from '@/hooks/use-toast'
import { ChallengeQuestionDialog } from './ChallengeQuestionDialog'

interface ChallengeQuestionManagerProps {
  challengeId: string
  challenge?: Challenge // Agregamos el challenge completo para validaciones
}

export const ChallengeQuestionManager: React.FC<ChallengeQuestionManagerProps> = ({
  challengeId,
  challenge
}) => {
  const [questions, setQuestions] = useState<ChallengeQuestion[]>([])
  const [filteredQuestions, setFilteredQuestions] = useState<ChallengeQuestion[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [questionTypeFilter, setQuestionTypeFilter] = useState<string>('all')
  const [selectedQuestion, setSelectedQuestion] = useState<ChallengeQuestion | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    loadQuestions()
  }, [challengeId])

  useEffect(() => {
    filterQuestions()
  }, [questions, searchTerm, questionTypeFilter])

  const loadQuestions = async () => {
    setLoading(true)
    try {
      const result = await gameContentService.getChallengeQuestions(challengeId)
      if (result.error) {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive"
        })
      } else {
        setQuestions(result.data || [])
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al cargar las preguntas",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }
  const filterQuestions = () => {
    let filtered = questions

    if (searchTerm) {
      filtered = filtered.filter(question =>
        question.question.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    if (questionTypeFilter !== 'all') {
      filtered = filtered.filter(question => question.question_type === questionTypeFilter)
    }

    setFilteredQuestions(filtered)
  }
  const handleEdit = (question: ChallengeQuestion) => {
    setSelectedQuestion(question)
    setIsDialogOpen(true)
  }

  const handleCreate = () => {
    // Validación preventiva para mecánicas que no soportan preguntas
    if (challenge?.mechanic_type?.supports_questions === false) {
      toast({
        title: '🚫 Esta mecánica no soporta preguntas',
        description: `La mecánica "${challenge.mechanic_type.name}" no está diseñada para tener preguntas. Para agregar preguntas, cambia a una mecánica que las soporte (Quiz, Reflection, etc.).`,
        variant: 'destructive',
      })
      return
    }
    
    setSelectedQuestion(null)
    setIsDialogOpen(true)
  }

  const handleDelete = async (questionId: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar esta pregunta?')) {
      return
    }

    try {
      const result = await gameContentService.deleteChallengeQuestion(questionId)
      if (result.error) {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive"
        })
      } else {
        toast({
          title: "Éxito",
          description: "Pregunta eliminada correctamente"
        })
        loadQuestions()
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al eliminar la pregunta",
        variant: "destructive"
      })
    }
  }

  const handleDialogSuccess = () => {
    setIsDialogOpen(false)
    setSelectedQuestion(null)
    loadQuestions()
    toast({
      title: "Éxito",
      description: selectedQuestion ? "Pregunta actualizada correctamente" : "Pregunta creada correctamente"
    })
  }

  const getQuestionTypeBadge = (type: string) => {
    const typeLabels: Record<string, string> = {
      'multiple_choice': 'Opción Múltiple',
      'drag_drop': 'Arrastrar y Soltar',
      'open_text': 'Texto Abierto',
      'point_click': 'Punto y Click'
    }

    const typeColors: Record<string, string> = {
      'multiple_choice': 'bg-blue-100 text-blue-800',
      'drag_drop': 'bg-green-100 text-green-800',
      'open_text': 'bg-yellow-100 text-yellow-800',
      'point_click': 'bg-purple-100 text-purple-800'
    }

    return (
      <Badge className={typeColors[type] || 'bg-gray-100 text-gray-800'}>
        {typeLabels[type] || type}
      </Badge>
    )
  }

  return (
    <div className="space-y-4">      {/* Mensaje informativo para mecánicas que no soportan preguntas */}
      {challenge?.mechanic_type?.supports_questions === false && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-2 text-amber-700">
            <span className="text-lg">ℹ️</span>
            <h3 className="font-semibold">Esta mecánica no requiere preguntas</h3>
          </div>
          <div className="text-sm text-amber-700 space-y-2">
            <p>La mecánica "{challenge.mechanic_type.name}" está configurada para funcionar sin preguntas interactivas.</p>
            <div className="bg-white/60 rounded p-2 mt-3">
              <p className="text-xs font-medium text-amber-800">
                💡 El contenido se configura en el campo "Instrucciones" del reto.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header con filtros */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-2 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Buscar preguntas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={questionTypeFilter} onValueChange={setQuestionTypeFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Tipo de pregunta" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los tipos</SelectItem>
              <SelectItem value="multiple_choice">Opción Múltiple</SelectItem>
              <SelectItem value="drag_drop">Arrastrar y Soltar</SelectItem>
              <SelectItem value="open_text">Texto Abierto</SelectItem>
              <SelectItem value="point_click">Punto y Click</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Nueva Pregunta
        </Button>
      </div>

      {/* Tabla de preguntas */}
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Pregunta</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Requerida</TableHead>
              <TableHead>Orden</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8">
                  Cargando preguntas...
                </TableCell>
              </TableRow>
            ) : filteredQuestions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                  No se encontraron preguntas
                </TableCell>
              </TableRow>
            ) : (
              filteredQuestions.map((question) => (
                <TableRow key={question.id}>
                  <TableCell className="font-medium max-w-xs">
                    <div className="truncate" title={question.question}>
                      {question.question}
                    </div>
                  </TableCell>
                  <TableCell>
                    {getQuestionTypeBadge(question.question_type)}
                  </TableCell>
                  <TableCell>
                    {question.required ? 'Obligatoria' : 'Opcional'}
                  </TableCell>
                  <TableCell>
                    {question.order_num}
                  </TableCell>
                  <TableCell>
                    <Badge variant="default">
                      Activa
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(question)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(question.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Dialog para crear/editar preguntas */}
      <ChallengeQuestionDialog
        question={selectedQuestion}
        challengeId={challengeId}
        challenge={challenge}
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onSuccess={handleDialogSuccess}
      />
    </div>
  )
}

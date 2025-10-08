import { useState, useEffect, useMemo } from 'react'
import { Search, FileText, Plus, Edit, Trash2, Filter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/contexts/AuthContext'
import { gameContentService } from '@/services/game-content.service'
import { 
  Challenge, 
  Adventure, 
  ChallengeQuestion 
} from '@/types/game-content'
import { ChallengeQuestionDialog } from '@/components/ChallengeQuestionDialog'

export default function QuestionsManagementPage() {
  const { toast } = useToast()
  const { profile } = useAuth()
  
  // Estados principales
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [adventures, setAdventures] = useState<Adventure[]>([])
  const [questions, setQuestions] = useState<ChallengeQuestion[]>([])
  const [filteredQuestions, setFilteredQuestions] = useState<ChallengeQuestion[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(null)
  const [selectedQuestion, setSelectedQuestion] = useState<ChallengeQuestion | null>(null)
  const [isQuestionDialogOpen, setIsQuestionDialogOpen] = useState(false)
  
  // Estados para filtros
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedAdventure, setSelectedAdventure] = useState<string>('all')
  const [selectedChallengeFilter, setSelectedChallengeFilter] = useState<string>('all')
  const [selectedQuestionType, setSelectedQuestionType] = useState<string>('all')

  // Verificar permisos del usuario
  const canEdit = profile?.role === 'superadmin'
  const canView = ['superadmin', 'admin', 'student'].includes(profile?.role || '')

  // Cargar datos iniciales
  useEffect(() => {
    if (canView) {
      loadInitialData()
    }
  }, [canView])

  // Filtrar preguntas cuando cambien los filtros
  useEffect(() => {
    filterQuestions()
  }, [questions, searchTerm, selectedChallengeFilter, selectedQuestionType])

  const loadInitialData = async () => {
    try {
      setLoading(true)
      
      // Cargar aventuras y retos
      const [adventuresResult, challengesResult] = await Promise.all([
        gameContentService.getAllAdventures(),
        gameContentService.getAllChallenges()
      ])

      if (adventuresResult.error) {
        toast({
          title: 'Error',
          description: adventuresResult.error,
          variant: 'destructive',
        })
      } else {
        setAdventures(adventuresResult.data || [])
      }

      if (challengesResult.error) {
        toast({
          title: 'Error',
          description: challengesResult.error,
          variant: 'destructive',
        })
      } else {
        setChallenges(challengesResult.data || [])
      }

    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error al cargar los datos',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  // Cargar preguntas por reto
  const loadQuestionsByChallenge = async (challengeId: string) => {
    try {
      setLoading(true)
      const result = await gameContentService.getChallengeQuestions(challengeId)
      
      if (result.error) {
        toast({
          title: 'Error',
          description: result.error,
          variant: 'destructive',
        })
        setQuestions([])
      } else {
        setQuestions(result.data || [])
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error al cargar las preguntas',
        variant: 'destructive',
      })
      setQuestions([])
    } finally {
      setLoading(false)
    }
  }

  // Filtrar preguntas
  const filterQuestions = () => {
    let filtered = questions

    if (searchTerm) {
      filtered = filtered.filter(question =>
        question.question.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    if (selectedQuestionType !== 'all') {
      filtered = filtered.filter(question => question.question_type === selectedQuestionType)
    }

    setFilteredQuestions(filtered)
  }

  // Filtrar retos por aventura
  const filteredChallenges = useMemo(() => {
    if (selectedAdventure === 'all') {
      return challenges
    }
    return challenges.filter(challenge => challenge.adventure_id === selectedAdventure)
  }, [challenges, selectedAdventure])

  // Handlers
  const handleAdventureChange = (adventureId: string) => {
    setSelectedAdventure(adventureId)
    setSelectedChallengeFilter('all')
    setSelectedChallenge(null)
    setQuestions([])
    setFilteredQuestions([])
  }

  const handleChallengeChange = async (challengeId: string) => {
    setSelectedChallengeFilter(challengeId)
    
    if (challengeId === 'all') {
      setSelectedChallenge(null)
      setQuestions([])
      setFilteredQuestions([])
      return
    }

    const challenge = challenges.find(c => c.id === challengeId)
    if (challenge) {
      setSelectedChallenge(challenge)
      await loadQuestionsByChallenge(challengeId)
    }
  }
  const handleCreateQuestion = () => {
    if (!selectedChallenge) {
      toast({
        title: 'Error',
        description: 'Debes seleccionar un reto para crear una pregunta',
        variant: 'destructive',
      })
      return
    }

    // Validación preventiva para mecánicas que no soportan preguntas
    if (selectedChallenge.mechanic_type?.supports_questions === false) {
      toast({
        title: '🚫 Esta mecánica no soporta preguntas',
        description: `La mecánica "${selectedChallenge.mechanic_type.name}" no está diseñada para tener preguntas. Para agregar preguntas, cambia a una mecánica que las soporte.`,
        variant: 'destructive',
      })
      return
    }

    setSelectedQuestion(null)
    setIsQuestionDialogOpen(true)
  }

  const handleEditQuestion = (question: ChallengeQuestion) => {
    setSelectedQuestion(question)
    setIsQuestionDialogOpen(true)
  }

  const handleDeleteQuestion = async (questionId: string) => {
    if (!canEdit) return

    if (!confirm('¿Estás seguro de que quieres eliminar esta pregunta?')) {
      return
    }

    try {
      const result = await gameContentService.deleteChallengeQuestion(questionId)
      if (result.error) {
        toast({
          title: 'Error',
          description: result.error,
          variant: 'destructive',
        })
      } else {
        toast({
          title: 'Éxito',
          description: 'Pregunta eliminada correctamente',
        })
        if (selectedChallenge) {
          await loadQuestionsByChallenge(selectedChallenge.id)
        }
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error al eliminar la pregunta',
        variant: 'destructive',
      })
    }
  }

  const handleQuestionSuccess = async () => {
    setIsQuestionDialogOpen(false)
    setSelectedQuestion(null)
    
    if (selectedChallenge) {
      await loadQuestionsByChallenge(selectedChallenge.id)
    }
    
    toast({
      title: 'Éxito',
      description: selectedQuestion ? 'Pregunta actualizada correctamente' : 'Pregunta creada correctamente',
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

  const clearFilters = () => {
    setSearchTerm('')
    setSelectedQuestionType('all')
  }

  if (!canView) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gestión de Preguntas</h1>
          <p className="text-muted-foreground">
            Administra las preguntas y cuestionarios del juego
          </p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-muted-foreground">
              <p>No tienes permisos para ver esta página.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (loading && questions.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gestión de Preguntas</h1>
        </div>
        <div className="text-center">Cargando...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gestión de Preguntas</h1>
          <p className="text-muted-foreground">
            Administra las preguntas y cuestionarios del juego
          </p>
        </div>
        {canEdit && selectedChallenge && (
          <Button onClick={handleCreateQuestion} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Nueva Pregunta
          </Button>
        )}
      </div>

      {/* Filtros principales */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtros de Selección
          </CardTitle>
          <CardDescription>
            Selecciona una aventura y un reto para ver y gestionar sus preguntas
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Aventura</label>
              <Select value={selectedAdventure} onValueChange={handleAdventureChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona una aventura" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las aventuras</SelectItem>
                  {adventures.map((adventure) => (
                    <SelectItem key={adventure.id} value={adventure.id}>
                      {adventure.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Reto</label>
              <Select value={selectedChallengeFilter} onValueChange={handleChallengeChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un reto" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Selecciona un reto</SelectItem>
                  {filteredChallenges.map((challenge) => (
                    <SelectItem key={challenge.id} value={challenge.id}>
                      {challenge.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {selectedChallenge && (
            <div className="p-4 bg-muted rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="h-4 w-4" />
                <span className="font-medium">Reto seleccionado:</span>
              </div>
              <p className="text-sm text-muted-foreground">
                <strong>{selectedChallenge.name}</strong>
                {selectedChallenge.instructions && ` - ${selectedChallenge.instructions}`}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabla de preguntas */}
      {selectedChallenge ? (
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Preguntas del Reto</CardTitle>
                <CardDescription>
                  {questions.length === 0 
                    ? 'No hay preguntas para este reto' 
                    : `${filteredQuestions.length} de ${questions.length} preguntas`
                  }
                </CardDescription>
              </div>
            </div>
            
            {/* Filtros de tabla */}
            {questions.length > 0 && (
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Buscar preguntas..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={selectedQuestionType} onValueChange={setSelectedQuestionType}>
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
                
                {(searchTerm || selectedQuestionType !== 'all') && (
                  <Button variant="outline" onClick={clearFilters}>
                    Limpiar filtros
                  </Button>
                )}
              </div>
            )}
          </CardHeader>
          <CardContent>
            {questions.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <p className="text-muted-foreground mb-4">
                  Este reto aún no tiene preguntas
                </p>
                {canEdit && (
                  <Button onClick={handleCreateQuestion}>
                    Crear primera pregunta
                  </Button>
                )}
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Pregunta</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Requerida</TableHead>
                      <TableHead>Orden</TableHead>
                      <TableHead>Estado</TableHead>
                      {canEdit && <TableHead className="text-right">Acciones</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={canEdit ? 6 : 5} className="text-center py-8">
                          Cargando preguntas...
                        </TableCell>
                      </TableRow>
                    ) : filteredQuestions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={canEdit ? 6 : 5} className="text-center py-8 text-gray-500">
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
                            <Badge variant={question.required ? 'default' : 'secondary'}>
                              {question.required ? 'Obligatoria' : 'Opcional'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {question.order_num}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="default">
                              Activa
                            </Badge>
                          </TableCell>
                          {canEdit && (
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEditQuestion(question)}
                                  title="Editar pregunta"
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeleteQuestion(question.id)}
                                  className="text-red-600 hover:text-red-700"
                                  title="Eliminar pregunta"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          )}
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-muted-foreground">
              <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-lg font-medium mb-2">Selecciona un reto</p>
              <p>
                Para ver y gestionar preguntas, primero selecciona una aventura y luego un reto específico.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dialog para crear/editar preguntas */}
      {selectedChallenge && (
        <ChallengeQuestionDialog
          question={selectedQuestion}
          challengeId={selectedChallenge.id}
          isOpen={isQuestionDialogOpen}
          onClose={() => setIsQuestionDialogOpen(false)}
          onSuccess={handleQuestionSuccess}
        />
      )}
    </div>
  )
}

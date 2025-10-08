import { useState, useEffect, useMemo } from 'react'
import { HelpCircle, Eye, Search, Filter, Globe, Target } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { gameContentService } from '@/services/game-content.service'
import { 
  ChallengeQuestion,
  Challenge, 
  Adventure
} from '@/types/game-content'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAuth } from '@/contexts/AuthContext'

export default function AdminQuestionsPage() {
  const { toast } = useToast()
  const { profile, isLoading } = useAuth()
  
  // Estados principales
  const [questions, setQuestions] = useState<ChallengeQuestion[]>([])
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [adventures, setAdventures] = useState<Adventure[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedChallenge, setSelectedChallenge] = useState<string>('')
  
  // Estados para filtros
  const [selectedAdventure, setSelectedAdventure] = useState<string>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [questionTypeFilter, setQuestionTypeFilter] = useState<string>('all')

  // Verificar permisos - admin solo puede ver
  const userRole = profile?.role
  const canView = userRole === 'superadmin' || userRole === 'admin'

  useEffect(() => {
    if (!canView) {
      toast({
        title: 'Error',
        description: 'No tienes permisos para ver esta página',
        variant: 'destructive',
      })
      return
    }
    loadInitialData()
  }, [canView])

  useEffect(() => {
    if (selectedChallenge) {
      loadQuestionsByChallenge(selectedChallenge)
    } else {
      setQuestions([])
    }
  }, [selectedChallenge])

  const loadInitialData = async () => {
    try {
      setLoading(true)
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

  // Filtrar retos por aventura
  const filteredChallenges = useMemo(() => {
    if (selectedAdventure === 'all') {
      return challenges
    }
    return challenges.filter(challenge => challenge.adventure_id === selectedAdventure)
  }, [challenges, selectedAdventure])

  // Filtrar preguntas por búsqueda y tipo
  const filteredQuestions = useMemo(() => {
    let filtered = questions

    if (questionTypeFilter !== 'all') {
      filtered = filtered.filter(q => q.question_type === questionTypeFilter)
    }

    if (searchTerm) {
      filtered = filtered.filter(q =>
        q.question?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    return filtered
  }, [questions, searchTerm, questionTypeFilter])

  // Funciones auxiliares
  const getAdventureName = (adventureId: string) => {
    const adventure = adventures.find(a => a.id === adventureId)
    return adventure?.name || 'Aventura desconocida'
  }

  const getChallengeName = (challengeId: string) => {
    const challenge = challenges.find(c => c.id === challengeId)
    return challenge?.name || 'Reto desconocido'
  }

  const handleAdventureChange = (adventureId: string) => {
    setSelectedAdventure(adventureId)
    setSelectedChallenge('')
    setQuestions([])
  }

  const handleChallengeChange = (challengeId: string) => {
    setSelectedChallenge(challengeId)
  }

  const getQuestionTypes = () => {
    const types = Array.from(new Set(questions.map(q => q.question_type).filter(Boolean)))
    return types
  }

  const getCorrectAnswersCount = (_: ChallengeQuestion) => {
    // Para este admin simplificado, no tenemos acceso directo a answer_options
    // Se podría implementar una llamada separada si fuera necesario
    return 0
  }

  if (!canView) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center text-red-600">
              <h2 className="text-xl font-semibold mb-2">Acceso Denegado</h2>
              <p>No tienes permisos para acceder a esta página.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (isLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <p>Cargando...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <HelpCircle className="h-8 w-8" />
            Gestión de Preguntas
          </h1>
          <p className="text-muted-foreground">
            Visualiza las preguntas y respuestas que evalúan el conocimiento en cada reto (solo lectura)
          </p>
          {selectedAdventure !== 'all' && selectedChallenge && (
            <div className="mt-2 flex items-center gap-2 text-sm">
              <Badge variant="outline" className="text-blue-600">
                {getAdventureName(selectedChallenge)}
              </Badge>
              <span className="text-muted-foreground">→</span>
              <Badge variant="outline" className="text-green-600">
                {getChallengeName(selectedChallenge)}
              </Badge>
            </div>
          )}
        </div>
      </div>

      {/* Info de permisos */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center gap-2 text-blue-800">
          <Eye className="h-4 w-4" />
          <span className="text-sm font-medium">
            Modo de solo lectura: Puedes visualizar el contenido pero no modificarlo
          </span>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtros de Selección
          </CardTitle>
          <CardDescription>
            Selecciona una aventura y reto para ver sus preguntas
          </CardDescription>
        </CardHeader>
        <CardContent>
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
              <Select 
                value={selectedChallenge} 
                onValueChange={handleChallengeChange}
                disabled={selectedAdventure === 'all'}
              >
                <SelectTrigger>
                  <SelectValue placeholder={
                    selectedAdventure === 'all' 
                      ? 'Primero selecciona una aventura' 
                      : 'Selecciona un reto'
                  } />
                </SelectTrigger>
                <SelectContent>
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
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Tipo de Pregunta</label>
                <Select value={questionTypeFilter} onValueChange={setQuestionTypeFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filtrar por tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los tipos</SelectItem>
                    {getQuestionTypes().map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Búsqueda</label>
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar preguntas..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Contenido de preguntas */}
      {!selectedChallenge ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-muted-foreground">
              <HelpCircle className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium mb-2">Selecciona un reto</h3>
              <p>
                Para ver las preguntas, primero debes seleccionar una aventura específica 
                y luego un reto. Las preguntas están organizadas por retos para evaluar 
                el conocimiento específico de cada actividad.
              </p>
              {selectedAdventure === 'all' && (
                <p className="mt-2 text-sm">
                  📍 <strong>Paso 1:</strong> Selecciona una aventura en los filtros de arriba
                </p>
              )}
              {selectedAdventure !== 'all' && !selectedChallenge && (
                <p className="mt-2 text-sm">
                  📍 <strong>Paso 2:</strong> Ahora selecciona un reto específico
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Preguntas del Reto</CardTitle>
            <CardDescription>
              {filteredQuestions.length} pregunta(s) encontrada(s)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Cargando preguntas...</div>
            ) : filteredQuestions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <HelpCircle className="h-12 w-12 mx-auto mb-4" />
                <p>No hay preguntas para este reto</p>
              </div>
            ) : (
              <div className="space-y-6">
                {filteredQuestions.map((question, index) => (
                  <Card key={question.id} className="border-l-4 border-l-blue-500">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center text-sm font-bold">
                              {index + 1}
                            </span>
                            Pregunta
                          </CardTitle>
                          <div className="flex items-center gap-2 mt-2">
                            {question.question_type && (
                              <Badge variant="outline">
                                {question.question_type}
                              </Badge>
                            )}
                            <Badge variant={getCorrectAnswersCount(question) > 0 ? "default" : "secondary"}>
                              {getCorrectAnswersCount(question)} respuesta(s) correcta(s)
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {/* Texto de la pregunta */}
                        <div className="p-4 bg-blue-50 rounded-lg border">
                          <p className="font-medium text-blue-900">
                            {question.question || 'Sin texto de pregunta'}
                          </p>
                        </div>

                        {/* Información de configuración */}
                        <div className="space-y-2">
                          <div className="text-sm">
                            <span className="font-medium text-muted-foreground">Tipo: </span>
                            <Badge variant="outline">{question.question_type}</Badge>
                          </div>
                          <div className="text-sm">
                            <span className="font-medium text-muted-foreground">Orden: </span>
                            <span>{question.order_num}</span>
                          </div>
                          <div className="text-sm">
                            <span className="font-medium text-muted-foreground">Requerida: </span>
                            <Badge variant={question.required ? "default" : "secondary"}>
                              {question.required ? 'Sí' : 'No'}
                            </Badge>
                          </div>
                          {question.configuration && (
                            <div className="text-sm">
                              <span className="font-medium text-muted-foreground">Configuración: </span>
                              <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                                {JSON.stringify(question.configuration)}
                              </code>
                            </div>
                          )}
                        </div>

                        <div className="pt-2 border-t text-xs text-muted-foreground">
                          Creado: {new Date(question.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Estadísticas */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Preguntas</CardTitle>
            <HelpCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{questions.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aventuras</CardTitle>
            <Globe className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{adventures.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Retos</CardTitle>
            <Target className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{challenges.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tipos de Pregunta</CardTitle>
            <HelpCircle className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {getQuestionTypes().length}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

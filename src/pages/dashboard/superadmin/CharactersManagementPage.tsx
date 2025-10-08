import { useState, useEffect, useMemo } from 'react'
import { 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  Filter, 
  Users, 
  Eye,
  Palette,
  Calendar,
  Layout,
  Grid,
  List,
  User,
  Crown,
  Zap,
  Star,
  Award
} from 'lucide-react'
import CharacterAvatar from '../../../components/CharacterAvatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/contexts/AuthContext'
import { gameContentService } from '@/services/game-content.service'
import { hasCharacterAvatar } from '@/utils/character-helpers'
import { Character } from '@/types/game-content'
import { CharacterDialog } from '@/components/CharacterDialog'

// Componente para tarjeta de personaje
interface CharacterCardProps {
  character: Character
  viewMode: 'cards' | 'grid' | 'list'
  canEdit: boolean
  onEdit: () => void
  onDelete: () => void
}

const CharacterCard: React.FC<CharacterCardProps> = ({ 
  character, 
  viewMode, 
  canEdit,
  onEdit,
  onDelete
}) => {  const getCharacterCompletionLevel = (character: Character) => {
    let score = 0
    if (character.name) score += 20
    if (character.description) score += 20
    if (character.text_color) score += 20
    if (character.expressions && character.expressions.length > 0) score += 40
    return score
  }

  const getCompletionBadge = (character: Character) => {
    const score = getCharacterCompletionLevel(character)
    const expressionCount = character.expressions?.length || 0
    
    if (score === 100 && expressionCount >= 3) return { label: 'Completo', color: 'bg-green-100 text-green-800', icon: Crown }
    if (score >= 80) return { label: 'Casi listo', color: 'bg-blue-100 text-blue-800', icon: Star }
    if (score >= 60) return { label: 'En progreso', color: 'bg-yellow-100 text-yellow-800', icon: Zap }
    return { label: 'Básico', color: 'bg-gray-100 text-gray-800', icon: User }
  }

  const getExpressionEmojis = (character: Character) => {
    const expressions = character.expressions || []
    const emojiMap: Record<string, string> = {
      'neutral': '😐',
      'sonriente': '😊',
      'desafiante': '😤',
      'preocupada': '😟',
      'pensativa': '🤔',
      'enojada': '😡',
      'sorprendida': '😲',
      'triste': '😢',
      'determinada': '💪',
      'feliz': '😄',
      'confundida': '😕',
      'orgullosa': '😌'
    }
    
    return expressions.map(exp => emojiMap[exp.emotion] || '😐').slice(0, 6)
  }

  const completionBadge = getCompletionBadge(character)
  const CompletionIcon = completionBadge.icon
  if (viewMode === 'list') {
    return (
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4 flex-1">
            <div className="flex-shrink-0">
              <CharacterAvatar character={character} size="w-12 h-12" objectPosition="object-top" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 
                  className="font-semibold truncate"
                  style={{ color: character.text_color || 'inherit' }}
                >
                  {character.name}
                </h3>
                <Badge className={`${completionBadge.color} text-xs`}>
                  <CompletionIcon className="h-3 w-3 mr-1" />
                  {completionBadge.label}
                </Badge>
                {character.expressions && character.expressions.length > 0 && (
                  <Badge variant="outline" className="text-xs">
                    🎭 {character.expressions.length}
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground truncate">
                {character.description || 'Sin descripción'}
              </p>
              {character.expressions && character.expressions.length > 0 && (
                <div className="flex items-center gap-1 mt-1">
                  {getExpressionEmojis(character).slice(0, 4).map((emoji, index) => (
                    <span key={index} className="text-sm" title={character.expressions?.[index]?.emotion}>
                      {emoji}
                    </span>
                  ))}
                  {character.expressions.length > 4 && (
                    <span className="text-xs text-muted-foreground">+{character.expressions.length - 4}</span>
                  )}
                </div>
              )}
            </div>
          </div>
          {canEdit && (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={onEdit}>
                <Edit className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={onDelete} className="text-red-600 hover:text-red-700">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </Card>
    )
  }

  if (viewMode === 'grid') {
    return (
      <Card className="group hover:shadow-lg transition-shadow duration-200">
        <CardContent className="p-4">
          <div className="flex flex-col items-center text-center">
            <CharacterAvatar character={character} size="w-16 h-16" className="mb-3" objectPosition="object-top" />
            <h3 
              className="font-semibold text-sm mb-2 truncate w-full"
              style={{ color: character.text_color || 'inherit' }}
            >
              {character.name}
            </h3>
            <div className="flex flex-col items-center gap-2 mb-2">
              <Badge className={`${completionBadge.color} text-xs`}>
                <CompletionIcon className="h-3 w-3 mr-1" />
                {completionBadge.label}
              </Badge>
              {character.expressions && character.expressions.length > 0 && (
                <div className="flex items-center gap-1">
                  {getExpressionEmojis(character).slice(0, 3).map((emoji, index) => (
                    <span key={index} className="text-sm" title={character.expressions?.[index]?.emotion}>
                      {emoji}
                    </span>
                  ))}
                  {character.expressions.length > 3 && (
                    <span className="text-xs text-muted-foreground">+{character.expressions.length - 3}</span>
                  )}
                </div>
              )}
            </div>
            {canEdit && (
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="ghost" size="sm" onClick={onEdit}>
                  <Edit className="h-3 w-3" />
                </Button>
                <Button variant="ghost" size="sm" onClick={onDelete} className="text-red-600 hover:text-red-700">
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    )
  }
  // Default: cards view
  return (
    <Card className="group hover:shadow-lg transition-shadow duration-200">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <CharacterAvatar character={character} size="w-12 h-12" objectPosition="object-top" />
            <div>
              <CardTitle 
                className="text-lg"
                style={{ color: character.text_color || 'inherit' }}
              >
                {character.name}
              </CardTitle>
              <Badge className={`${completionBadge.color} text-xs mt-1`}>
                <CompletionIcon className="h-3 w-3 mr-1" />
                {completionBadge.label}
              </Badge>
            </div>
          </div>
          {canEdit && (
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button variant="ghost" size="sm" onClick={onEdit}>
                <Edit className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={onDelete} className="text-red-600 hover:text-red-700">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <CardDescription className="text-sm leading-relaxed mb-4">
          {character.description || 'Sin descripción disponible'}
        </CardDescription>
        
        {/* Información de expresiones */}
        {character.expressions && character.expressions.length > 0 && (
          <div className="mb-4 p-3 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-purple-700">
                🎭 Expresiones disponibles
              </span>
              <Badge variant="outline" className="text-xs">
                {character.expressions.length} / 12
              </Badge>
            </div>
            <div className="flex flex-wrap gap-1">
              {getExpressionEmojis(character).map((emoji, index) => (
                <span key={index} className="text-lg" title={character.expressions?.[index]?.emotion}>
                  {emoji}
                </span>
              ))}
              {character.expressions.length > 6 && (
                <span className="text-sm text-muted-foreground">
                  +{character.expressions.length - 6} más
                </span>
              )}
            </div>
          </div>
        )}
        
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            <Calendar className="h-3 w-3 inline mr-1" />
            {new Date(character.created_at).toLocaleDateString()}
          </span>
          <div className="flex items-center gap-2">
            {character.expressions && character.expressions.length > 0 && (
              <Badge variant="outline" className="text-xs">
                <Eye className="h-3 w-3 mr-1" />
                {character.expressions.length} expr.
              </Badge>
            )}
            {character.text_color && (
              <Badge variant="outline" className="text-xs">
                <Palette className="h-3 w-3 mr-1" />
                Color
              </Badge>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function CharactersManagementPage() {
  const { toast } = useToast()
  const { profile } = useAuth()
  
  // Estados principales
  const [characters, setCharacters] = useState<Character[]>([])
  const [loading, setLoading] = useState(true)
  
  // Estados para filtros
  const [searchTerm, setSearchTerm] = useState('')
  const [viewMode, setViewMode] = useState<'cards' | 'grid' | 'list'>('cards')
  const [sortBy, setSortBy] = useState<'name' | 'created' | 'updated'>('name')
  const [filterBy, setFilterBy] = useState<'all' | 'with-avatar' | 'with-color' | 'complete'>('all')
  
  // Estados para diálogo
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null)
  const [isCharacterDialogOpen, setIsCharacterDialogOpen] = useState(false)

  // Verificar permisos del usuario
  const canEdit = profile?.role === 'superadmin'
  const canView = ['superadmin', 'admin', 'student'].includes(profile?.role || '')
  // Cargar datos iniciales
  useEffect(() => {
    if (canView) {
      loadCharacters()
    }
  }, [canView])

  const loadCharacters = async () => {
    try {
      setLoading(true)
      const result = await gameContentService.getCharactersWithExpressions()
      
      if (result.error) {
        toast({
          title: 'Error',
          description: result.error,
          variant: 'destructive',
        })
      } else {
        setCharacters(result.data || [])
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error al cargar los personajes',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  // Filtrar y ordenar personajes
  const filteredAndSortedCharacters = useMemo(() => {
    let filtered = characters

    // Filtrar por búsqueda
    if (searchTerm) {
      filtered = filtered.filter(character =>
        character.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        character.description?.toLowerCase().includes(searchTerm.toLowerCase())
      )    }
    
    // Filtrar por tipo
    switch (filterBy) {
      case 'with-avatar':
        filtered = filtered.filter(c => hasCharacterAvatar(c))
        break
      case 'with-color':
        filtered = filtered.filter(c => c.text_color)
        break
      case 'complete':
        filtered = filtered.filter(c => c.expressions && c.expressions.length >= 3 && c.text_color && c.description)
        break
    }

    // Ordenar
    switch (sortBy) {
      case 'name':
        filtered.sort((a, b) => a.name.localeCompare(b.name))
        break
      case 'created':
        filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        break
      case 'updated':
        filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        break
    }

    return filtered
  }, [characters, searchTerm, filterBy, sortBy])
  // Estadísticas de personajes
  const characterStats = useMemo(() => {
    const total = characters.length
    const withExpressions = characters.filter(c => c.expressions && c.expressions.length > 0).length
    const withColor = characters.filter(c => c.text_color).length
    const wellDefined = characters.filter(c => 
      c.expressions && c.expressions.length >= 3 && c.text_color && c.description
    ).length

    return {
      total,
      withExpressions,
      withColor,
      wellDefined,
      completionRate: total > 0 ? Math.round((wellDefined / total) * 100) : 0
    }
  }, [characters])

  // Handlers
  const handleCreateCharacter = () => {
    setSelectedCharacter(null)
    setIsCharacterDialogOpen(true)
  }

  const handleEditCharacter = (character: Character) => {
    setSelectedCharacter(character)
    setIsCharacterDialogOpen(true)
  }

  const handleDeleteCharacter = async (character: Character) => {
    if (!window.confirm(`¿Estás seguro de que quieres eliminar el personaje "${character.name}"?`)) {
      return
    }

    try {
      setLoading(true)
      const result = await gameContentService.deleteCharacter(character.id)
      
      if (result.error) {
        toast({
          title: 'Error',
          description: result.error,
          variant: 'destructive',
        })
      } else {
        toast({
          title: 'Éxito',
          description: 'Personaje eliminado correctamente',
        })
        await loadCharacters()
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error al eliminar el personaje',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCharacterDialogSuccess = async () => {
    await loadCharacters()
  }
  const clearFilters = () => {
    setSearchTerm('')
    setFilterBy('all')
    setSortBy('name')
  }

  if (!canView) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gestión de Personajes</h1>
          <p className="text-muted-foreground">
            Administra los personajes y NPCs del juego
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

  if (loading && characters.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gestión de Personajes</h1>
        </div>
        <div className="text-center">Cargando...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header creativo */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Users className="h-8 w-8 text-purple-600" />
            Gestión de Personajes
          </h1>
          <p className="text-muted-foreground">
            Crea y administra los personajes que dan vida a las historias del juego
          </p>
          {characters.length > 0 && (
            <div className="mt-2 flex items-center gap-2 text-sm">
              <Badge variant="outline" className="text-blue-600">
                {characterStats.total} personajes totales
              </Badge>
              <Badge variant="outline" className="text-green-600">
                {characterStats.completionRate}% completados
              </Badge>
            </div>
          )}
        </div>
        {canEdit && (
          <Button onClick={handleCreateCharacter} className="w-full lg:w-auto bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700">
            <Plus className="h-4 w-4 mr-2" />
            Nuevo Personaje
          </Button>
        )}
      </div>

      {/* Estadísticas visuales */}
      {characters.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Personajes</p>
                  <p className="text-2xl font-bold">{characterStats.total}</p>
                </div>
                <Users className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Con Expresiones</p>
                  <p className="text-2xl font-bold">{characterStats.withExpressions}</p>
                </div>
                <Eye className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Con Color</p>
                  <p className="text-2xl font-bold">{characterStats.withColor}</p>
                </div>
                <Palette className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Bien Definidos</p>
                  <p className="text-2xl font-bold">{characterStats.wellDefined}</p>
                </div>
                <Award className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filtros y controles */}
      <Card>
        <CardHeader>
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filtros y Vista
            </CardTitle>
            <div className="flex gap-2">
              <Button
                variant={viewMode === 'cards' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('cards')}
              >
                <Layout className="h-4 w-4 mr-2" />
                Tarjetas
              </Button>
              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('grid')}
              >
                <Grid className="h-4 w-4 mr-2" />
                Cuadrícula
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('list')}
              >
                <List className="h-4 w-4 mr-2" />
                Lista
              </Button>
            </div>
          </div>
          <CardDescription>
            Gestiona y visualiza todos los personajes del juego
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Búsqueda</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Buscar personajes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Filtrar por</label>
              <Select value={filterBy} onValueChange={(value: typeof filterBy) => setFilterBy(value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Filtrar personajes" />
                </SelectTrigger>                <SelectContent>
                  <SelectItem value="all">Todos los personajes</SelectItem>
                  <SelectItem value="with-avatar">Con avatar/expresiones</SelectItem>
                  <SelectItem value="with-color">Con color personalizado</SelectItem>
                  <SelectItem value="complete">Bien definidos (3+ expresiones)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Ordenar por</label>
              <Select value={sortBy} onValueChange={(value: typeof sortBy) => setSortBy(value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Ordenar personajes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name">Nombre</SelectItem>
                  <SelectItem value="created">Fecha de creación</SelectItem>
                  <SelectItem value="updated">Última actualización</SelectItem>
                </SelectContent>
              </Select>
            </div>            <div className="flex items-end">
              <Button variant="outline" onClick={clearFilters} className="w-full">
                Limpiar filtros
              </Button>
            </div>
          </div>

          {(searchTerm || filterBy !== 'all') && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                Mostrando {filteredAndSortedCharacters.length} de {characters.length} personajes
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Lista de personajes */}
      {filteredAndSortedCharacters.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {characters.length === 0 ? 'No hay personajes creados' : 'No se encontraron personajes'}
              </h3>
              <p className="text-muted-foreground mb-4">
                {characters.length === 0 
                  ? 'Comienza creando tu primer personaje para dar vida a las historias del juego'
                  : 'Intenta con diferentes filtros o términos de búsqueda'
                }
              </p>
              {canEdit && characters.length === 0 && (
                <Button onClick={handleCreateCharacter} className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Crear Primer Personaje
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className={`
          ${viewMode === 'cards' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' : ''}
          ${viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4' : ''}
          ${viewMode === 'list' ? 'space-y-3' : ''}
        `}>
          {filteredAndSortedCharacters.map((character) => (
            <CharacterCard 
              key={character.id} 
              character={character} 
              viewMode={viewMode}
              canEdit={canEdit}
              onEdit={() => handleEditCharacter(character)}
              onDelete={() => handleDeleteCharacter(character)}
            />
          ))}
        </div>
      )}      {/* Diálogo de personaje */}
      <CharacterDialog
        character={selectedCharacter}
        isOpen={isCharacterDialogOpen}
        onClose={() => setIsCharacterDialogOpen(false)}
        onSuccess={handleCharacterDialogSuccess}
      />
    </div>
  )
}

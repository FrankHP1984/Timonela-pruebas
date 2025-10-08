import React, { useState, useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { 
  Plus, 
  Edit2, 
  Trash2, 
  MessageCircle, 
  Globe, 
  Target, 
  ChevronDown, 
  ChevronRight,
  Folder,
  HelpCircle,
  AlertCircle
} from 'lucide-react'
import { 
  chatboxService, 
  type ChatboxCategoryWithOptions,
  type ChatboxCategory,
  type ChatboxOption
} from '@/services/chatbox.service'
import { gameContentService } from '@/services/game-content.service'
import { World, Adventure, Challenge } from '@/types/game-content'

interface ChatboxAdminProps {
  onClose?: () => void
}

const ChatboxAdmin: React.FC<ChatboxAdminProps> = () => {
  const [categoriesWithOptions, setCategoriesWithOptions] = useState<ChatboxCategoryWithOptions[]>([])
  const [worlds, setWorlds] = useState<World[]>([])
  const [adventures, setAdventures] = useState<Adventure[]>([])
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [loading, setLoading] = useState(true)
  
  // Filtros - NUEVO ENFOQUE: obligatorio seleccionar un reto para ver contenido
  const [selectedWorld, setSelectedWorld] = useState<string>('')
  const [selectedAdventure, setSelectedAdventure] = useState<string>('')
  const [selectedChallenge, setSelectedChallenge] = useState<string>('')
  
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set())
  
  // Modal states
  const [showCreateCategoryModal, setShowCreateCategoryModal] = useState(false)
  const [showEditCategoryModal, setShowEditCategoryModal] = useState(false)
  const [showCreateOptionModal, setShowCreateOptionModal] = useState(false)
  const [showEditOptionModal, setShowEditOptionModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState<ChatboxCategory | null>(null)
  const [editingOption, setEditingOption] = useState<ChatboxOption | null>(null)


  // React Hook Form para categoría
  const {
    control: controlCategory,
    handleSubmit: handleSubmitCategory,
    reset: resetCategoryForm,
    formState: { errors: errorsCategory }
  } = useForm({
    defaultValues: {
      label: '',
      description: '',
      order_num: 1,
      active: true
    }
  })

  // React Hook Form para opción
  const {
    control: controlOption,
    handleSubmit: handleSubmitOption,
    reset: resetOptionForm,
    watch: watchOption,
    formState: { errors: errorsOption }
  } = useForm({
    defaultValues: {
      category_id: '',
      challenge_id: '',
      world_id: '',
      scope: 'challenge' as 'world' | 'challenge',
      question: '',
      answer: '',
      order_num: 1,
      active: true
    }
  })

  // Load initial data
  useEffect(() => {
    loadInitialData()
  }, [])

  // Load adventures when world changes
  useEffect(() => {
    if (selectedWorld) {
      loadAdventures(selectedWorld)
      setSelectedAdventure('')
      setSelectedChallenge('')
    } else {
      setAdventures([])
      setSelectedAdventure('')
      setSelectedChallenge('')
    }
    loadContent()
  }, [selectedWorld])

  // Load challenges when adventure changes
  useEffect(() => {
    if (selectedAdventure) {
      loadChallenges(selectedAdventure)
      setSelectedChallenge('')
    } else {
      setChallenges([])
      setSelectedChallenge('')
    }
    loadContent()
  }, [selectedAdventure])

  // Load content when challenge changes
  useEffect(() => {
    loadContent()
  }, [selectedChallenge])

  const loadInitialData = async () => {
    setLoading(true)
    try {
      const worldsData = await gameContentService.getAllWorlds()
      if (worldsData.data) {
        setWorlds(worldsData.data)
      }
    } catch (error) {
      console.error('Error loading initial data:', error)
      toast.error('Error al cargar los datos iniciales')
    } finally {
      setLoading(false)
    }
  }

  const loadAdventures = async (worldId: string) => {
    try {
      const adventuresData = await gameContentService.getAllAdventures({ world_id: worldId })
      if (adventuresData.data) {
        setAdventures(adventuresData.data)
      }
    } catch (error) {
      console.error('Error loading adventures:', error)
    }
  }

  const loadChallenges = async (adventureId: string) => {
    try {
      const challengesData = await gameContentService.getAllChallenges({ adventure_id: adventureId })
      if (challengesData.data) {
        setChallenges(challengesData.data)
      }
    } catch (error) {
      console.error('Error loading challenges:', error)
    }
  }

  const loadContent = async () => {
    try {
      // NUEVA LÓGICA: Solo cargar contenido si hay un contexto específico seleccionado
      if (!selectedWorld && !selectedChallenge) {
        setCategoriesWithOptions([])
        return
      }

      const filters = {
        worldId: selectedChallenge ? undefined : selectedWorld || undefined,
        challengeId: selectedChallenge || undefined
      }

      const content = await chatboxService.getAllCategoriesWithOptions(filters)
      setCategoriesWithOptions(content)
    } catch (error) {
      console.error('Error loading content:', error)
      toast.error('Error al cargar el contenido')
    }
  }

  const toggleCategoryExpansion = (categoryId: string) => {
    const newExpanded = new Set(expandedCategories)
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId)
    } else {
      newExpanded.add(categoryId)
    }
    setExpandedCategories(newExpanded)
  }

  // Category management - SIMPLIFICADO (sin scope)
  const handleCreateCategory = async (data: any) => {
    try {
      const created = await chatboxService.createCategory(data)
      if (created) {
        toast.success('Categoría creada exitosamente')
        setShowCreateCategoryModal(false)
        resetCategoryForm()
        loadContent()
      } else {
        toast.error('Error al crear la categoría')
      }
    } catch (error) {
      console.error('Error creating category:', error)
      toast.error('Error al crear la categoría')
    }
  }

  const handleEditCategory = async (data: any) => {
    if (!editingCategory) return
    try {
      const updated = await chatboxService.updateCategory(editingCategory.id, data)
      if (updated) {
        toast.success('Categoría actualizada exitosamente')
        setShowEditCategoryModal(false)
        setEditingCategory(null)
        resetCategoryForm()
        loadContent()
      } else {
        toast.error('Error al actualizar la categoría')
      }
    } catch (error) {
      console.error('Error updating category:', error)
      toast.error('Error al actualizar la categoría')
    }
  }

  const handleDeleteCategory = async (categoryId: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar esta categoría? Esta acción no se puede deshacer.')) {
      return
    }

    try {
      const deleted = await chatboxService.deleteCategory(categoryId)
      if (deleted) {
        toast.success('Categoría eliminada exitosamente')
        loadContent()
      } else {
        toast.error('Error al eliminar la categoría')
      }
    } catch (error) {
      console.error('Error deleting category:', error)
      toast.error('Error al eliminar la categoría')
    }
  }

  // Option management - NUEVO ESQUEMA (opciones tienen contexto)
  const handleCreateOption = async (data: any) => {
    try {
      // Remove 'scope' from payload, only send world_id or challenge_id
      const { scope, ...rest } = data
      const optionData = {
        ...rest,
        challenge_id: scope === 'challenge' ? data.challenge_id : undefined,
        world_id: scope === 'world' ? data.world_id : undefined
      }
      const created = await chatboxService.createOption(optionData)
      if (created) {
        toast.success('Opción creada exitosamente')
        setShowCreateOptionModal(false)
        resetOptionForm()
        loadContent()
      } else {
        toast.error('Error al crear la opción')
      }
    } catch (error) {
      console.error('Error creating option:', error)
      toast.error('Error al crear la opción')
    }
  }

  const handleEditOption = async (data: any) => {
    if (!editingOption) return
    try {
      // Remove 'scope' from payload, only send world_id or challenge_id
      const { scope, ...rest } = data
      const updates = {
        ...rest,
        challenge_id: scope === 'challenge' ? data.challenge_id : undefined,
        world_id: scope === 'world' ? data.world_id : undefined
      }
      const updated = await chatboxService.updateOption(editingOption.id, updates)
      if (updated) {
        toast.success('Opción actualizada exitosamente')
        setShowEditOptionModal(false)
        setEditingOption(null)
        resetOptionForm()
        loadContent()
      } else {
        toast.error('Error al actualizar la opción')
      }
    } catch (error) {
      console.error('Error updating option:', error)
      toast.error('Error al actualizar la opción')
    }
  }

  const handleDeleteOption = async (optionId: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar esta opción? Esta acción no se puede deshacer.')) {
      return
    }

    try {
      const deleted = await chatboxService.deleteOption(optionId)
      if (deleted) {
        toast.success('Opción eliminada exitosamente')
        loadContent()
      } else {
        toast.error('Error al eliminar la opción')
      }
    } catch (error) {
      console.error('Error deleting option:', error)
      toast.error('Error al eliminar la opción')
    }
  }

  // Form helpers (React Hook Form version)

  // Helpers to reset form values (avoid name conflict with useForm's reset)
  const resetCategoryFormValues = (values?: any) => {
    resetCategoryForm(values || {
      label: '',
      description: '',
      order_num: 1,
      active: true
    })
  }

  const resetOptionFormValues = (values?: any) => {
    resetOptionForm(values || {
      category_id: '',
      challenge_id: '',
      world_id: '',
      scope: 'challenge',
      question: '',
      answer: '',
      order_num: 1,
      active: true
    })
  }

  const openCreateOptionModal = (categoryId?: string) => {
    resetOptionFormValues({
      category_id: categoryId || '',
      challenge_id: selectedChallenge || '',
      world_id: selectedWorld || '',
      scope: selectedChallenge ? 'challenge' : 'world',
      question: '',
      answer: '',
      order_num: 1,
      active: true
    })
    setShowCreateOptionModal(true)
  }

  const openEditCategoryModal = (category: ChatboxCategory) => {
    setEditingCategory(category)
    resetCategoryFormValues({
      label: category.label,
      description: category.description || '',
      order_num: category.order_num,
      active: category.active
    })
    setShowEditCategoryModal(true)
  }

  const openEditOptionModal = (option: ChatboxOption) => {
    setEditingOption(option)
    resetOptionFormValues({
      category_id: option.category_id,
      question: option.question,
      answer: option.answer,
      order_num: option.order_num,
      active: option.active,
      challenge_id: option.challenge_id || '',
      world_id: option.world_id || '',
      scope: option.challenge_id ? 'challenge' : 'world'
    })
    setShowEditOptionModal(true)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    )
  }

  // Variable para mostrar si se necesita seleccionar un contexto
  const needsContext = !selectedWorld && !selectedChallenge
  const hasContext = selectedChallenge || selectedWorld

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Administrar Chatbox</h2>
          <p className="text-gray-600">Gestiona las categorías y opciones de ayuda del chatbox conversacional</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setShowCreateCategoryModal(true)}>
            <Folder className="w-4 h-4 mr-2" />
            Nueva Categoría
          </Button>
          <Button 
            variant="outline" 
            onClick={() => openCreateOptionModal()}
            disabled={!hasContext}
          >
            <HelpCircle className="w-4 h-4 mr-2" />
            Nueva Opción
          </Button>
        </div>
      </div>

      {/* Filters - OBLIGATORIOS */}
      <Card>
        <CardHeader>
          <CardTitle>Filtros de Contexto</CardTitle>
          <p className="text-sm text-gray-600">
            Selecciona un mundo y opcionalmente una aventura/reto específico para ver las opciones de ayuda.
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="world-filter">Mundo *</Label>
              <Select value={selectedWorld || "none"} onValueChange={(value) => setSelectedWorld(value === "none" ? "" : value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar mundo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Seleccionar mundo...</SelectItem>
                  {worlds.map((world) => (
                    <SelectItem key={world.id} value={world.id}>{world.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {selectedWorld && (
              <div>
                <Label htmlFor="adventure-filter">Aventura</Label>
                <Select value={selectedAdventure || "none"} onValueChange={(value) => setSelectedAdventure(value === "none" ? "" : value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar aventura" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Todo el mundo</SelectItem>
                    {adventures.map((adventure) => (
                      <SelectItem key={adventure.id} value={adventure.id}>{adventure.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            
            {selectedAdventure && (
              <div>
                <Label htmlFor="challenge-filter">Reto</Label>
                <Select value={selectedChallenge || "none"} onValueChange={(value) => setSelectedChallenge(value === "none" ? "" : value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar reto" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Toda la aventura</SelectItem>
                    {challenges.map((challenge) => (
                      <SelectItem key={challenge.id} value={challenge.id}>{challenge.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="flex items-end">
              <Button onClick={loadContent} variant="outline" disabled={!hasContext}>
                Actualizar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Content */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Categorías y Opciones
            {hasContext && (
              <Badge variant="outline" className="ml-2">
                {categoriesWithOptions.length} categorías
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {needsContext ? (
            <div className="text-center py-12 text-gray-500">
              <AlertCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-semibold mb-2">Selecciona un contexto</h3>
              <p className="mb-4">Para ver y gestionar las opciones de ayuda, primero selecciona un mundo.</p>
              <p className="text-sm">Puedes elegir trabajar con todo el mundo o con aventuras/retos específicos.</p>
            </div>
          ) : categoriesWithOptions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="mb-2">No hay opciones configuradas para este contexto</p>
              <p className="text-sm">
                {selectedChallenge ? 'Crea opciones específicas para este reto' : 'Crea opciones para este mundo'}
              </p>
              <Button 
                onClick={() => openCreateOptionModal()} 
                className="mt-4"
                disabled={categoriesWithOptions.length === 0}
              >
                <Plus className="w-4 h-4 mr-2" />
                Crear primera opción
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Mostrar contexto actual */}
              <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                <div className="flex items-center gap-2 text-sm text-blue-800">
                  {selectedChallenge ? (
                    <>
                      <Target className="w-4 h-4" />
                      <span>Opciones específicas para el reto seleccionado</span>
                    </>
                  ) : (
                    <>
                      <Globe className="w-4 h-4" />
                      <span>Opciones para todo el mundo seleccionado</span>
                    </>
                  )}
                </div>
              </div>

              {categoriesWithOptions.map((category) => (
                <div key={category.id} className="border rounded-lg p-4">
                  {/* Category Header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3 flex-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleCategoryExpansion(category.id)}
                        className="p-1"
                      >
                        {expandedCategories.has(category.id) ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </Button>
                      
                      <div className="flex items-center gap-2">
                        <Folder className="w-5 h-5 text-purple-600" />
                        <div>
                          <h3 className="font-semibold">{category.label}</h3>
                          {category.description && (
                            <p className="text-sm text-gray-600">{category.description}</p>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 ml-auto">
                        <Badge variant={category.active ? "default" : "secondary"}>
                          {category.active ? "Activa" : "Inactiva"}
                        </Badge>
                        
                        <Badge variant="outline">
                          {category.options.length} opciones
                        </Badge>

                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditCategoryModal(category)}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteCategory(category.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Category Options */}
                  {expandedCategories.has(category.id) && (
                    <div className="ml-8 space-y-3">
                      <div className="flex justify-between items-center">
                        <h4 className="font-medium">Opciones de ayuda</h4>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openCreateOptionModal(category.id)}
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          Agregar opción
                        </Button>
                      </div>
                      
                      {category.options.length === 0 ? (
                        <div className="text-center py-4 text-gray-500 border-2 border-dashed rounded-lg">
                          <p className="text-sm">No hay opciones en esta categoría para este contexto</p>
                        </div>
                      ) : (
                        category.options.map((option) => (
                          <div key={option.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                            <HelpCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                            <div className="flex-1">
                              <h5 className="font-medium text-sm">{option.question}</h5>
                              <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                                {option.answer}
                              </p>
                              <div className="flex items-center gap-2 mt-2">
                                <Badge variant={option.active ? "default" : "secondary"} className="text-xs">
                                  {option.active ? "Activa" : "Inactiva"}
                                </Badge>
                                <span className="text-xs text-gray-500">Orden: {option.order_num}</span>
                                {option.challenge_id ? (
                                  <Badge variant="secondary" className="text-xs">
                                    <Target className="w-3 h-3 mr-1" />
                                    Reto específico
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="text-xs">
                                    <Globe className="w-3 h-3 mr-1" />
                                    Mundo
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <div className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEditOptionModal(option)}
                              >
                                <Edit2 className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteOption(option.id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Category Modal - SIMPLIFICADO */}
      <Dialog open={showCreateCategoryModal} onOpenChange={setShowCreateCategoryModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Crear Nueva Categoría</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmitCategory(handleCreateCategory)} className="space-y-4">
            <div>
              <Label htmlFor="category-label">Nombre de la categoría</Label>
              <Controller
                name="label"
                control={controlCategory}
                rules={{ required: 'El nombre es obligatorio', minLength: { value: 3, message: 'Mínimo 3 caracteres' } }}
                render={({ field }) => (
                  <Input
                    id="category-label"
                    {...field}
                    placeholder="Ej: Controles del juego"
                  />
                )}
              />
              {errorsCategory.label && <p className="text-red-500 text-xs mt-1">{errorsCategory.label.message}</p>}
            </div>
            <div>
              <Label htmlFor="category-description">Descripción (opcional)</Label>
              <Controller
                name="description"
                control={controlCategory}
                render={({ field }) => (
                  <Textarea
                    id="category-description"
                    {...field}
                    placeholder="Descripción de la categoría"
                  />
                )}
              />
            </div>
            <div>
              <Label htmlFor="category-order">Orden</Label>
              <Controller
                name="order_num"
                control={controlCategory}
                rules={{ required: true, min: { value: 1, message: 'Debe ser mayor a 0' } }}
                render={({ field }) => (
                  <Input
                    id="category-order"
                    type="number"
                    min="1"
                    {...field}
                  />
                )}
              />
              {errorsCategory.order_num && <p className="text-red-500 text-xs mt-1">{errorsCategory.order_num.message}</p>}
            </div>
            <div className="flex items-center space-x-2">
              <Controller
                name="active"
                control={controlCategory}
                render={({ field }) => (
                  <Switch
                    id="category-active"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
              <Label htmlFor="category-active">Categoría activa</Label>
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" type="button" onClick={() => setShowCreateCategoryModal(false)}>
                Cancelar
              </Button>
              <Button type="submit">
                Crear Categoría
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Category Modal (React Hook Form) */}
      <Dialog open={showEditCategoryModal} onOpenChange={setShowEditCategoryModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Categoría</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmitCategory(handleEditCategory)} className="space-y-4">
            <div>
              <Label htmlFor="edit-category-label">Nombre de la categoría</Label>
              <Controller
                name="label"
                control={controlCategory}
                rules={{ required: 'El nombre es obligatorio', minLength: { value: 3, message: 'Mínimo 3 caracteres' } }}
                render={({ field }) => (
                  <Input
                    id="edit-category-label"
                    {...field}
                    placeholder="Ej: Controles del juego"
                  />
                )}
              />
              {errorsCategory.label && <p className="text-red-500 text-xs mt-1">{errorsCategory.label.message}</p>}
            </div>
            <div>
              <Label htmlFor="edit-category-description">Descripción (opcional)</Label>
              <Controller
                name="description"
                control={controlCategory}
                render={({ field }) => (
                  <Textarea
                    id="edit-category-description"
                    {...field}
                    placeholder="Descripción de la categoría"
                  />
                )}
              />
            </div>
            <div>
              <Label htmlFor="edit-category-order">Orden</Label>
              <Controller
                name="order_num"
                control={controlCategory}
                rules={{ required: true, min: { value: 1, message: 'Debe ser mayor a 0' } }}
                render={({ field }) => (
                  <Input
                    id="edit-category-order"
                    type="number"
                    min="1"
                    {...field}
                  />
                )}
              />
              {errorsCategory.order_num && <p className="text-red-500 text-xs mt-1">{errorsCategory.order_num.message}</p>}
            </div>
            <div className="flex items-center space-x-2">
              <Controller
                name="active"
                control={controlCategory}
                render={({ field }) => (
                  <Switch
                    id="edit-category-active"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
              <Label htmlFor="edit-category-active">Categoría activa</Label>
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" type="button" onClick={() => setShowEditCategoryModal(false)}>
                Cancelar
              </Button>
              <Button type="submit">
                Guardar Cambios
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Option Modal - React Hook Form */}
      <Dialog open={showCreateOptionModal} onOpenChange={setShowCreateOptionModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Crear Nueva Opción</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmitOption(handleCreateOption)} className="space-y-4">
            <div>
              <Label htmlFor="option-category">Categoría</Label>
              <Controller
                control={controlOption}
                name="category_id"
                rules={{ required: 'Selecciona una categoría' }}
                render={({ field }) => (
                  <Select value={field.value || "none"} onValueChange={(value) => field.onChange(value === "none" ? '' : value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar categoría" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Seleccionar categoría...</SelectItem>
                      {categoriesWithOptions.map((category) => (
                        <SelectItem key={category.id} value={category.id}>{category.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errorsOption.category_id && <p className="text-red-500 text-xs mt-1">{errorsOption.category_id.message}</p>}
            </div>
            <div>
              <Label htmlFor="option-scope">Alcance</Label>
              <Controller
                control={controlOption}
                name="scope"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="world">Todo el mundo</SelectItem>
                      <SelectItem value="challenge">Reto específico</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            {watchOption('scope') === 'world' && (
              <div>
                <Label htmlFor="option-world">Mundo</Label>
                <Controller
                  control={controlOption}
                  name="world_id"
                  rules={{ required: 'Selecciona un mundo' }}
                  render={({ field }) => (
                    <Select value={field.value || "none"} onValueChange={(value) => field.onChange(value === "none" ? '' : value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar mundo" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Seleccionar mundo...</SelectItem>
                        {worlds.map((world) => (
                          <SelectItem key={world.id} value={world.id}>{world.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errorsOption.world_id && <p className="text-red-500 text-xs mt-1">{errorsOption.world_id.message}</p>}
              </div>
            )}
            {watchOption('scope') === 'challenge' && (
              <div>
                <Label htmlFor="option-challenge">Reto</Label>
                <Controller
                  control={controlOption}
                  name="challenge_id"
                  rules={{ required: 'Selecciona un reto' }}
                  render={({ field }) => (
                    <Select value={field.value || "none"} onValueChange={(value) => field.onChange(value === "none" ? '' : value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar reto" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Seleccionar reto...</SelectItem>
                        {challenges.map((challenge) => (
                          <SelectItem key={challenge.id} value={challenge.id}>{challenge.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errorsOption.challenge_id && <p className="text-red-500 text-xs mt-1">{errorsOption.challenge_id.message}</p>}
              </div>
            )}
            <div>
              <Label htmlFor="option-question">Pregunta</Label>
              <Controller
                control={controlOption}
                name="question"
                rules={{ required: 'La pregunta es obligatoria', minLength: { value: 5, message: 'Mínimo 5 caracteres' } }}
                render={({ field }) => (
                  <Input
                    id="option-question"
                    {...field}
                    placeholder="¿Cómo puedo...?"
                  />
                )}
              />
              {errorsOption.question && <p className="text-red-500 text-xs mt-1">{errorsOption.question.message}</p>}
            </div>
            <div>
              <Label htmlFor="option-answer">Respuesta</Label>
              <Controller
                control={controlOption}
                name="answer"
                rules={{ required: 'La respuesta es obligatoria', minLength: { value: 10, message: 'Mínimo 10 caracteres' } }}
                render={({ field }) => (
                  <Textarea
                    id="option-answer"
                    {...field}
                    placeholder="Aquí está cómo puedes..."
                    rows={4}
                  />
                )}
              />
              {errorsOption.answer && <p className="text-red-500 text-xs mt-1">{errorsOption.answer.message}</p>}
            </div>
            <div>
              <Label htmlFor="option-order">Orden</Label>
              <Controller
                control={controlOption}
                name="order_num"
                rules={{ required: true, min: { value: 1, message: 'Debe ser mayor a 0' } }}
                render={({ field }) => (
                  <Input
                    id="option-order"
                    type="number"
                    min="1"
                    {...field}
                  />
                )}
              />
              {errorsOption.order_num && <p className="text-red-500 text-xs mt-1">{errorsOption.order_num.message}</p>}
            </div>
            <div className="flex items-center space-x-2">
              <Controller
                control={controlOption}
                name="active"
                render={({ field }) => (
                  <>
                    <Switch
                      id="option-active"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                    <Label htmlFor="option-active">Opción activa</Label>
                  </>
                )}
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" type="button" onClick={() => setShowCreateOptionModal(false)}>
                Cancelar
              </Button>
              <Button type="submit">
                Crear Opción
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Option Modal - React Hook Form */}
      <Dialog open={showEditOptionModal} onOpenChange={setShowEditOptionModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar Opción</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmitOption(handleEditOption)} className="space-y-4">
            <div>
              <Label htmlFor="edit-option-category">Categoría</Label>
              <Controller
                control={controlOption}
                name="category_id"
                rules={{ required: 'Selecciona una categoría' }}
                render={({ field }) => (
                  <Select value={field.value || "none"} onValueChange={(value) => field.onChange(value === "none" ? '' : value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar categoría" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Seleccionar categoría...</SelectItem>
                      {categoriesWithOptions.map((category) => (
                        <SelectItem key={category.id} value={category.id}>{category.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errorsOption.category_id && <p className="text-red-500 text-xs mt-1">{errorsOption.category_id.message}</p>}
            </div>
            <div>
              <Label htmlFor="edit-option-scope">Alcance</Label>
              <Controller
                control={controlOption}
                name="scope"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="world">Todo el mundo</SelectItem>
                      <SelectItem value="challenge">Reto específico</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            {watchOption('scope') === 'world' && (
              <div>
                <Label htmlFor="edit-option-world">Mundo</Label>
                <Controller
                  control={controlOption}
                  name="world_id"
                  rules={{ required: 'Selecciona un mundo' }}
                  render={({ field }) => (
                    <Select value={field.value || "none"} onValueChange={(value) => field.onChange(value === "none" ? '' : value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar mundo" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Seleccionar mundo...</SelectItem>
                        {worlds.map((world) => (
                          <SelectItem key={world.id} value={world.id}>{world.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errorsOption.world_id && <p className="text-red-500 text-xs mt-1">{errorsOption.world_id.message}</p>}
              </div>
            )}
            {watchOption('scope') === 'challenge' && (
              <div>
                <Label htmlFor="edit-option-challenge">Reto</Label>
                <Controller
                  control={controlOption}
                  name="challenge_id"
                  rules={{ required: 'Selecciona un reto' }}
                  render={({ field }) => (
                    <Select value={field.value || "none"} onValueChange={(value) => field.onChange(value === "none" ? '' : value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar reto" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Seleccionar reto...</SelectItem>
                        {challenges.map((challenge) => (
                          <SelectItem key={challenge.id} value={challenge.id}>{challenge.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errorsOption.challenge_id && <p className="text-red-500 text-xs mt-1">{errorsOption.challenge_id.message}</p>}
              </div>
            )}
            <div>
              <Label htmlFor="edit-option-question">Pregunta</Label>
              <Controller
                control={controlOption}
                name="question"
                rules={{ required: 'La pregunta es obligatoria', minLength: { value: 3, message: 'Mínimo 3 caracteres' } }}
                render={({ field }) => (
                  <Input
                    id="edit-option-question"
                    {...field}
                    placeholder="¿Cómo puedo...?"
                  />
                )}
              />
              {errorsOption.question && <p className="text-red-500 text-xs mt-1">{errorsOption.question.message}</p>}
            </div>
            <div>
              <Label htmlFor="edit-option-answer">Respuesta</Label>
              <Controller
                control={controlOption}
                name="answer"
                rules={{ required: 'La respuesta es obligatoria', minLength: { value: 3, message: 'Mínimo 3 caracteres' } }}
                render={({ field }) => (
                  <Textarea
                    id="edit-option-answer"
                    {...field}
                    placeholder="Aquí está cómo puedes..."
                    rows={4}
                  />
                )}
              />
              {errorsOption.answer && <p className="text-red-500 text-xs mt-1">{errorsOption.answer.message}</p>}
            </div>
            <div>
              <Label htmlFor="edit-option-order">Orden</Label>
              <Controller
                control={controlOption}
                name="order_num"
                rules={{ required: true, min: { value: 1, message: 'Debe ser mayor a 0' } }}
                render={({ field }) => (
                  <Input
                    id="edit-option-order"
                    type="number"
                    min="1"
                    {...field}
                  />
                )}
              />
              {errorsOption.order_num && <p className="text-red-500 text-xs mt-1">{errorsOption.order_num.message}</p>}
            </div>
            <div className="flex items-center space-x-2">
              <Controller
                control={controlOption}
                name="active"
                render={({ field }) => (
                  <>
                    <Switch
                      id="edit-option-active"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                    <Label htmlFor="edit-option-active">Opción activa</Label>
                  </>
                )}
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" type="button" onClick={() => setShowEditOptionModal(false)}>
                Cancelar
              </Button>
              <Button type="submit">
                Guardar Cambios
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default ChatboxAdmin

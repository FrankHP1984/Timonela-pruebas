import React, { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, Search, MessageSquare, Film } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { gameContentService } from '@/services/game-content.service'
import { Scene, Dialogue, Character } from '@/types/game-content'
import { useToast } from '@/hooks/use-toast'
import { SceneDialog } from './SceneDialog'
import { DialogueDialog } from './DialogueDialog'

interface SceneDialogueManagerProps {
  challengeId: string
}

export const SceneDialogueManager: React.FC<SceneDialogueManagerProps> = ({
  challengeId
}) => {  const [scenes, setScenes] = useState<Scene[]>([])
  const [dialogues, setDialogues] = useState<Dialogue[]>([])
  const [characters, setCharacters] = useState<Character[]>([])
  const [filteredScenes, setFilteredScenes] = useState<Scene[]>([])
  const [filteredDialogues, setFilteredDialogues] = useState<Dialogue[]>([])
  const [loading, setLoading] = useState(false)
  const [sceneSearchTerm, setSceneSearchTerm] = useState('')
  const [dialogueSearchTerm, setDialogueSearchTerm] = useState('')
  const [selectedScene, setSelectedScene] = useState<Scene | null>(null)
  const [selectedDialogue, setSelectedDialogue] = useState<Dialogue | null>(null)
  const [isSceneDialogOpen, setIsSceneDialogOpen] = useState(false)
  const [isDialogueDialogOpen, setIsDialogueDialogOpen] = useState(false)
  const { toast } = useToast()
  useEffect(() => {
    loadScenes()
    loadDialogues()
    loadCharacters()
  }, [challengeId])

  useEffect(() => {
    filterScenes()
  }, [scenes, sceneSearchTerm])

  useEffect(() => {
    filterDialogues()
  }, [dialogues, dialogueSearchTerm])

  const loadScenes = async () => {
    setLoading(true)
    try {
      const result = await gameContentService.getScenes(challengeId)
      if (result.error) {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive"
        })
      } else {
        setScenes(result.data || [])
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al cargar las escenas",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }
  const loadDialogues = async () => {
    try {
      const result = await gameContentService.getDialogues(challengeId)
      if (result.error) {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive"
        })
      } else {
        setDialogues(result.data || [])
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al cargar los diálogos",
        variant: "destructive"
      })
    }
  }
  const loadCharacters = async () => {
    try {
      const result = await gameContentService.getAllCharacters()
      if (result.error) {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive"
        })
      } else {
        setCharacters(result.data || [])
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al cargar los personajes",
        variant: "destructive"
      })
    }
  }

  const getCharacterName = (characterId: string | null): string => {
    if (!characterId) return 'Sin personaje'
    const character = characters.find(c => c.id === characterId)
    return character ? character.name : 'Personaje desconocido'
  }
  const filterScenes = () => {
    let filtered = scenes
    if (sceneSearchTerm) {
      filtered = filtered.filter(scene =>
        scene.name?.toLowerCase().includes(sceneSearchTerm.toLowerCase()) ||
        scene.environment_description?.toLowerCase().includes(sceneSearchTerm.toLowerCase())
      )
    }
    setFilteredScenes(filtered)
  }

  const filterDialogues = () => {
    let filtered = dialogues
    if (dialogueSearchTerm) {
      filtered = filtered.filter(dialogue =>
        dialogue.text.toLowerCase().includes(dialogueSearchTerm.toLowerCase())
      )
    }
    setFilteredDialogues(filtered)
  }

  // Scene handlers
  const handleEditScene = (scene: Scene) => {
    setSelectedScene(scene)
    setIsSceneDialogOpen(true)
  }

  const handleCreateScene = () => {
    setSelectedScene(null)
    setIsSceneDialogOpen(true)
  }

  const handleDeleteScene = async (sceneId: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar esta escena?')) {
      return
    }

    try {
      const result = await gameContentService.deleteScene(sceneId)
      if (result.error) {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive"
        })
      } else {
        toast({
          title: "Éxito",
          description: "Escena eliminada correctamente"
        })
        loadScenes()
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al eliminar la escena",
        variant: "destructive"
      })
    }
  }

  // Dialogue handlers
  const handleEditDialogue = (dialogue: Dialogue) => {
    setSelectedDialogue(dialogue)
    setIsDialogueDialogOpen(true)
  }

  const handleCreateDialogue = () => {
    setSelectedDialogue(null)
    setIsDialogueDialogOpen(true)
  }

  const handleDeleteDialogue = async (dialogueId: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar este diálogo?')) {
      return
    }

    try {
      const result = await gameContentService.deleteDialogue(dialogueId)
      if (result.error) {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive"
        })
      } else {
        toast({
          title: "Éxito",
          description: "Diálogo eliminado correctamente"
        })
        loadDialogues()
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al eliminar el diálogo",
        variant: "destructive"
      })
    }
  }

  const handleSceneDialogSuccess = () => {
    setIsSceneDialogOpen(false)
    setSelectedScene(null)
    loadScenes()
    toast({
      title: "Éxito",
      description: selectedScene ? "Escena actualizada correctamente" : "Escena creada correctamente"
    })
  }

  const handleDialogueDialogSuccess = () => {
    setIsDialogueDialogOpen(false)
    setSelectedDialogue(null)
    loadDialogues()
    toast({
      title: "Éxito",
      description: selectedDialogue ? "Diálogo actualizado correctamente" : "Diálogo creado correctamente"
    })
  }

  return (
    <div className="space-y-4">
      <Tabs defaultValue="scenes" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="scenes" className="flex items-center gap-2">
            <Film className="h-4 w-4" />
            Escenas
          </TabsTrigger>
          <TabsTrigger value="dialogues" className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            Diálogos
          </TabsTrigger>
        </TabsList>

        <TabsContent value="scenes" className="space-y-4">
          {/* Header para escenas */}
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Buscar escenas..."
                value={sceneSearchTerm}
                onChange={(e) => setSceneSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button onClick={handleCreateScene}>
              <Plus className="h-4 w-4 mr-2" />
              Nueva Escena
            </Button>
          </div>

          {/* Tabla de escenas */}
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead>Orden</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      Cargando escenas...
                    </TableCell>
                  </TableRow>
                ) : filteredScenes.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                      No se encontraron escenas
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredScenes.map((scene) => (
                    <TableRow key={scene.id}><TableCell className="font-medium">
                        {scene.name}
                      </TableCell><TableCell className="max-w-xs">
                        <div className="truncate" title={scene.environment_description || ''}>
                          {scene.environment_description || 'Sin descripción'}
                        </div>
                      </TableCell><TableCell>
                        {scene.order_num}
                      </TableCell><TableCell>
                        <Badge variant="default">
                          Activa
                        </Badge>
                      </TableCell><TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditScene(scene)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteScene(scene.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell></TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="dialogues" className="space-y-4">
          {/* Header para diálogos */}
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Buscar diálogos..."
                value={dialogueSearchTerm}
                onChange={(e) => setDialogueSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button onClick={handleCreateDialogue}>
              <Plus className="h-4 w-4 mr-2" />
              Nuevo Diálogo
            </Button>
          </div>

          {/* Tabla de diálogos */}
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Texto</TableHead>
                  <TableHead>Personaje</TableHead>
                  <TableHead>Orden</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      Cargando diálogos...
                    </TableCell>
                  </TableRow>
                ) : filteredDialogues.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                      No se encontraron diálogos
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredDialogues.map((dialogue) => (
                    <TableRow key={dialogue.id}><TableCell className="font-medium max-w-xs">
                        <div className="truncate" title={dialogue.text}>
                          {dialogue.text}
                        </div>
                      </TableCell><TableCell>
                        {getCharacterName(dialogue.character_id)}
                      </TableCell><TableCell>
                        {dialogue.order_num}
                      </TableCell><TableCell>
                        <Badge variant="default">
                          Activo
                        </Badge>
                      </TableCell><TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditDialogue(dialogue)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteDialogue(dialogue.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell></TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <SceneDialog
        scene={selectedScene}
        challengeId={challengeId}
        isOpen={isSceneDialogOpen}
        onClose={() => setIsSceneDialogOpen(false)}
        onSuccess={handleSceneDialogSuccess}
      />

      <DialogueDialog
        dialogue={selectedDialogue}
        challengeId={challengeId}
        isOpen={isDialogueDialogOpen}
        onClose={() => setIsDialogueDialogOpen(false)}
        onSuccess={handleDialogueDialogSuccess}
      />
    </div>
  )
}

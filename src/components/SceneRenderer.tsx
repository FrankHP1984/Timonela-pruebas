import React, { useState, useEffect } from 'react'
import { Scene, Dialogue } from '@/types/game-content'
import { getAvatarUrl } from '@/utils/character-helpers'
import SceneCharacterBubble from './SceneCharacterBubble'
// import { useSoundEffect } from '@/hooks/useSound' // Comentado temporalmente

interface SceneRendererProps {
    scene: Scene
    dialogues: Dialogue[]
    currentSceneIndex: number
    totalScenes: number
    currentDialogueIndex: number
    totalDialogues: number
    onNext: () => void
    isTransitioning?: boolean // Nuevo: indica si está en transición entre diálogos
}

const SceneRenderer: React.FC<SceneRendererProps> = ({
    scene,
    dialogues,
    currentSceneIndex,
    totalScenes,
    currentDialogueIndex,
    totalDialogues,
    onNext,
    isTransitioning = false, // Valor por defecto
}) => {

    // Hook para efectos de sonido (usado para otros sonidos en el futuro)
    // const { playSoundEffect } = useSoundEffect()

    const [isTextComplete, setIsTextComplete] = useState(false)
    const [displayedText, setDisplayedText] = useState('')

    // Usar el diálogo actual basado en el índice
    const currentDialogue = dialogues.length > 0 ? dialogues[currentDialogueIndex] : null
    const fullText = currentDialogue?.text || scene.environment_description || scene.name || 'Continúa tu aventura...'

    // Obtener información del personaje desde la base de datos
    const character = currentDialogue?.character
    const characterName = character?.name || 'Narrador'
    const characterAvatar = character ? getAvatarUrl(character) : undefined
    const characterTextColor = character?.text_color || '#FFFFFF'

    // Debug logs para verificar datos
    useEffect(() => {
        if (currentDialogue) {
            console.log('🎭 SceneRenderer Debug:', {
                dialogueId: currentDialogue.id,
                characterId: currentDialogue.character_id,
                character: character,
                characterAvatar: characterAvatar,
                hasExpressions: character?.expressions?.length || 0,
                currentEmotion: currentDialogue.emotion,
                availableEmotions: character?.expressions?.map(exp => exp.emotion) || []
            })
        }
    }, [currentDialogue, character, characterAvatar])

    // Alternancia de lado: inicia a la derecha y solo cambia si cambia el personaje respecto al anterior
    const getIsLeftSide = () => {
        if (currentDialogueIndex === 0) return true; // Primer diálogo: izquierda
        let isLeft = true; // false = derecha, true = izquierda
        let prevCharacterId = dialogues[0]?.character_id ?? null;
        for (let i = 1; i <= currentDialogueIndex; i++) {
            const currCharacterId = dialogues[i]?.character_id ?? null;
            if (currCharacterId !== prevCharacterId) {
                isLeft = !isLeft;
            }
            prevCharacterId = currCharacterId;
        }
        return isLeft;
    };
    const isLeftSide = getIsLeftSide()

    // Determinar información final del personaje
    const characterInfo = {
        name: characterName,
        avatar: characterAvatar,
        text_color: characterTextColor,
        expressions: character?.expressions || [], // Pasar las expresiones completas
    }

    // Efecto de escritura automática con sonido
    useEffect(() => {
        setDisplayedText('')
        setIsTextComplete(false)

        if (!fullText) return

        let currentIndex = 0
        const interval = setInterval(() => {
            if (currentIndex < fullText.length) {
                setDisplayedText(fullText.slice(0, currentIndex + 1))
                currentIndex++
                
                // Crear nueva instancia de audio cada 2 caracteres (mejor ritmo)
                if (currentIndex % 3 === 0) {
                    const audio = new Audio('/sounds/fx/dialogue tipeo.mp3')
                    audio.volume = 0.08 // Volumen un poco más alto ya que hay menos superposiciones
                    audio.play().catch(error => {
                        console.error('Error playing typing sound:', error)
                    })
                }
                
            } else {
                setIsTextComplete(true)
                clearInterval(interval)
            }
        }, 60) // Velocidad de escritura

        return () => clearInterval(interval)
    }, [fullText, currentDialogueIndex, scene.id]) // Remover playSoundEffect de dependencias




    return (
      <main className="flex-1 relative flex items-center justify-center md:p-8 overflow-y-auto overflow-x-hidden">

            {/* Contenido de la escena */}

                    {/* Personaje (lado dinámico) */}       
                    <SceneCharacterBubble
                        characterInfo={characterInfo}
                        textColor={characterInfo.text_color}
                        fullText={fullText}
                        displayedText={displayedText}
                        isTextComplete={isTextComplete && !isTransitioning} // Deshabilitar durante transiciones
             /*            displayedText='Hola mundo lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.'
                        isTextComplete */
                        onNext={onNext}
                        currentDialogueIndex={currentDialogueIndex}
                        totalDialogues={totalDialogues}
                        currentSceneIndex={currentSceneIndex}
                        totalScenes={totalScenes}
                        isLeftSide={isLeftSide}
                        currentExpression={currentDialogue?.emotion || undefined}
                        className=""
                    />
  
        </main>
    )
}


export default SceneRenderer

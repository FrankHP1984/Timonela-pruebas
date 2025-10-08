import React, { ReactNode, useEffect, useRef, useState } from 'react';
// Hook para obtener el tamaño de la ventana
function useWindowSize() {
    const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });
    useEffect(() => {
        const handleResize = () => {
            setSize({ width: window.innerWidth, height: window.innerHeight });
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);
    return size;
}
import { ChevronDown, ChevronRight, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import SceneCharacterName from './SceneCharacterName';
import { CharacterExpression } from '@/types/game-content';
import { getExpressionAvatarUrl } from '@/utils/character-helpers';

// CSS personalizado para el efecto de pausa del avatar
const avatarStyles = `
  .avatar-talking-left {
    animation: subtle-bounce-left 2s ease-in-out infinite;
  }
  
  .avatar-talking-right {
    animation: subtle-bounce-right 2s ease-in-out infinite;
  }
  
  .avatar-paused {
    animation: none;
  }
  
  @keyframes subtle-bounce-left {
    0%, 100% { transform: scaleX(-1) translateY(0px) scale(1); }
    50% { transform: scaleX(-1) translateY(-2px) scale(1.01); }
  }
  
  @keyframes subtle-bounce-right {
    0%, 100% { transform: translateY(0px) scale(1); }
    50% { transform: translateY(-2px) scale(1.01); }
  }
`;

// Inyectar estilos CSS si no existen
if (typeof document !== 'undefined' && !document.getElementById('avatar-pause-styles')) {
    const styleSheet = document.createElement('style');
    styleSheet.id = 'avatar-pause-styles';
    styleSheet.type = 'text/css';
    styleSheet.innerText = avatarStyles;
    document.head.appendChild(styleSheet);
}

interface SceneCharacterBubbleProps {
    characterInfo: {
        name: string;
        avatar?: string | null;
        text_color?: string;
        expressions?: CharacterExpression[]; // Cambiado de string[] a CharacterExpression[]
    };
    fullText: string;
    textColor?: string;
    displayedText: string;
    isTextComplete: boolean;
    onNext: () => void;
    currentDialogueIndex: number;
    totalDialogues: number;
    currentSceneIndex: number;
    totalScenes: number;
    className?: string;
    avatarClassName?: string;
    isLeftSide?: boolean; // Indica si el personaje está a la izquierda
    currentExpression?: string; // Emoción actual del personaje
    children?: ReactNode;
}

const SceneCharacterBubble: React.FC<SceneCharacterBubbleProps> = ({
    characterInfo,
    fullText,
    textColor,
    displayedText,
    isTextComplete,
    onNext,
    currentDialogueIndex,
    totalDialogues,
    currentSceneIndex,
    totalScenes,
    className = '',
    avatarClassName = '',
    isLeftSide = false, // Por defecto, el personaje está a la derecha
    currentExpression, // Nueva prop para la emoción actual
    children
}) => {
    // === SISTEMA DE TRANSICIONES MEJORADO ===
    // Control de visibilidad y transiciones suaves entre diálogos
    const [isVisible, setIsVisible] = useState(true);
    const [showContent, setShowContent] = useState(true);
    const [currentSide, setCurrentSide] = useState(isLeftSide);
    const [pendingCharacterInfo, setPendingCharacterInfo] = useState(characterInfo);

    // Referencias para detectar cambios
    const prevDialogueIndex = useRef(currentDialogueIndex);
    const prevIsLeftSide = useRef(isLeftSide);
    const prevCharacterName = useRef(characterInfo?.name);

    // === EFECTO DE TRANSICIÓN OPTIMIZADO ===
    useEffect(() => {
        const dialogueChanged = prevDialogueIndex.current !== currentDialogueIndex;
        const sideChanged = prevIsLeftSide.current !== isLeftSide;
        const characterChanged = prevCharacterName.current !== characterInfo?.name;

        // Solo hacer transición si hay cambios significativos
        if (dialogueChanged || sideChanged || characterChanged) {
            console.log('[SceneCharacterBubble] 🎭 Starting transition:', {
                dialogueChanged,
                sideChanged,
                characterChanged,
                from: {
                    dialogue: prevDialogueIndex.current,
                    side: prevIsLeftSide.current ? 'left' : 'right',
                    character: prevCharacterName.current
                },
                to: {
                    dialogue: currentDialogueIndex,
                    side: isLeftSide ? 'left' : 'right',
                    character: characterInfo?.name
                }
            });

            // PASO 1: Iniciar fade out solo si el personaje cambia
            if (characterChanged || sideChanged) {
                console.log('[SceneCharacterBubble] 🌅 Starting fade out (character/side changed)');
                setIsVisible(false);

                // PASO 2: Después del fade out, actualizar datos
                setTimeout(() => {
                    console.log('[SceneCharacterBubble] 🔄 Updating character data during transition');
                    setCurrentSide(isLeftSide);
                    setPendingCharacterInfo(characterInfo);

                    // PASO 3: Iniciar fade in
                    setTimeout(() => {
                        console.log('[SceneCharacterBubble] 🌇 Starting fade in');
                        setIsVisible(true);
                        setShowContent(true);
                    }, 50); // Pausa mínima para el cambio
                }, 200); // Duración reducida del fade out
            } else {
                // Si solo cambió el diálogo, actualizar inmediatamente sin transición
                console.log('[SceneCharacterBubble] ⚡ Instant update (dialogue only)');
                setPendingCharacterInfo(characterInfo);
            }

            // Actualizar referencias
            prevDialogueIndex.current = currentDialogueIndex;
            prevIsLeftSide.current = isLeftSide;
            prevCharacterName.current = characterInfo?.name;
        }
    }, [currentDialogueIndex, isLeftSide, characterInfo?.name]);
    const textContainerRef = useRef<HTMLDivElement>(null);
    const textElementRef = useRef<HTMLParagraphElement>(null) as React.RefObject<HTMLParagraphElement>;

    const [showScrollIndicator, setShowScrollIndicator] = useState(false);

    // Obtener tamaño de ventana
    const { width, height } = useWindowSize();
    console.log('[SceneCharacterBubble] Window size:', { width, height });
    // Calcular tamaño del avatar según el alto de la pantalla
    // Ahora: 55% del alto, mínimo 64px, máximo 480px
    const avatarHeight = Math.max(64, Math.min(Math.round(height * 0.55), 480));

    // Función para generar la URL del avatar con emoción
    const getAvatarUrl = () => {
        // Usar la información del personaje pendiente durante transiciones
        const activeCharacterInfo = pendingCharacterInfo || characterInfo;

        if (!activeCharacterInfo.avatar) return null;

        // Si no hay emoción actual, usar avatar base
        if (!currentExpression) {
            console.log('[getAvatarUrl] No current expression, using base avatar:', activeCharacterInfo.avatar);
            return activeCharacterInfo.avatar;
        }

        // Si hay una emoción, buscar en las expresiones disponibles
        if (activeCharacterInfo.expressions) {
            // Buscar la expresión que coincida con la emoción actual
            const matchingExpression = activeCharacterInfo.expressions.find(expr =>
                expr.emotion === currentExpression
            );

            if (matchingExpression) {
                // Usar el helper para generar la URL correcta
                const expressionUrl = getExpressionAvatarUrl(matchingExpression);
                console.log('[getAvatarUrl] Found matching expression:', {
                    emotion: currentExpression,
                    avatar_file_path: matchingExpression.avatar_file_path,
                    generated_url: expressionUrl
                });
                return expressionUrl;
            } else {
                console.log('[getAvatarUrl] No matching expression found for:', currentExpression,
                    'Available:', activeCharacterInfo.expressions.map(e => e.emotion));
            }
        }

        // Si no se encontró la expresión específica, usar avatar base
        console.log('[getAvatarUrl] Using base avatar as fallback:', activeCharacterInfo.avatar);
        return activeCharacterInfo.avatar;
    };

    const avatarUrl = getAvatarUrl();

    // Debug logs para el sistema de emociones
    useEffect(() => {
        const activeCharacterInfo = pendingCharacterInfo || characterInfo;
        console.log('[SceneCharacterBubble] Avatar emotion system:', {
            characterName: activeCharacterInfo?.name,
            baseAvatar: activeCharacterInfo?.avatar,
            currentExpression,
            availableExpressions: activeCharacterInfo?.expressions?.map(exp => ({
                emotion: exp.emotion,
                avatar_file_path: exp.avatar_file_path,
                generated_url: getExpressionAvatarUrl(exp),
                is_default: exp.is_default
            })) || [],
            finalAvatarUrl: avatarUrl,
        });
    }, [pendingCharacterInfo?.name, characterInfo?.name, pendingCharacterInfo?.avatar, characterInfo?.avatar, currentExpression, pendingCharacterInfo?.expressions, characterInfo?.expressions, avatarUrl]);

    useEffect(() => {
        const checkOverflow = () => {
            if (textContainerRef.current) {
                const { scrollHeight, clientHeight } = textContainerRef.current;
                setShowScrollIndicator(scrollHeight > clientHeight);
            }
        };

        // Verificar después de que el texto cambie o se cargue
        checkOverflow();

        window.addEventListener('resize', checkOverflow);
        return () => window.removeEventListener('resize', checkOverflow);
    }, [displayedText, isTextComplete]);

    // Efecto para hacer scroll automático mientras se escribe el texto
    useEffect(() => {
        if (textContainerRef.current && textElementRef.current && !isTextComplete) {
            const container = textContainerRef.current;
            const textElement = textElementRef.current;

            // Calcular la altura del texto actual
            const textHeight = textElement.scrollHeight;
            const containerHeight = container.clientHeight;

            // Si el texto es más alto que el contenedor, hacer scroll
            if (textHeight > containerHeight) {
                // Calcular el scroll necesario basado en la longitud del texto
                // Multiplica el scrollRatio para que el scroll avance más rápido
                const scrollRatio = displayedText.length / fullText.length;
                const maxScroll = textHeight - containerHeight;
                const extraMargin = 62; // px, ajusta según el tamaño de fuente/cursor
                const targetScroll = Math.min(maxScroll * scrollRatio * 1.5 + extraMargin, maxScroll);

                // Hacer scroll suave
                container.scrollTo({
                    top: targetScroll,
                    behavior: 'smooth'
                });
            }
        }
    }, [displayedText, fullText, isTextComplete]);

    // Efecto adicional para asegurar que el scroll llegue al final cuando el texto esté completo
    useEffect(() => {
        if (textContainerRef.current && isTextComplete) {
            const container = textContainerRef.current;

            // Pequeño delay para asegurar que el DOM se haya actualizado
            setTimeout(() => {
                container.scrollTo({
                    top: container.scrollHeight,
                    behavior: 'smooth'
                });
            }, 100);
        }
    }, [isTextComplete]);

    return (
        <div
            className={`w-full absolute ${currentSide ? 'left-0' : 'right-0 flex-row-reverse'} bottom-0 md:w-3/4 flex justify-baseline items-center ${className}`}
            style={{
                position: 'absolute',
                overflow: 'visible',
                zIndex: 10,
                background: 'none',
                opacity: isVisible ? 1 : 0,
                transition: 'opacity 200ms ease-in-out', // Transición CSS suave
            }}
        >
            {showContent && (
                <>
                    {/* Pseudo-elemento simulado con un div absoluto para el fondo */}
                    {/*   <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundImage: 'url(/bg/marcoDialogo.PNG)',
          backgroundSize: '100% 100%',
          backgroundPosition: 'center',
          backgroundOrigin: 'padding-box',
          backgroundRepeat: 'no-repeat',
          transform: isLeftSide ? 'none' : 'scaleX(-1)', // Voltea solo cuando no es lado izquierdo
          zIndex: -1, // Coloca el fondo detrás del contenido
        }}
      />
     */}

                    {/* Nombre del personaje con avatar (encima de la burbuja, con offset y sombra) */}
                    <div
                        className="md:w-2/12 flex justify-center items-end"
                    >
                        {/* Avatar del personaje */}
                        {avatarUrl ? (

                            <img
                                src={avatarUrl}
                                alt={`${isTextComplete} ${(pendingCharacterInfo || characterInfo).name}${currentExpression ? ` - ${currentExpression}` : ''}`}
                                className={`absolute bottom-0 md:w-fit ${currentSide ? 'left-0' : 'right-0'} ${
                                    isTextComplete 
                                        ? 'avatar-paused' 
                                        : currentSide 
                                            ? 'avatar-talking-left' 
                                            : 'avatar-talking-right'
                                }`}
                                style={{
                                    height: `${avatarHeight}px`,
                                    objectFit: 'contain',
                                    maxWidth: 'none',
                                    maxHeight: 'none',
                                    display: 'block',
                                    // Aplicar flip solo cuando está pausado (para mantener la posición correcta)
                                    transform: isTextComplete && currentSide ? 'scaleX(-1)' : isTextComplete ? 'none' : undefined,
                                    // Efecto visual para simular pausa
                                    filter: isTextComplete
                                        ? 'grayscale(1) brightness(0.1) contrast(4)'
                                        : 'none',
                                    transition: 'all 0.4s ease-in-out',
                                    opacity: isTextComplete ? 0 : 1,
                                }}
                                onError={(e) => {
                                    const activeCharacterInfo = pendingCharacterInfo || characterInfo;
                                    console.error('Error loading character avatar with expression:', {
                                        error: e,
                                        attemptedUrl: avatarUrl,
                                        currentExpression,
                                        characterName: activeCharacterInfo.name,
                                        baseAvatar: activeCharacterInfo.avatar
                                    });

                                    // Si falló la imagen con emoción, intentar con la imagen base
                                    if (currentExpression && activeCharacterInfo.avatar && avatarUrl !== activeCharacterInfo.avatar) {
                                        console.log('Trying base avatar:', activeCharacterInfo.avatar);
                                        e.currentTarget.src = activeCharacterInfo.avatar;
                                        return;
                                    }

                                    // Si también falla la imagen base, ocultar y mostrar fallback
                                    e.currentTarget.style.display = 'none';
                                    const fallback = e.currentTarget.nextElementSibling;
                                    if (fallback) {
                                        (fallback as HTMLElement).style.display = 'flex';
                                    }
                                }}
                            />
                        ) : null}
                        {/* Fallback icon - se muestra si no hay avatar o si falla la carga */}
                        {/* Se muestra si no hay avatar, o si la imagen de arriba falla y se oculta */}
                        <div className={`w-8 h-8 rounded-full bg-gray-200 border-2 border-gray-300 items-center justify-center ${avatarUrl ? 'hidden' : 'flex'}`}>
                            <User className="w-4 h-4 text-gray-500" />
                        </div>
                    </div>

                    {/* Texto y controles, centrados sobre el marco */}
                    <div className="relative flex flex-col items-center md:w-10/12 md:max-w-3xl w-full px-12 h-60 justify-center " style={{ zIndex: 1 }}>
                        <div ref={textContainerRef} className="min-h-[100px] max-h-[150px] w-full flex items-start max-w-lg overflow-y-auto scrollbar-hide scroll-smooth">
                            <SceneCharacterName name={(pendingCharacterInfo || characterInfo).name} className={`${avatarClassName} absolute ${currentSide ? 'left-0' : 'right-0'} -top-10   z-50`} />
                            {/* SVG decorativo de fondo tipo "burbuja de videojuego" - Nuevo diseño */}
                            <svg
                                viewBox="-67800 -124650 800 330"
                                width="100%"
                                height="100%"
                                style={{
                                    position: 'absolute',
                                    bottom: 0,
                                    left: 0,
                                    width: '100%',
                                    height: '100%',
                                    zIndex: -1,
                                    pointerEvents: 'none',
                                    transform: currentSide ? 'none' : 'scaleX(-1)', // Voltea solo cuando no es lado izquierdo
                                }}
                                preserveAspectRatio="none"
                            >
                                <defs>
                                    {/* Gradiente principal del nuevo diseño */}
                                    <linearGradient id="newBubbleGradient" x1="0" y1="0" x2="1" y2="0">
                                        <stop offset="0.01" stopColor="#9a6aff" />
                                        <stop offset="0.17" stopColor="#956cff" />
                                        <stop offset="0.35" stopColor="#8873ff" />
                                        <stop offset="0.53" stopColor="#727fff" />
                                        <stop offset="0.71" stopColor="#5390ff" />
                                        <stop offset="0.9" stopColor="#2ca5ff" />
                                        <stop offset="1" stopColor="#15b3ff" />
                                    </linearGradient>
                                    {/* Sombra mejorada */}
                                    <filter id="newBubbleShadow" x="-10%" y="-10%" width="120%" height="120%">
                                        <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#000" floodOpacity="0.3" />
                                    </filter>
                                </defs>
                                {/* Path principal del nuevo diseño */}
                                <path
                                    d="m -67753.835,-124397.92 c 0,0 -10.69,8.35 -10.69,11.31 0,2.96 -7.53,37.66 -7.53,37.66 l 228.63,-0.15 199.14,-0.17 c 0,0 18.54,-10.38 26.41,-0.74 l 136.63,1.05 c 0,0 18.03,-6.37 29.21,0 l 81.03,0.92 17.45,-112.67 c 0,0 -11.74,-11.5 -10.47,-13.73 1.27,-2.23 -0.77,-18.24 -0.77,-18.24 l 11.99,-13.89 c 0,0 20.88,-107.13 25.7,-109.1 4.83,-1.98 -143.98,-4.76 -145.76,-7.73 -1.78,-2.97 -135.52,8.41 -146.69,2.97 -11.17,-5.44 -24.13,-6.43 -24.13,-6.43 l -17.52,6.92 c 0,0 -34.38,-1.02 -52.29,-4.45 -17.9,-3.43 -75.97,-1.66 -75.97,-1.66 l -257.46,-2.5 -53.08,-4.94 c 0,0 11.17,20.89 11.17,24.23 0,3.34 4.51,59.58 4.51,59.58 l 4.06,5.93 0.63,11.12 3.31,81.33 7.87,15.33 -6.2,23.3 20.79,14.75 z"
                                    fill="url(#newBubbleGradient)"
                                    stroke="#2d2e83"
                                    strokeWidth="3"
                                    filter="url(#newBubbleShadow)"
                                />
                                {/* Path de borde/sombra */}
                                <path
                                    d="m -67753.835,-124400.39 c -3.39,2.66 -8.54,6.1 -10.32,10.14 -1.37,3.1 -1.38,7.49 -2.03,10.82 -1.85,9.36 -3.84,18.69 -5.86,28.01 -0.1,0.46 0,4.93 0,4.93 21.61,-0 43.23,-0 64.84,-0 38.5,-0 77,-0.1 115.5,-0.1 16.86,-0 33.72,-0 50.58,-0 29.09,-0 58.17,-0 87.26,-0.1 33.49,-0 66.98,-0.1 100.48,-0.1 2.75,0 5.92,0.44 8.64,0 0.85,-0.14 1.46,-0.52 2.29,-0.92 4.41,-2.1 9.32,-3.79 14.25,-3.91 2.44,-0.1 4.95,0.29 7.13,1.45 1.15,0.61 2.29,2.25 3.36,2.64 0.84,0.31 2.37,0 3.25,0 5.51,0 11.02,0.1 16.53,0.13 35.29,0.27 70.58,0.54 105.87,0.81 3.41,0 7.18,0.52 10.57,0.1 1.63,-0.21 3.27,-0.92 4.89,-1.3 6.1,-1.45 12.71,-2.22 18.89,-0.84 2.58,0.58 4.65,2.13 7.26,2.16 l 7.57,0.1 c 8.67,0.1 17.34,0.2 26.02,0.29 9.55,0.11 19.09,0.22 28.64,0.32 3.58,0 7.16,0.1 10.73,0.12 1.46,0 4.55,0.66 5.91,0.1 1.41,-0.62 1.27,-4.27 1.53,-5.97 1.06,-6.86 2.12,-13.71 3.18,-20.57 2.94,-18.97 5.88,-37.95 8.81,-56.92 l 3.36,-21.69 c 0.45,-2.89 1.1,-5.81 1.19,-8.74 0.03,-1.09 0.34,-2.82 -0.1,-3.79 -0.5,-1.1 -2.25,-2.28 -3.07,-3.15 -2.45,-2.59 -6.77,-6.27 -7.41,-9.97"
                                    fill="#2d2e83"
                                    strokeWidth="0"
                                    opacity="0.3"
                                />
                            </svg>

                            <div className="relative w-full h-full ">
                                {/* Texto oculto para reservar el espacio completo */}
                                <p
                                    className="absolute top-0 left-0 md:text-3xl text-xl px-3 pb-4 leading-relaxed font-bold text-white drop-shadow-lg  font-timonela-title invisible"
                                    style={{
                                        letterSpacing: '0.5px',
                                        lineHeight: '1.5',
                                        width: '100%',
                                        margin: 0,
                                        paddingRight: '1px'
                                    }}
                                    aria-hidden="true"
                                >
                                    {displayedText}
                                </p>
                                {/* Texto visible con efecto de tipeo */}
                                <p
                                    ref={textElementRef}
                                    className="absolute top-0 left-0 md:text-3xl text-xl px-3 pb-4 leading-relaxed font-bold text-white drop-shadow-lg  font-timonela-title"
                                    style={{
                                        color: textColor,
                                        textShadow: '1px 1px 4px #000a',
                                        letterSpacing: '0.5px',
                                        lineHeight: '1.5',
                                        width: '100%',
                                        margin: 0,
                                        display: 'inline-block', // Asegura que el cursor tenga espacio
                                        paddingRight: '1px' // Espacio para el cursor
                                    }}
                                >
                                    {displayedText}
                                    {!isTextComplete && <span className="animate-pulse">|</span>}
                                </p>
                            </div>
                        </div>

                        {/* ANCHOR controles de dialogo van aqui */}
                        {/* Botón continuar */}
                        <div className="flex justify-end">
                            <Button
                                onClick={() => {
                                    // DEBUG: log antes de llamar a onNext
                                    console.log('[SceneCharacterBubble] Button click', {
                                        currentDialogueIndex,
                                        totalDialogues,
                                        currentSceneIndex,
                                        totalScenes,
                                        isTextComplete,
                                        characterName: (pendingCharacterInfo || characterInfo)?.name,
                                    });
                                    onNext();
                                }}
                                disabled={!isTextComplete}
                                className={`bg-white text-purple-600 hover:bg-gray-100 absolute bottom-0 right-20 p-6  cursor-pointer z-30 font-semibold   rounded-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed ${isTextComplete ? 'animate-pulse' : 'animate-bounce'}`}
                            >
                                {(currentDialogueIndex < totalDialogues - 1 && !showScrollIndicator) ? (
                                    <>
                                        {/* Continuar */}
                                        <ChevronDown className="!h-12 !w-12" />
                                    </>
                                ) : currentSceneIndex < totalScenes - 1 ? (
                                    <>
                                        {/* Siguiente */}
                                        <ChevronRight className="!h-12 !w-12" />
                                    </>
                                ) : (
                                    <>
                                        {/* Empezar */}
                                        <ChevronRight className="!h-12 !w-12" />
                                    </>
                                )}
                            </Button>
                        </div>
                        {children}
                    </div>
                </>
            )}
        </div>
    );
};

export default SceneCharacterBubble;
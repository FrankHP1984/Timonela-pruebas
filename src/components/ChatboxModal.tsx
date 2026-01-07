import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { X, ArrowLeft, HelpCircle } from "lucide-react";
import { toast } from "sonner";
import {
  chatboxService,
  type ChatboxCategoryWithOptions,
  type ChatboxCategory,
  type ChatboxOption,
} from "@/services/chatbox.service";

interface ChatboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  challengeId: string;
  worldId: string;
}

type ConversationStep = "initial" | "categories" | "options" | "answer";

const ChatboxModal: React.FC<ChatboxModalProps> = ({
  isOpen,
  onClose,
  challengeId,
  worldId,
}) => {
  const [categories, setCategories] = useState<ChatboxCategoryWithOptions[]>(
    []
  );
  const [currentStep, setCurrentStep] = useState<ConversationStep>("initial");
  const [selectedCategory, setSelectedCategory] =
    useState<ChatboxCategory | null>(null);
  const [selectedOption, setSelectedOption] = useState<ChatboxOption | null>(
    null
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      loadChatboxContent();
    } else {
      resetState();
    }
  }, [isOpen, challengeId, worldId]);

  const resetState = () => {
    setCurrentStep("initial");
    setSelectedCategory(null);
    setSelectedOption(null);
    // No borramos las categorías para mantenerlas cargadas
  };

  const loadChatboxContent = async () => {
    setLoading(true);
    try {
      const content = await chatboxService.getChatboxContent(
        challengeId,
        worldId
      );
      setCategories(content);
    } catch (error) {
      console.error("Error loading chatbox content:", error);
      toast.error("Error al cargar el contenido de ayuda");
    } finally {
      setLoading(false);
    }
  };

  const handleInitialResponse = (needsHelp: boolean) => {
    if (needsHelp) {
      setCurrentStep("categories");
    } else {
      handleClose();
    }
  };

  const handleCategorySelect = (category: ChatboxCategory) => {
    setSelectedCategory(category);
    setCurrentStep("options");
  };

  const handleOptionSelect = (option: ChatboxOption) => {
    setSelectedOption(option);
    setCurrentStep("answer");
  };

  const handleBackToCategories = () => {
    setSelectedCategory(null);
    setCurrentStep("categories");
  };

  const handleBackToOptions = () => {
    setSelectedOption(null);
    setCurrentStep("options");
  };

  const handleBackToInitial = () => {
    setCurrentStep("initial");
    setSelectedCategory(null);
    setSelectedOption(null);
  };

  const handleClose = () => {
    setCurrentStep("initial");
    setSelectedCategory(null);
    setSelectedOption(null);
    setCategories([]);
    onClose();
  };

  const getCurrentOptions = () => {
    if (!selectedCategory) return [];
    const category = categories.find((cat) => cat.id === selectedCategory.id);
    return category?.options || [];
  };

  const renderInitialStep = () => (
    <div className="space-y-4">
      <div className="text-center py-2">
        <HelpCircle className="w-12 h-12 text-purple-500 mx-auto mb-3" />
        <h4 className="font-semibold text-gray-800 mb-2">
          ¡Hola! Soy Timonela
        </h4>
        <p className="text-gray-600 text-sm">¿Necesitas ayuda con este reto?</p>
      </div>

      <div className="space-y-3">
        <Button
          className="w-full bg-purple-600 hover:bg-purple-700 text-white"
          onClick={() => handleInitialResponse(true)}
        >
          Sí, necesito ayuda
        </Button>
        <Button
          variant="outline"
          className="w-full"
          onClick={() => handleInitialResponse(false)}
        >
          No, gracias
        </Button>
      </div>
    </div>
  );

  const renderCategoriesStep = () => (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBackToInitial}
          className="text-purple-600 hover:text-purple-700 p-1"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <p className="text-purple-600 font-medium break-words">
          ¿En qué puedo ayudarte?
        </p>
      </div>

      {categories.length === 0 ? (
        <div className="text-center py-6 text-gray-500">
          <p className="mb-2">
            😅 Aún no hay opciones de ayuda configuradas para este reto.
          </p>
          <p className="text-sm">
            Pero no te preocupes, ¡puedes intentar resolver el reto por tu
            cuenta!
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {categories.map((category) => (
            <Button
              key={category.id}
              variant="outline"
              className="w-full justify-start text-left h-auto p-4 hover:bg-purple-50 hover:border-purple-200"
              onClick={() => handleCategorySelect(category)}
            >
              <div className="w-full overflow-hidden">
                <div className="font-medium text-sm truncate">
                  {category.label}
                </div>
                {category.description && (
                  <div className="text-xs text-gray-500 mt-1 truncate">
                    {category.description}
                  </div>
                )}
              </div>
            </Button>
          ))}
        </div>
      )}
    </div>
  );

  const renderOptionsStep = () => {
    const options = getCurrentOptions();

    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleBackToCategories}
            className="text-purple-600 hover:text-purple-700 p-1"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <p className="text-purple-600 font-medium break-words">
              {selectedCategory?.label}
            </p>
            <p className="text-xs text-gray-500">Selecciona una pregunta:</p>
          </div>
        </div>

        {options.length === 0 ? (
          <div className="text-center py-6 text-gray-500">
            <p>No hay preguntas disponibles en esta categoría.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {options.map((option) => (
              <Button
                key={option.id}
                variant="outline"
                className="w-full justify-start text-left h-auto p-3 hover:bg-purple-50 hover:border-purple-200"
                onClick={() => handleOptionSelect(option)}
              >
                <span className="text-sm truncate w-full">
                  {option.question}
                </span>
              </Button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderAnswerStep = () => (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBackToOptions}
          className="text-purple-600 hover:text-purple-700 p-1"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <p className="text-sm text-gray-600 break-words">
          Respuesta de Timonela:
        </p>
      </div>

      <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg p-4 border border-purple-100 w-full overflow-hidden">
        <h4 className="font-semibold mb-3 text-gray-800 break-words break-all">
          {selectedOption?.question}
        </h4>
        <div
          className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap break-words text-justify"
          style={{ hyphens: "auto" }}
        >
          {selectedOption?.answer}
        </div>
      </div>

      <div className="text-center py-4">
        <p className="text-sm text-gray-600 mb-3">¿Necesitas más ayuda?</p>
        <div className="space-y-2">
          <Button
            variant="outline"
            className="w-full"
            onClick={handleBackToCategories}
          >
            Sí, otra pregunta
          </Button>
          <Button
            className="w-full bg-purple-600 hover:bg-purple-700 text-white"
            onClick={handleClose}
          >
            No, ya entendí
          </Button>
        </div>
      </div>
    </div>
  );

  const renderCurrentStep = () => {
    if (loading) {
      return (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-2"></div>
          <p className="text-gray-600">Cargando...</p>
        </div>
      );
    }

    switch (currentStep) {
      case "initial":
        return renderInitialStep();
      case "categories":
        return renderCategoriesStep();
      case "options":
        return renderOptionsStep();
      case "answer":
        return renderAnswerStep();
      default:
        return renderInitialStep();
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop opcional - se puede hacer clic para cerrar */}
      <div className="fixed inset-0 z-40 bg-black/10" onClick={handleClose} />

      {/* Chat box en esquina inferior derecha */}
      <div className="fixed bottom-4 right-4 z-50">
        <div className="bg-white rounded-lg shadow-2xl border border-gray-200 w-80 max-h-[70vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-300">
          {/* Header con avatar de Timonela */}
          <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-t-lg">
            <img
              src="/characters/timonelaProfile.png"
              alt="Timonela"
              className="w-10 h-10 rounded-full border-2 border-white object-cover"
              onError={(e) => {
                // Fallback si no encuentra la imagen
                e.currentTarget.src = "/logo/logo.png";
              }}
            />
            <div className="flex-1">
              <h3 className="font-semibold text-sm">Timonela</h3>
              <p className="text-xs opacity-90">● Online</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClose}
              className="text-white hover:bg-white/20 p-1 h-auto"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Contenido scrolleable */}
          <div className="flex-1 overflow-y-auto p-4">
            {renderCurrentStep()}
          </div>
        </div>
      </div>
    </>
  );
};

export default ChatboxModal;

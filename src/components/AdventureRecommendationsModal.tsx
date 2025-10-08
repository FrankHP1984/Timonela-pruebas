import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ChallengeGroup } from '../types/recommendations';
import { AdventureRecommendationsService } from '../services/adventure-recommendations.service';
import { RecommendationsByChallenge } from './RecommendationsByChallenge';

interface AdventureRecommendationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  attemptId: string;
  adventureName?: string;
  extraButton?: React.ReactNode;
}

export const AdventureRecommendationsModal: React.FC<AdventureRecommendationsModalProps> = ({
  isOpen,
  onClose,
  attemptId,
  adventureName = 'Aventura',
  extraButton
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [challengeGroups, setChallengeGroups] = useState<ChallengeGroup[]>([]);
  const [totalRecommendations, setTotalRecommendations] = useState(0);
  const [challengesAnalyzed, setChallengesAnalyzed] = useState(0);

  useEffect(() => {
    if (isOpen && attemptId) {
      fetchRecommendations();
    }
  }, [isOpen, attemptId]);

  const fetchRecommendations = async () => {
    if (!attemptId) return;

    setLoading(true);
    setError(null);

    try {
      const response = await AdventureRecommendationsService.getRecommendations(attemptId);
      
      if (response.success) {
        const groups = AdventureRecommendationsService.groupRecommendationsByChallenge(response.recommendations);
        setChallengeGroups(groups);
        setTotalRecommendations(response.total_recommendations);
        setChallengesAnalyzed(response.challenges_analyzed);
      } else {
        setError('No se pudieron obtener las recomendaciones');
      }
    } catch (err) {
      console.error('Error fetching recommendations:', err);
      setError(err instanceof Error ? err.message : 'Error desconocido al obtener las recomendaciones');
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => {
    fetchRecommendations();
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
          <p className="text-gray-600">Generando recomendaciones personalizadas...</p>
          <p className="text-sm text-gray-500 mt-2">Esto puede tomar unos momentos</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="text-center py-12">
          <div className="mb-4">
            <svg className="mx-auto h-12 w-12 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.728-.833-2.498 0L4.316 15.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Error al cargar recomendaciones</h3>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={handleRetry}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
          >
            Reintentar
          </button>
        </div>
      );
    }

    if (challengeGroups.length === 0) {
      return (
        <div className="text-center py-12">
          <div className="mb-4">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No hay recomendaciones disponibles</h3>
          <p className="text-gray-600">No se encontraron respuestas para generar recomendaciones en esta aventura.</p>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Resumen estadístico */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-medium text-blue-900">Resumen de Recomendaciones</h4>
              <p className="text-sm text-blue-700 mt-1">
                {totalRecommendations} recomendaciones generadas para {challengesAnalyzed} desafíos
              </p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-blue-600">{challengeGroups.length}</div>
              <div className="text-xs text-blue-600">Desafíos</div>
            </div>
          </div>
        </div>

        {/* Recomendaciones por desafío */}
        <div className="space-y-6">
          {challengeGroups.map((challengeGroup) => (
            <RecommendationsByChallenge
              key={challengeGroup.challenge_id}
              challengeGroup={challengeGroup}
            />
          ))}
        </div>
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl w-full max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            Recomendaciones Personalizadas
          </DialogTitle>
          <DialogDescription>
            {adventureName}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-6">
          {renderContent()}
        </div>

        {extraButton && (
          <div className="pt-4">{extraButton}</div>
        )}

        {!loading && !error && challengeGroups.length > 0 && (
          <div className="border-t pt-6">
            <div className="flex justify-between items-center">
              <p className="text-sm text-gray-600">
                💡 Estas recomendaciones han sido generadas por IA para ayudarte a mejorar tu aprendizaje.
              </p>
              <button
                onClick={onClose}
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

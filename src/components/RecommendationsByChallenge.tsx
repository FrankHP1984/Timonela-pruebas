import React, { useEffect } from 'react';
import { ChallengeGroup } from '../types/recommendations';
import { RecommendationCard } from './RecommendationCard';

interface RecommendationsByChallengeProps {
  challengeGroup: ChallengeGroup;
}

export const RecommendationsByChallenge: React.FC<RecommendationsByChallengeProps> = ({ 
  challengeGroup 
}) => {
  const getMechanicTypeLabel = (mechanicType: string) => {
    switch (mechanicType) {
      case 'quiz':
        return 'Quiz';
      case 'drag_drop':
        return 'Arrastrar y Soltar';
      case 'point_click':
        return 'Punto y Click';
      case 'reflection':
        return 'Reflexión';
      case 'pause':
        return 'Pausa';
      default:
        return mechanicType;
    }
  };
  
  useEffect(() => {
    console.log(`Rendering recommendations for challenge: ${challengeGroup}`,challengeGroup);
  }, []);
  const getScoreColor = (percentage: number) => {
    if (percentage >= 80) return 'text-green-600 bg-green-100';
    if (percentage >= 60) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  return (
    <div className="mb-8">
      {/* Header del desafío */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              {challengeGroup.challenge_name}
            </h3>
            <p className="text-sm text-gray-600">
              Tipo: {getMechanicTypeLabel(challengeGroup.mechanic_type)}
            </p>
          </div>
          
          <div className="text-right">
            <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getScoreColor(challengeGroup.score_percentage)}`}>
              {challengeGroup.score_percentage}%
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {challengeGroup.correct_count} de {challengeGroup.total_count} correctas
            </p>
          </div>
        </div>
      </div>

      {/* Recomendaciones de las preguntas */}
      <div className="space-y-0">
        {challengeGroup.questions.map((recommendation, index) => (
          <RecommendationCard
            key={`${recommendation.challenge_id}-${recommendation.question_id || index}`}
            recommendation={recommendation}
            index={index}
          />
        ))}
      </div>
    </div>
  );
};

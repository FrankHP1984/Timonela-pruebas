import React from 'react';
import { ChallengeRecommendationsResponse } from '../types/challenge-recommendations';

interface ChallengeRecommendationsDisplayProps {
  recommendations: ChallengeRecommendationsResponse;
  showTitle?: boolean;
}

export const ChallengeRecommendationsDisplay: React.FC<ChallengeRecommendationsDisplayProps> = ({
  recommendations,
  showTitle = true
}) => {
  if (!recommendations || recommendations.recommendations.length === 0) {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <p className="text-gray-600 text-sm">No hay recomendaciones disponibles para este reto.</p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-4">
      {showTitle && (
        <div className="border-b border-gray-200 pb-3">
          <h3 className="text-lg font-semibold text-gray-900">
            {recommendations.challenge_name}
          </h3>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-sm text-gray-500">
              Mecánica: {recommendations.mechanic_type}
            </span>
{/*             {recommendations.questions_with_data > 0 && (
              <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">
                {recommendations.questions_with_data} con datos de 10+ estudiantes
              </span>
            )} */}
          </div>
        </div>
      )}

      <div className="space-y-3">
        {recommendations.recommendations.map((rec, index) => (
          <div
            key={rec.question_id || `mechanic-${index}`}
            className={`border rounded-lg p-3 ${
              rec.has_enough_data 
                ? 'border-blue-200 bg-blue-50' 
                : 'border-orange-200 bg-orange-50'
            }`}
          >
            {rec.question_text && (
              <div className="mb-2">
                <h4 className="text-sm font-medium text-gray-800">
                  Pregunta {index + 1}
                </h4>
                <p className="text-sm text-gray-600">
                  "{rec.question_text}"
                </p>
              </div>
            )}

            <div className="flex items-start gap-2">
              <div className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                rec.has_enough_data 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-orange-600 text-white'
              }`}>
                {rec.has_enough_data ? '✓' : '!'}
              </div>
              
              <div className="flex-1">
                <p className="text-sm text-gray-800 leading-relaxed">
                  {rec.recommendation}
                </p>
                
                <div className="mt-2">
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    rec.has_enough_data 
                      ? 'bg-blue-100 text-blue-800' 
                      : 'bg-orange-100 text-orange-800'
                  }`}>
                    {rec.has_enough_data 
                      ? 'Basado en datos de otros 10 estudiantes' 
                      : 'Consejo general'
                    }
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Resumen estadístico */}
      {recommendations.total_questions > 0 && (
        <div className="border-t border-gray-200 pt-3">
          <div className="flex justify-between items-center text-sm text-gray-600">
            <span>Total de preguntas: {recommendations.total_questions}</span>
            {/* <div className="flex gap-4">
              <span className="text-blue-600">
                Con datos: {recommendations.questions_with_data}
              </span>
              <span className="text-orange-600">
                Sin datos: {recommendations.questions_without_data}
              </span>
            </div> */}
          </div>
        </div>
      )}
    </div>
  );
};

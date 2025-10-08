import React from 'react';
import { QuestionRecommendation } from '../types/recommendations';

interface RecommendationCardProps {
  recommendation: QuestionRecommendation;
  index: number;
}

export const RecommendationCard: React.FC<RecommendationCardProps> = ({ 
  recommendation, 
  index 
}) => {
  const getCorrectnessIcon = (isCorrect: boolean) => {
    if (isCorrect) {
      return (
        <div className="flex-shrink-0 w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
          <svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
        </div>
      );
    } else {
      return (
        <div className="flex-shrink-0 w-6 h-6 bg-red-100 rounded-full flex items-center justify-center">
          <svg className="w-4 h-4 text-red-600" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </div>
      );
    }
  };

  const getBorderColor = (isCorrect: boolean) => {
    return isCorrect ? 'border-green-200' : 'border-red-200';
  };

  const getBackgroundColor = (isCorrect: boolean) => {
    return isCorrect ? 'bg-green-50' : 'bg-red-50';
  };

  return (
    <div className={`border ${getBorderColor(recommendation.is_correct)} ${getBackgroundColor(recommendation.is_correct)} rounded-lg p-4 mb-4`}>
      <div className="flex items-start space-x-3">
        {getCorrectnessIcon(recommendation.is_correct)}
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-medium text-gray-900">
              Pregunta {index + 1}
            </h4>
            <span className={`text-xs px-2 py-1 rounded-full ${
              recommendation.is_correct 
                ? 'bg-green-100 text-green-800' 
                : 'bg-red-100 text-red-800'
            }`}>
              {recommendation.is_correct ? 'Correcta' : 'Incorrecta'}
            </span>
          </div>
          
          {recommendation.question_text && (
            <p className="text-sm text-gray-700 mb-2">
              <span className="font-medium">Pregunta:</span> {recommendation.question_text}
            </p>
          )}
          
          <p className="text-sm text-gray-700 mb-3">
            <span className="font-medium">Tu respuesta:</span> {recommendation.user_answer}
          </p>
          
          <div className="bg-white border border-gray-200 rounded-md p-3">
            <p className="text-sm text-gray-900">
              <span className="font-medium text-blue-600">💡 Recomendación:</span>
            </p>
            <p className="text-sm text-gray-700 mt-1">
              {recommendation.recommendation}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

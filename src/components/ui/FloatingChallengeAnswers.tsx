import React from "react";
import { Button } from "../ui/button";
import { MessageCircle } from "lucide-react";

interface FloatingChallengeAnswersProps {
  onClick?: () => void;
  title?: string;
}

const FloatingChallengeAnswers: React.FC<FloatingChallengeAnswersProps> = ({
  onClick,
  title = "Ver respuestas",
}) => (
  <Button
    variant="secondary"
    className="fixed bottom-4 right-18 text-white h-12 shadow-lg hover:scale-105 z-50 text-md cursor-pointer"
    title={title}
    style={{
      boxShadow: "0 0 16px 0 #fde68a",
    }}
    onClick={onClick}
  >
    <MessageCircle fill="white" className="w-6! h-6!" />
  </Button>
);

export default FloatingChallengeAnswers;

import React from 'react'
import { Button } from '../ui/button'
import { MessageSquare } from 'lucide-react'

interface FloatingChatButtonProps {
  onClick?: () => void
  title?: string
}

const FloatingChatButton: React.FC<FloatingChatButtonProps> = ({
  onClick,
  title = 'Ver chat de ayuda',
}) => (
  <Button
    variant="primary"
    className="fixed bottom-4 right-4 text-white w-12 h-12 shadow-lg hover:scale-105 z-50"
    title={title}
    style={{
      boxShadow: '0 0 16px 0 #fde68a',
    }}
    onClick={onClick}
  >
    <MessageSquare fill="white" className="w-6! h-6!" />
  </Button>
)

export default FloatingChatButton

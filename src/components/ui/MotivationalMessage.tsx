import React from 'react'

interface MotivationalMessageProps {
  text: string
  show: boolean
  isCorrect: boolean
  className?: string
}

const MotivationalMessage: React.FC<MotivationalMessageProps> = ({ text, show, isCorrect, className = '' }) => {
  if (!show) return null

  const textGradient = isCorrect
    ? 'bg-gradient-to-br from-[#FAFAFA] from-10% via-[#18B1FF] via-30% to-[#986BFF] to-90%'
    : 'bg-gradient-to-br from-[#DD2626] to-[#BB35DD]'

  const strokeColor = isCorrect ? '#243877' : '#FFFFFF'

  return (
    <div
      className={`pointer-events-none select-none fixed z-50 right-2 bottom-2 md:right-8 md:bottom-8 rotate-[-8deg] animate-bounce ${textGradient} bg-clip-text text-transparent text-2xl md:text-6xl font-normal font-timonela-effect leading-[110px] ${className}`}
      style={{
        filter: 'drop-shadow(4px 8px 8px #000)',
        WebkitTextStroke: `4px ${strokeColor}`,
      }}
    >
      {text}
    </div>
  )
}

export default MotivationalMessage;

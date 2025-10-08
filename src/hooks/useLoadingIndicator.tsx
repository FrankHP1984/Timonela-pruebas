import { ReactNode } from 'react'

interface LoadingConfig {
  text?: string
  size?: 'sm' | 'md' | 'lg'
}

export function useLoadingIndicator(defaultConfig?: LoadingConfig) {
  const getLoadingComponent = (config?: LoadingConfig): ReactNode => {
    const finalConfig = { ...defaultConfig, ...config }
    
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="flex flex-col items-center gap-2">
          <div className={`
            animate-spin rounded-full border-t-2 border-primary
            ${finalConfig.size === 'sm' ? 'h-4 w-4 border-2' : ''}
            ${finalConfig.size === 'md' || !finalConfig.size ? 'h-6 w-6 border-2' : ''}
            ${finalConfig.size === 'lg' ? 'h-8 w-8 border-4' : ''}
          `} />
          {finalConfig.text && (
            <p className="text-muted-foreground text-sm">{finalConfig.text}</p>
          )}
        </div>
      </div>
    )
  }

  return { getLoadingComponent }
}
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const spinnerVariants = cva(
  'animate-spin rounded-full border-t-2',
  {
    variants: {
      variant: {
        default: 'border-primary',
        secondary: 'border-secondary',
        destructive: 'border-destructive',
      },
      size: {
        default: 'h-6 w-6 border-2',
        sm: 'h-4 w-4 border-2',
        lg: 'h-8 w-8 border-4',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

interface LoadingSpinnerProps extends VariantProps<typeof spinnerVariants> {
  text?: string
  className?: string
  containerClassName?: string
}

export function LoadingSpinner({ 
  text, 
  variant, 
  size, 
  className,
  containerClassName 
}: LoadingSpinnerProps) {
  return (
    <div className={cn("flex flex-col items-center gap-2", containerClassName)}>
      <div className={cn(spinnerVariants({ variant, size }), className)} />
      {text && (
        <p className="text-muted-foreground text-sm">{text}</p>
      )}
    </div>
  )
}

interface FullPageSpinnerProps extends LoadingSpinnerProps {}

export function FullPageSpinner(props: FullPageSpinnerProps) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <LoadingSpinner {...props} />
    </div>
  )
}
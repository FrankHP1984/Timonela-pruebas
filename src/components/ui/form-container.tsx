import { ReactNode } from 'react'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from './card'
import { Alert, AlertDescription } from './alert'

interface FormContainerProps {
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
  error?: string | null
  errorAction?: ReactNode
  success?: boolean
  successMessage?: string
  className?: string
}

export function FormContainer({
  title,
  subtitle,
  children,
  footer,
  error,
  errorAction,
  success,
  successMessage,
  className = 'w-full max-w-lg border-0'
}: FormContainerProps) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="self-stretch text-left justify-start text-white text-4xl font-bold [text-shadow:_2px_4px_0px_rgb(0_0_0_/_1.00)] font-timonela-title letter-stroke ">{title}</CardTitle>
        {subtitle && (
          <p className="self-stretch text-left justify-start text-slate-900 text-2xl font-bold font-timonela-title">{subtitle}</p>
        )}
        {error && (
          <>
            <Alert className="mt-4 bg-destructive/10 border-destructive/20">
              <AlertDescription className="text-destructive">
                {error}
              </AlertDescription>
            </Alert>
            {errorAction && (
              <div className="mt-4">
                {errorAction}
              </div>
            )}
          </>
        )}
        {success && successMessage && (
          <Alert className="mt-4 bg-green-50 border-green-200">
            <AlertDescription className="text-green-800">
              {successMessage}
            </AlertDescription>
          </Alert>
        )}
      </CardHeader>
      <CardContent>{children}</CardContent>
      {footer && <CardFooter className="flex justify-center">{footer}</CardFooter>}
    </Card>
  )
}
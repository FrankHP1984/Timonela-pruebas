import { useState, useCallback } from 'react'
import { z } from 'zod'

interface ValidationOptions<T> {
  schema: z.ZodSchema<T>
  onSuccess?: (data: T) => void | Promise<void>
  onError?: (error: z.ZodError) => void
}

export function useFormValidation<T>({ schema, onSuccess, onError }: ValidationOptions<T>) {
  const [errors, setErrors] = useState<Record<string, string[]>>({})

  const validate = useCallback(async (data: unknown) => {
    try {
      const validatedData = await schema.parseAsync(data)
      setErrors({})
      onSuccess?.(validatedData)
      return { success: true, data: validatedData }
    } catch (error) {
      if (error instanceof z.ZodError) {
        const formattedErrors: Record<string, string[]> = {}
        error.errors.forEach((err) => {
          const path = err.path.join('.')
          if (!formattedErrors[path]) {
            formattedErrors[path] = []
          }
          formattedErrors[path].push(err.message)
        })
        setErrors(formattedErrors)
        onError?.(error)
        return { success: false, errors: formattedErrors }
      }
      throw error
    }
  }, [schema, onSuccess, onError])

  const getFieldError = useCallback((fieldName: string): string | undefined => {
    const fieldErrors = errors[fieldName]
    return fieldErrors?.[0]
  }, [errors])

  const clearErrors = useCallback(() => {
    setErrors({})
  }, [])

  const hasErrors = Object.keys(errors).length > 0

  return {
    validate,
    getFieldError,
    clearErrors,
    errors,
    hasErrors
  }
}
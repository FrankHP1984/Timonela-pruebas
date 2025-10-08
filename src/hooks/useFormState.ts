import { useState } from 'react'

interface FormState {
  isLoading: boolean
  error: string | null
  success: boolean
}

export function useFormState(initialState: Partial<FormState> = {}) {
  const [state, setState] = useState<FormState>({
    isLoading: false,
    error: null,
    success: false,
    ...initialState
  })

  const startSubmitting = () => {
    setState(prev => ({
      ...prev,
      isLoading: true,
      error: null,
      success: false
    }))
  }

  const handleError = (error: any) => {
    setState(prev => ({
      ...prev,
      isLoading: false,
      error: error.message || 'Ha ocurrido un error',
      success: false
    }))
  }

  const handleSuccess = () => {
    setState(prev => ({
      ...prev,
      isLoading: false,
      error: null,
      success: true
    }))
  }

  const reset = () => {
    setState({
      isLoading: false,
      error: null,
      success: false
    })
  }

  return {
    ...state,
    startSubmitting,
    handleError,
    handleSuccess,
    reset
  }
}
import { useState } from 'react'

interface LoadingState {
  isLoading: boolean
  error: string | null
  data: any | null
}

export function useLoadingState<T>(initialData: T | null = null) {
  const [state, setState] = useState<LoadingState>({
    isLoading: true,
    error: null,
    data: initialData
  })

  const startLoading = () => {
    setState(prev => ({
      ...prev,
      isLoading: true,
      error: null
    }))
  }

  const setError = (error: any) => {
    setState(prev => ({
      ...prev,
      isLoading: false,
      error: error.message || 'Ha ocurrido un error',
      data: null
    }))
  }

  const setData = (data: T) => {
    setState({
      isLoading: false,
      error: null,
      data
    })
  }

  const reset = () => {
    setState({
      isLoading: false,
      error: null,
      data: initialData
    })
  }

  return {
    ...state,
    startLoading,
    setError,
    setData,
    reset
  }
}
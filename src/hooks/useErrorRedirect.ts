import { useNavigate } from 'react-router-dom'

type ErrorType = 'unauthorized' | 'not-found' | 'invalid-role' | 'server-error'

interface ErrorConfig {
  path: string
  state?: Record<string, unknown>
}

const defaultErrorRoutes: Record<ErrorType, ErrorConfig> = {
  'unauthorized': { path: '/login' },
  'not-found': { path: '/404' },
  'invalid-role': { path: '/404-role' },
  'server-error': { path: '/500' }
}

export function useErrorRedirect(customRoutes?: Partial<Record<ErrorType, ErrorConfig>>) {
  const navigate = useNavigate()
  const errorRoutes = { ...defaultErrorRoutes, ...customRoutes }

  const redirectToError = (type: ErrorType, state?: Record<string, unknown>) => {
    const config = errorRoutes[type]
    navigate(config.path, { 
      state: { ...config.state, ...state },
      replace: true 
    })
  }

  const redirectWithMessage = (path: string, message: string) => {
    navigate(path, {
      state: { message },
      replace: true
    })
  }

  return {
    redirectToError,
    redirectWithMessage,
    redirectToUnauthorized: (state?: Record<string, unknown>) => 
      redirectToError('unauthorized', state),
    redirectToNotFound: (state?: Record<string, unknown>) => 
      redirectToError('not-found', state),
    redirectToInvalidRole: (state?: Record<string, unknown>) => 
      redirectToError('invalid-role', state),
    redirectToServerError: (state?: Record<string, unknown>) => 
      redirectToError('server-error', state)
  }
}
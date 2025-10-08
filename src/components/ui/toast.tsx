import { useState, useEffect } from 'react'

interface ToastMessage {
  id: string
  message: string
  type: 'success' | 'error' | 'info'
}

let toastQueue: ToastMessage[] = []
let setToastQueue: ((queue: ToastMessage[]) => void) | null = null

const generateId = () => Math.random().toString(36).substr(2, 9)

export const toast = {
  success: (message: string) => {
    const id = generateId()
    const newToast: ToastMessage = { id, message, type: 'success' }
    toastQueue = [...toastQueue, newToast]
    if (setToastQueue) {
      setToastQueue([...toastQueue])
    }
    setTimeout(() => {
      toastQueue = toastQueue.filter(t => t.id !== id)
      if (setToastQueue) {
        setToastQueue([...toastQueue])
      }
    }, 3000)
  },
  error: (message: string) => {
    const id = generateId()
    const newToast: ToastMessage = { id, message, type: 'error' }
    toastQueue = [...toastQueue, newToast]
    if (setToastQueue) {
      setToastQueue([...toastQueue])
    }
    setTimeout(() => {
      toastQueue = toastQueue.filter(t => t.id !== id)
      if (setToastQueue) {
        setToastQueue([...toastQueue])
      }
    }, 3000)
  },
  info: (message: string) => {
    const id = generateId()
    const newToast: ToastMessage = { id, message, type: 'info' }
    toastQueue = [...toastQueue, newToast]
    if (setToastQueue) {
      setToastQueue([...toastQueue])
    }
    setTimeout(() => {
      toastQueue = toastQueue.filter(t => t.id !== id)
      if (setToastQueue) {
        setToastQueue([...toastQueue])
      }
    }, 3000)
  }
}

export const ToastContainer = () => {
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  useEffect(() => {
    setToastQueue = setToasts
    setToasts([...toastQueue])
    return () => {
      setToastQueue = null
    }
  }, [])

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`
            max-w-sm p-4 rounded-lg shadow-lg transform transition-all duration-300 
            ${toast.type === 'success' ? 'bg-green-100 text-green-800 border border-green-200' : ''}
            ${toast.type === 'error' ? 'bg-red-100 text-red-800 border border-red-200' : ''}
            ${toast.type === 'info' ? 'bg-blue-100 text-blue-800 border border-blue-200' : ''}
          `}
        >
          <p className="text-sm font-medium">{toast.message}</p>
        </div>
      ))}
    </div>
  )
}

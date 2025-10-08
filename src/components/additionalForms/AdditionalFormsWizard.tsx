import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { AdditionalFormsService } from '@/services/additionalForms.service'
import { Step1Form, Step1FormValues } from './Step1Form'
import { Step2Form, Step2FormValues } from './Step2Form'
import { Step3Form, Step3FormValues } from './Step3Form'
import { Step4Form, Step4FormValues } from './Step4Form'
import { Skeleton } from '@/components/ui/skeleton'
import { Card, CardContent } from '@/components/ui/card'
import { AuthPageContainer } from '../ui/auth-page-container'
import { FormContainer } from '../ui/form-container'

interface AdditionalFormsWizardProps {
  onComplete: () => void
}

export function AdditionalFormsWizard({ onComplete }: AdditionalFormsWizardProps) {
  const { user, checkAdditionalFormStatus } = useAuth()
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [formData, setFormData] = useState<{
    step1?: Step1FormValues
    step2?: Step2FormValues
    step3?: Step3FormValues
    step4?: Step4FormValues
  }>({})

  const additionalFormsService = new AdditionalFormsService()

  // Cargar datos existentes al inicializar
  useEffect(() => {
    async function loadExistingData() {
      if (!user?.id) return

      try {
        const { data, error } = await additionalFormsService.getAdditionalForm(user.id)

        if (error) {
          console.error('Error al cargar datos existentes:', error)
          return
        }

        if (data) {
          // Convertir datos de la BD a formato del formulario
          setFormData({
            step1: {
              gender: data.gender || ''
            },
            step2: {
              abilities: data.abilities || [],
              abilities_other: data.abilities_other || '',
              personal_state: data.personal_state || '',
              personal_state_other: data.personal_state_other || ''
            },
            step3: {
              influence_of_others: data.influence_of_others || '',
              guidance_needs: data.guidance_needs || [],
              guidance_needs_other: data.guidance_needs_other || ''
            },
            step4: {
              interest_topics: data.interest_topics || []
            }
          })

          // Determinar en qué paso empezar basado en los datos existentes
          if (!data.gender) {
            setCurrentStep(1)
          } else if (!data.abilities || data.abilities.length === 0 || !data.personal_state) {
            setCurrentStep(2)
          } else if (!data.influence_of_others || !data.guidance_needs || data.guidance_needs.length === 0) {
            setCurrentStep(3)
          } else if (!data.interest_topics || data.interest_topics.length === 0) {
            setCurrentStep(4)
          } else {
            // El formulario está completo, actualizar estado de autenticación
            await checkAdditionalFormStatus()
            onComplete()
            return
          }
        }
      } finally {
        setIsLoading(false)
      }
    }

    loadExistingData()
  }, [user?.id])

  const handleStep1Next = (data: Step1FormValues) => {
    setFormData(prev => ({ ...prev, step1: data }))
    setCurrentStep(2)
  }

  const handleStep2Next = (data: Step2FormValues) => {
    setFormData(prev => ({ ...prev, step2: data }))
    setCurrentStep(3)
  }

  const handleStep3Next = (data: Step3FormValues) => {
    setFormData(prev => ({ ...prev, step3: data }))
    setCurrentStep(4)
  }

  const handleStep4Complete = async (data: Step4FormValues) => {
    setFormData(prev => ({ ...prev, step4: data }))

    // Actualizar estado de autenticación después de completar
    await checkAdditionalFormStatus()

    onComplete()
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <Card className="w-full max-w-2xl mx-auto">
          <CardContent className="p-6">
            <div className="space-y-4">
              <Skeleton className="h-8 w-3/4 mx-auto" />
              <Skeleton className="h-4 w-1/2 mx-auto" />
              <div className="space-y-3 mt-8">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!user?.id) {
    return null
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      {currentStep === 1 && (
        <AuthPageContainer variant='banner'>
          <FormContainer
            title="Cuéntanos un poco más sobre ti"
            subtitle=" Paso 1 de 4 - Identidad de género"
          >
            <Step1Form
              onNext={handleStep1Next}
              initialValues={formData.step1}
              studentId={user.id}
            />

          </FormContainer>
        </AuthPageContainer>
      )}

      {currentStep === 2 && (
        <AuthPageContainer variant='banner'>
          <FormContainer
            title="¿Cómo te describes según tus habilidades?"
            subtitle="Paso 2 de 4 - Habilidades y estado personal"
          >
            <Step2Form
              onNext={handleStep2Next}
              onBack={handleBack}
              initialValues={formData.step2}
              studentId={user.id}
            />
          </FormContainer>
        </AuthPageContainer>
      )}

      {currentStep === 3 && (
        <AuthPageContainer variant='banner'>
          <FormContainer
            title="Queremos conocerte mejor"
            subtitle="Paso 3 de 4 - Orientación y toma de decisiones"
          >
            <Step3Form
              onNext={handleStep3Next}
              onBack={handleBack}
              initialValues={formData.step3}
              studentId={user.id}
            />
          </FormContainer>
        </AuthPageContainer>

      )}

      {currentStep === 4 && (
        <AuthPageContainer variant='banner'>
          <FormContainer
            title="¡Último paso!"
            subtitle="Paso 4 de 4 - Temas de interés"
          >
            <Step4Form
              onComplete={handleStep4Complete}
              onBack={handleBack}
              initialValues={formData.step4}
              studentId={user.id}
            />
          </FormContainer>
        </AuthPageContainer>
      )}
    </div>
  )
}

import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export default function PrivacyPolicyPage() {
  const navigate = useNavigate()

  const handleGoBack = () => {
    // Si hay historial previo, regresa
    if (window.history.length > 1) {
      navigate(-1)
    } else {
      // Si no hay historial (se abrió en nueva pestaña), va al registro
      navigate('/register')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200/60 p-8">
          {/* Header con botón de regresar */}
          <div className="flex items-center gap-4 mb-8">
            <Button
              onClick={handleGoBack}
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Regresar
            </Button>
            <h1 className="text-3xl font-bold text-slate-800">
              Política de Privacidad
            </h1>
          </div>

          {/* Contenido */}
          <div className="prose prose-slate max-w-none">
            <div className="space-y-6 text-slate-700">
              <p className="text-sm text-slate-500 italic">Última actualización: Agosto 2025</p>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">1. IDENTIDAD DEL RESPONSABLE DEL TRATAMIENTO</h2>
                <div className="bg-slate-50 p-4 rounded-lg">
                  <ul className="space-y-2">
                    <li><strong>Universidad de Jaén</strong></li>
                    <li><strong>CIF:</strong> Q7350003A</li>
                    <li><strong>Domicilio:</strong> Campus Las Lagunillas, s/n, 23071 Jaén, España</li>
                    <li><strong>Correo electrónico:</strong> <a href="mailto:timonela@ujaen.es" className="text-primary hover:underline">timonela@ujaen.es</a></li>
                    <li><strong>Delegado/a de Protección de Datos:</strong> <a href="mailto:dpo@ujaen.es" className="text-primary hover:underline">dpo@ujaen.es</a></li>
                  </ul>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">2. DATOS PERSONALES QUE SE RECOGEN</h2>
                <p>
                  Los datos personales que recopilamos incluyen:
                </p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>Nombre y apellidos</li>
                  <li>Edad (si se solicita)</li>
                  <li>Correo electrónico</li>
                  <li>Información anónima sobre la interacción con la App</li>
                </ul>
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 mt-4">
                  <p className="text-blue-800">
                    <strong>Importante:</strong> No se recogen datos especialmente protegidos.
                  </p>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">3. FINALIDAD DEL TRATAMIENTO</h2>
                <p>Los datos personales se utilizan para:</p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>Permitir el acceso individualizado a la App</li>
                  <li>Evaluar el progreso educativo</li>
                  <li>Generar estadísticas</li>
                  <li>Apoyar fines de investigación educativa</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">4. BASE LEGAL DEL TRATAMIENTO</h2>
                <p>El tratamiento de datos se fundamenta en:</p>
                <ul className="list-disc pl-6 space-y-2">
                  <li><strong>Consentimiento</strong> del usuario o su representante legal</li>
                  <li><strong>Interés público</strong> en el ámbito de la educación</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">5. CONSENTIMIENTO DE MENORES</h2>
                <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
                  <p className="text-amber-800">
                    <strong>Usuarios menores de 14 años:</strong> No podrán registrarse ni proporcionar datos sin el 
                    consentimiento de padres o tutores legales. La Universidad podrá solicitar prueba documental.
                  </p>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">6. PLAZOS DE CONSERVACIÓN</h2>
                <p>
                  Los datos se conservarán mientras el usuario esté activo en la plataforma y, posteriormente, 
                  solo de forma anonimizada con fines estadísticos o para cumplir con obligaciones legales.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">7. DESTINATARIOS DE LOS DATOS</h2>
                <p>
                  No se cederán a terceros salvo obligación legal o autorización expresa. Podrán ser tratados por encargados bajo contrato.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">8. TRANSFERENCIAS INTERNACIONALES</h2>
                <p>
No se realizan transferencias internacionales. Si ocurrieran, se comunicarán previamente con garantías adecuadas.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">9. DERECHOS DE LAS PERSONAS USUARIAS</h2>
                <p> Derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad. Ejercicio mediante solicitud al correo electrónico correspondiente.</p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">10. MEDIDAS DE SEGURIDAD</h2>
                <p>
                  La Universidad aplica medidas técnicas y organizativas para proteger los datos frente a accesos no autorizados o pérdida de información.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">11. CAMBIOS EN LA POLÍTICA DE PRIVACIDAD</h2>
                <p>
La Política podrá actualizarse por cambios legales o técnicos. Se notificará mediante la App.
                </p>
              </section>

            </div>
          </div>

          {/* Footer */}
          <div className="mt-8 pt-6 border-t border-slate-200">
            <div className="flex justify-between items-center">
              <p className="text-sm text-slate-500">
                Universidad de Jaén © 2025
              </p>
              <div className="flex gap-2">
                <Button
                  onClick={handleGoBack}
                  variant="outline"
                >
                  Regresar
                </Button>
                <Button
                  onClick={() => window.close()}
                  variant="secondary"
                >
                  Cerrar
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

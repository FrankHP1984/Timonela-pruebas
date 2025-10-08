import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export default function TermsAndConditionsPage() {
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
              Términos y Condiciones de Uso
            </h1>
          </div>

          {/* Contenido */}
          <div className="prose prose-slate max-w-none">
            <div className="space-y-6 text-slate-700">
              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">1. IDENTIFICACIÓN DEL RESPONSABLE</h2>
                <p>
                  La presente aplicación, denominada "Timonela" (en adelante, "la App"), es titularidad de la 
                  Universidad de Jaén, con CIF Q7350003A, domicilio en Campus Las Lagunillas, s/n, 23071 Jaén 
                  (España), e inscrita en el Registro de Universidades, Centros y Títulos del Ministerio de Universidades.
                </p>
                <p>
                  Para cualquier consulta relacionada con el uso de la App, puede dirigirse a la siguiente 
                  dirección de correo electrónico: <a href="mailto:timonela@ujaen.es" className="text-primary hover:underline">timonela@ujaen.es</a>.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">2. OBJETO</h2>
                <p>
                  Los presentes Términos y Condiciones regulan el acceso y uso de la App Timonela, una aplicación 
                  educativa interactiva desarrollada por la Universidad de Jaén con fines pedagógicos y de investigación, 
                  dirigida principalmente a usuarios entre 12 y 18 años.
                </p>
                <p>
                  La utilización de la App implica la aceptación plena y sin reservas de todas las cláusulas contenidas 
                  en este documento. En caso de no estar de acuerdo con su contenido, el usuario deberá abstenerse de usar la aplicación.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">3. CONDICIONES DE USO</h2>
                <ul className="list-disc pl-6 space-y-2">
                  <li>El uso de la App es gratuito y está exclusivamente destinado a fines educativos y de investigación.</li>
                  <li>El contenido está adaptado para adolescentes, abordando temas de interés pedagógico mediante dinámicas lúdicas e interactivas.</li>
                  <li>Queda prohibido cualquier uso con fines comerciales, ilícitos, o contrarios a la finalidad educativa de la aplicación.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">4. PROPIEDAD INTELECTUAL E INDUSTRIAL</h2>
                <p>
                  Todos los elementos incluidos en la App son propiedad intelectual de la Universidad de Jaén o de 
                  terceros con licencia concedida, y están protegidos por la legislación vigente en materia de propiedad 
                  intelectual e industrial.
                </p>
                <p>
                  Queda estrictamente prohibida su reproducción, distribución, comunicación pública, transformación o 
                  cualquier otra forma de explotación no autorizada, salvo autorización expresa y por escrito de sus titulares.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">5. PROTECCIÓN DE DATOS PERSONALES</h2>
                <p>
                  La App cumple con el Reglamento (UE) 2016/679 (RGPD) y la Ley Orgánica 3/2018 (LOPDGDD).
                </p>
                <p>
                  Se tratarán únicamente los datos necesarios para el uso educativo de la App. Se anonimizarán siempre 
                  que sea posible y no se cederán a terceros salvo obligación legal.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">6. MENORES DE EDAD</h2>
                <p>La App está dirigida a un público comprendido entre 12 y 18 años, pero se establecen las siguientes medidas:</p>
                <div className="bg-slate-50 p-4 rounded-lg mt-4">
                  <h3 className="font-semibold text-slate-800 mb-2">Usuarios menores de 14 años:</h3>
                  <p>
                    No podrán registrarse ni proporcionar datos sin consentimiento previo, expreso y verificable de sus 
                    padres o tutores legales. La Universidad podrá requerir prueba documental.
                  </p>
                </div>
                <div className="bg-slate-50 p-4 rounded-lg mt-4">
                  <h3 className="font-semibold text-slate-800 mb-2">Usuarios de 14 años o más:</h3>
                  <p>Pueden registrarse y aceptar los términos por sí mismos.</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-lg mt-4">
                  <h3 className="font-semibold text-slate-800 mb-2">Uso en centros educativos:</h3>
                  <p>
                    Se habilitarán mecanismos para registros colectivos bajo supervisión docente y con garantías de privacidad.
                  </p>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">7. LIMITACIÓN DE RESPONSABILIDAD</h2>
                <p>
                  La Universidad de Jaén no será responsable de fallos técnicos, mal uso de la App o daños derivados de enlaces externos.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">8. MODIFICACIONES</h2>
                <p>
                  La Universidad de Jaén se reserva el derecho a modificar los presentes Términos y Condiciones. 
                  Los cambios serán notificados en la App.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-slate-800 mb-4">9. LEGISLACIÓN APLICABLE Y JURISDICCIÓN</h2>
                <p>
                  Los presentes Términos y Condiciones se regirán por la legislación española. Para la resolución de 
                  cualquier controversia que pudiera derivarse del acceso o uso de la App, las partes se someten a los 
                  juzgados y tribunales de Jaén.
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

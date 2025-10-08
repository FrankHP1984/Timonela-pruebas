import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { MechanicTypesList } from '@/components/MechanicTypesList'

export default function MechanicTypesManagementPage() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Mecánicas del Juego</CardTitle>
          <CardDescription>
            Visualiza los diferentes tipos de mecánicas disponibles en el sistema.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <MechanicTypesList />
        </CardContent>
      </Card>
    </div>
  )
}

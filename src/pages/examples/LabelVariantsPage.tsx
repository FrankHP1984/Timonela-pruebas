import { Label } from "@/components/ui/label"

export default function LabelVariantsPage() {
  return (
    <div className="p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-bold mb-4">Ejemplos de Variantes de Label</h1>
        <p className="text-muted-foreground mb-6">Demostración de las diferentes variantes disponibles para el componente Label.</p>
      </div>

      <div className="space-y-6">
        <section>
          <h2 className="text-xl font-semibold mb-3">Variantes de Estilo</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 border rounded-md">
              <Label variant="default" htmlFor="default">Label por defecto</Label>
              <input id="default" className="mt-2 w-full p-2 border rounded" type="text" placeholder="Campo de texto" />
            </div>
            <div className="p-4 border rounded-md">
              <Label variant="error" htmlFor="error">Label de error</Label>
              <input id="error" className="mt-2 w-full p-2 border border-red-500 rounded" type="text" placeholder="Campo con error" />
            </div>
            <div className="p-4 border rounded-md">
              <Label variant="success" htmlFor="success">Label de éxito</Label>
              <input id="success" className="mt-2 w-full p-2 border border-green-500 rounded" type="text" placeholder="Campo correcto" />
            </div>
            <div className="p-4 border rounded-md">
              <Label variant="info" htmlFor="info">Label informativo</Label>
              <input id="info" className="mt-2 w-full p-2 border border-blue-500 rounded" type="text" placeholder="Campo informativo" />
            </div>
            <div className="p-4 border rounded-md">
              <Label variant="warning" htmlFor="warning">Label de advertencia</Label>
              <input id="warning" className="mt-2 w-full p-2 border border-amber-500 rounded" type="text" placeholder="Campo con advertencia" />
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Tamaños</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 border rounded-md">
              <Label size="sm" htmlFor="size-sm">Label pequeño</Label>
              <input id="size-sm" className="mt-2 w-full p-2 border rounded" type="text" />
            </div>
            <div className="p-4 border rounded-md">
              <Label size="default" htmlFor="size-default">Label mediano (por defecto)</Label>
              <input id="size-default" className="mt-2 w-full p-2 border rounded" type="text" />
            </div>
            <div className="p-4 border rounded-md">
              <Label size="lg" htmlFor="size-lg">Label grande</Label>
              <input id="size-lg" className="mt-2 w-full p-2 border rounded" type="text" />
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Pesos de Fuente</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 border rounded-md">
              <Label weight="normal" htmlFor="weight-normal">Label con peso normal</Label>
              <input id="weight-normal" className="mt-2 w-full p-2 border rounded" type="text" />
            </div>
            <div className="p-4 border rounded-md">
              <Label weight="default" htmlFor="weight-default">Label con peso medio (por defecto)</Label>
              <input id="weight-default" className="mt-2 w-full p-2 border rounded" type="text" />
            </div>
            <div className="p-4 border rounded-md">
              <Label weight="bold" htmlFor="weight-bold">Label con peso negrita</Label>
              <input id="weight-bold" className="mt-2 w-full p-2 border rounded" type="text" />
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Combinaciones</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 border rounded-md">
              <Label variant="error" size="lg" weight="bold" htmlFor="combo-1">Error importante</Label>
              <input id="combo-1" className="mt-2 w-full p-2 border border-red-500 rounded" type="text" />
            </div>
            <div className="p-4 border rounded-md">
              <Label variant="success" size="sm" weight="normal" htmlFor="combo-2">Éxito discreto</Label>
              <input id="combo-2" className="mt-2 w-full p-2 border border-green-500 rounded" type="text" />
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
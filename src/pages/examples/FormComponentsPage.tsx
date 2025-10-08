// import React from 'react'  // Commented out unused import
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'

// Esquema de validación para el formulario básico
const basicFormSchema = z.object({
    name: z.string().min(1, { message: 'El nombre es requerido' }),
    email: z.string().email({ message: 'Por favor ingresa un correo electrónico válido' }),
    password: z.string().min(6, { message: 'La contraseña debe tener al menos 6 caracteres' })
})

// Esquema de validación para el formulario con estilos
const styledFormSchema = z.object({
    firstName: z.string().min(1, { message: 'El nombre es requerido' }),
    lastName: z.string().min(1, { message: 'El apellido es requerido' }),
    emailAddress: z.string().email({ message: 'Por favor ingresa un correo electrónico válido' }),
    message: z.string().min(10, { message: 'El mensaje debe tener al menos 10 caracteres' })
})

// Tipos inferidos de los esquemas
type BasicFormValues = z.infer<typeof basicFormSchema>
type StyledFormValues = z.infer<typeof styledFormSchema>

const FormComponentsPage = () => {

    return (
        <div className="container mx-auto py-10 px-4">
            <h1 className="text-3xl font-bold mb-8 text-center">Ejemplos de Componentes de Formulario</h1>

            {/* Sección de Botones */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-6">Botones</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <Card className="p-6">
                        <h3 className="text-lg font-medium mb-4">Variantes de Botones</h3>
                        <div className="flex flex-wrap gap-3">
                            <Button variant="default">Default</Button>
                            <Button variant="destructive">Destructive</Button>
                            <Button variant="outline">Outline</Button>
                            <Button variant="secondary">Secondary</Button>
                            <Button variant="ghost">Ghost</Button>
                            <Button variant="link">Link</Button>
                            <Button variant="primary">Primary</Button>
                            <Button variant="primary" disabled={true}>Primary Disabled</Button>

                        </div>
                    </Card>

                    <Card className="p-6">
                        <h3 className="text-lg font-medium mb-4">Tamaños de Botones</h3>
                        <div className="flex flex-col gap-3">
                            <Button size="sm">Small</Button>
                            <Button size="default">Default</Button>
                            <Button size="lg">Large</Button>
                        </div>
                    </Card>

                    <Card className="p-6">
                        <h3 className="text-lg font-medium mb-4">Estados de Botones</h3>
                        <div className="flex flex-col gap-3">
                            <Button>Normal</Button>
                            <Button disabled>Deshabilitado</Button>
                            <Button className="relative">
                                <span className="animate-pulse absolute h-full w-full bg-primary/20 rounded-md"></span>
                                Con Animación
                            </Button>
                        </div>
                    </Card>
                </div>
            </section>

            {/* Sección de Inputs */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-6">Inputs</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <Card className="p-6">
                        <h3 className="text-lg font-medium mb-4">Tipos de Input</h3>
                        <div className="flex flex-col gap-4">
                            <div>
                                <Label htmlFor="text-input">Texto</Label>
                                <Input id="text-input" type="text" placeholder="Ingrese texto" />
                            </div>
                            <div>
                                <Label htmlFor="email-input">Email</Label>
                                <Input id="email-input" type="email" placeholder="ejemplo@correo.com" />
                            </div>
                            <div>
                                <Label htmlFor="password-input">Contraseña</Label>
                                <Input id="password-input" type="password" placeholder="********" />
                            </div>
                            <div>
                                <Label htmlFor="number-input">Número</Label>
                                <Input id="number-input" type="number" placeholder="123" />
                            </div>
                        </div>
                    </Card>

                    <Card className="p-6">
                        <h3 className="text-lg font-medium mb-4">Estados de Input</h3>
                        <div className="flex flex-col gap-4">
                            <div>
                                <Label htmlFor="default-input">Normal</Label>
                                <Input id="default-input" placeholder="Input normal" />
                            </div>
                            <div>
                                <Label htmlFor="disabled-input">Deshabilitado</Label>
                                <Input id="disabled-input" disabled placeholder="Input deshabilitado" />
                            </div>
                            <div>
                                <Label htmlFor="error-input" className="text-destructive">Con Error</Label>
                                <Input
                                    id="error-input"
                                    placeholder="Input con error"
                                    className="border-destructive focus-visible:ring-destructive"
                                />
                            </div>
                        </div>
                    </Card>

                    <Card className="p-6">
                        <h3 className="text-lg font-medium mb-4">Tamaños y Estilos</h3>
                        <div className="flex flex-col gap-4">
                            <div>
                                <Label htmlFor="sm-input">Pequeño</Label>
                                <Input id="sm-input" className="h-8 text-sm" placeholder="Input pequeño" />
                            </div>
                            <div>
                                <Label htmlFor="default-size-input">Normal</Label>
                                <Input id="default-size-input" placeholder="Input normal" />
                            </div>
                            <div>
                                <Label htmlFor="lg-input">Grande</Label>
                                <Input id="lg-input" className="h-12 text-lg" placeholder="Input grande" />
                            </div>
                            <div>
                                <Label htmlFor="rounded-input">Redondeado</Label>
                                <Input id="rounded-input" className="rounded-full" placeholder="Input redondeado" />
                            </div>
                        </div>
                    </Card>
                </div>
            </section>

            {/* Sección de Formularios */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-6">Formularios</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card className="p-6">
                        <h3 className="text-lg font-medium mb-4">Formulario Básico</h3>
                        {(() => {
                            // Definimos el formulario básico con react-hook-form
                            const form = useForm<BasicFormValues>({
                                resolver: zodResolver(basicFormSchema),
                                defaultValues: {
                                    name: '',
                                    email: '',
                                    password: ''
                                }
                            })

                            const onSubmit = (data: BasicFormValues) => {
                                alert(`Formulario enviado con: ${JSON.stringify(data, null, 2)}`)
                            }

                            return (
                                <Form {...form}>
                                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                                        <FormField
                                            control={form.control}
                                            name="name"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Nombre</FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="Ingrese su nombre" {...field} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="email"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Email</FormLabel>
                                                    <FormControl>
                                                        <Input type="email" placeholder="ejemplo@correo.com" {...field} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="password"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Contraseña</FormLabel>
                                                    <FormControl>
                                                        <Input type="password" placeholder="********" {...field} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <Button type="submit" className="w-full">Enviar Formulario</Button>
                                    </form>
                                </Form>
                            )
                        })()}
                    </Card>

                    <Card className="p-6">
                        <h3 className="text-lg font-medium mb-4">Formulario con Estilos</h3>
                        {(() => {
                            // Definimos el formulario con estilos usando react-hook-form
                            const form = useForm<StyledFormValues>({
                                resolver: zodResolver(styledFormSchema),
                                defaultValues: {
                                    firstName: '',
                                    lastName: '',
                                    emailAddress: '',
                                    message: ''
                                }
                            })

                            const onSubmit = (data: StyledFormValues) => {
                                alert(`Formulario con estilos enviado: ${JSON.stringify(data, null, 2)}`)
                            }

                            return (
                                <Form {...form}>
                                    <form onSubmit={form.handleSubmit(onSubmit)} className="bg-muted/50 p-4 rounded-lg border">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                            <FormField
                                                control={form.control}
                                                name="firstName"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Nombre</FormLabel>
                                                        <FormControl>
                                                            <Input placeholder="Nombre" {...field} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <FormField
                                                control={form.control}
                                                name="lastName"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Apellido</FormLabel>
                                                        <FormControl>
                                                            <Input placeholder="Apellido" {...field} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </div>
                                        <div className="mb-4">
                                            <FormField
                                                control={form.control}
                                                name="emailAddress"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Email</FormLabel>
                                                        <FormControl>
                                                            <Input type="email" placeholder="ejemplo@correo.com" {...field} />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </div>
                                        <div className="mb-4">
                                            <FormField
                                                control={form.control}
                                                name="message"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Mensaje</FormLabel>
                                                        <FormControl>
                                                            <textarea
                                                                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                                                rows={4}
                                                                placeholder="Escriba su mensaje aquí"
                                                                {...field}
                                                            />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </div>
                                        <div className="flex justify-end">
                                            <Button type="submit">Enviar</Button>
                                        </div>
                                    </form>
                                </Form>
                            )
                        })()}
                    </Card>
                </div>
            </section>

            <div className="text-center mt-8">
                <p className="text-muted-foreground mb-4">Estos ejemplos muestran las diferentes variantes y usos de los componentes Button, Input y Form.</p>
                <Button variant="outline" onClick={() => window.history.back()}>Volver</Button>
            </div>
        </div>
    )
}

export default FormComponentsPage
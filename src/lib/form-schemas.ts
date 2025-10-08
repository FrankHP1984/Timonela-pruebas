import { z } from 'zod'

// Reglas de validación comunes
const passwordRules = {
  min: 8,
  max: 100,
  message: {
    min: 'La contraseña debe tener al menos 8 caracteres',
    max: 'La contraseña no puede tener más de 100 caracteres'
  }
}

const nameRules = {
  min: 2,
  message: {
    min: 'Debe tener al menos 2 caracteres'
  }
}

const usernameRules = {
  min: 3,
  max: 50,
  message: {
    min: 'El nombre de usuario debe tener al menos 3 caracteres',
    max: 'El nombre de usuario no puede tener más de 50 caracteres'
  }
}

// Esquemas base
export const emailSchema = z.string().email('Por favor ingresa un correo electrónico válido')

export const passwordSchema = z.string()
  .min(passwordRules.min, passwordRules.message.min)
  .max(passwordRules.max, passwordRules.message.max)

export const nameSchema = z.string().min(nameRules.min, nameRules.message.min)

export const usernameSchema = z.string()
  .min(usernameRules.min, usernameRules.message.min)
  .max(usernameRules.max, usernameRules.message.max)

// Esquemas compuestos
export const loginSchema = z.object({
  email: emailSchema,
  contrasena: z.string().min(1, 'La contraseña es requerida')
})

export const registerSchema = z.object({
  email: emailSchema,
  contrasena: passwordSchema,
  confirmarContrasena: z.string(),
  terminos: z.boolean().refine(val => val === true, {
    message: 'Debes aceptar los términos y condiciones y las políticas de privacidad'
  })
}).refine(data => data.contrasena === data.confirmarContrasena, {
  message: 'Las contraseñas no coinciden',
  path: ['confirmarContrasena']
})

export const profileSchema = z.object({
  nombre: nameSchema,
  apellido: nameSchema,
  nombreUsuario: usernameSchema
})

export const resetPasswordSchema = z.object({
  password: passwordSchema,
  confirmPassword: z.string()
}).refine(data => data.password === data.confirmPassword, {
  message: 'Las contraseñas no coinciden',
  path: ['confirmPassword']
})

export const forgotPasswordSchema = z.object({
  email: emailSchema
})

// Tipos inferidos
export type LoginFormValues = z.infer<typeof loginSchema>
export type RegisterFormValues = z.infer<typeof registerSchema>
export type ProfileFormValues = z.infer<typeof profileSchema>
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>
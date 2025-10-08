
# 🏴‍☠️ Timonela

<div align="center">
  <img src="public/logo/logo.png" alt="Timonela Logo" width="200"/>
  
  <p><strong>Plataforma educativa gamificada</strong></p>
  
  
  [![React](https://img.shields.io/badge/React-19.0.0-blue.svg)](https://reactjs.org/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-Latest-blue.svg)](https://www.typescriptlang.org/)
  [![Vite](https://img.shields.io/badge/Vite-Latest-646CFF.svg)](https://vitejs.dev/)
  [![Supabase](https://img.shields.io/badge/Supabase-Backend-green.svg)](https://supabase.com/)
</div>

## 📖 Descripción

Timonela es una aplicación educativa interactiva desarrollada para la Universidad de Jaén con fines pedagógicos y de investigación. Está dirigida principalmente a usuarios entre 12 y 18 años y ofrece experiencias de aprendizaje gamificadas a través de aventuras temáticas, desafíos interactivos y mecánicas de juego motivadoras.

### ✨ Características principales

- 🎮 **Gamificación educativa** - Aventuras temáticas con sistema de puntuación y rankings
- 🏆 **Sistema de logros** - Doblones y recompensas por completar desafíos
- 👨‍🎓 **Gestión multirol** - Estudiantes, profesores, administradores y super administradores
- 🏫 **Gestión de centros** - Organización por centros educativos y aulas
- 📊 **Analytics educativo** - Seguimiento del progreso y análisis de rendimiento
- 🎵 **Experiencia inmersiva** - Sonidos, música y recursos multimedia
- 🔒 **Seguridad y privacidad** - Cumplimiento de normativas educativas

## 🏗️ Arquitectura técnica

### Frontend
- **React 19** con TypeScript para máxima robustez
- **Vite** como bundler para desarrollo rápido
- **Tailwind CSS** para diseño responsive
- **Radix UI** para componentes accesibles
- **React Router DOM** para navegación
- **Zustand** para gestión de estado
- **React Hook Form** + **Zod** para formularios

### Backend
- **Supabase** como plataforma backend completa
- **PostgreSQL** como base de datos principal
- **Row Level Security (RLS)** para seguridad de datos
- **Real-time subscriptions** para actualizaciones en vivo

### Arquitectura de la aplicación
```
src/
├── components/     # Componentes reutilizables
├── pages/         # Páginas de la aplicación
│   ├── dashboard/ # Dashboards por rol
│   │   ├── student/     # Panel de estudiante
│   │   ├── admin/       # Panel de administrador
│   │   └── superadmin/  # Panel de super administrador
├── contexts/      # Contextos de React (Auth, Sound)
├── services/      # Servicios de API y lógica de negocio
├── stores/        # Estados globales con Zustand
├── types/         # Definiciones de TypeScript
├── utils/         # Utilidades y helpers
└── constants/     # Constantes de la aplicación
```

## 🚀 Instalación y desarrollo

### Requisitos previos
- Node.js >= 18
- pnpm (recomendado) o npm
- Cuenta de Supabase configurada

### Configuración del entorno

1. **Clonar el repositorio**
```bash
git clone https://github.com/timonelajuego/timonela.git
cd timonela
```

2. **Instalar dependencias**
```bash
pnpm install
```

3. **Configurar variables de entorno**
```bash
cp .env.example .env.local
```

Configurar las variables de Supabase:
```env
VITE_SUPABASE_URL=tu_supabase_url
VITE_SUPABASE_ANON_KEY=tu_supabase_anon_key
```

4. **Ejecutar en modo desarrollo**
```bash
pnpm dev
```

La aplicación estará disponible en `http://localhost:5173`

### Scripts disponibles

```bash
# Desarrollo
pnpm dev          # Servidor de desarrollo

# Construcción
pnpm build        # Construcción para producción
pnpm preview      # Preview de la construcción

# Calidad de código
pnpm lint         # Linting con ESLint
```

## 🏫 Roles y funcionalidades

### 👨‍🎓 Estudiante
- Acceso a aventuras educativas asignadas
- Resolución de desafíos interactivos
- Visualización de progreso y puntuaciones
- Rankings globales y por centro


### 👨‍🏫 Administrador (Profesor)
- Gestión de estudiantes en sus aulas
- Asignación de aventuras a grupos
- Seguimiento del progreso estudiantil
- Análisis de rendimiento y estadísticas
- Exportación de datos educativos

### 🔧 Super Administrador
- Gestión completa de centros educativos
- Creación y configuración de aventuras
- Administración de usuarios y permisos
- Análisis global de la plataforma
- Gestión de contenido multimedia

## 🎮 Características del juego

### Aventuras educativas
- **Mundos temáticos** con narrativas envolventes
- **Desafíos variados** - preguntas, drag & drop, multimedia
- **Progresión lineal** con prerequisitos
- **Recomendaciones adaptativas** basadas en rendimiento

### Sistema de puntuación
- **Doblones** como moneda virtual del juego
- **Rankings** competitivos por centro y globales


### Recursos multimedia
- Soporte para **imágenes, audio y video**
- **Personajes animados** y avatares
- **Efectos de sonido** inmersivos
- **Música temática** por mundo

## 🤝 Contribución

Este proyecto es desarrollado para la Universidad de Jaén. 


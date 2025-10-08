export const ROUTES = {
  AUTH: {
    LOGIN: '/login',
    REGISTER: '/register',
    FORGOT_PASSWORD: '/forgot-password',
    RESET_PASSWORD: '/reset-password',
    VERIFY_EMAIL: '/verify-email',
    REGISTRATION_SUCCESS: '/registration-success',
  },
  LEGAL: {
    TERMS: '/terminos-y-condiciones',
    PRIVACY: '/politica-de-privacidad',
  },
  PROFILE: {
    COMPLETE: '/complete-profile',
    ADDITIONAL_FORMS: '/complete-additional-forms',
    SUCCESS: '/profile-success',
    VIEW: '/profile',
  },  DASHBOARD: {
    STUDENT: '/dashboard/student',
    STUDENT_RANKING: '/dashboard/student/ranking',
    SUPERADMIN: '/dashboard/superadmin',
    ADMIN: '/dashboard/admin',
    SUPERADMIN_USER_MANAGEMENT: '/dashboard/superadmin/users',
    SUPERADMIN_CENTER_MANAGEMENT: '/dashboard/superadmin/centers',
    SUPERADMIN_CLASSROOM_MANAGEMENT: '/dashboard/superadmin/classrooms',
    SUPERADMIN_CLASSROOM_USERS: '/dashboard/superadmin/classroom-users',
    SUPERADMIN_CLASSROOM_USERS_DYNAMIC: '/dashboard/superadmin/classroom/:classroomId/users',
    SUPERADMIN_STUDENT_MANAGEMENT: '/dashboard/superadmin/students',
    ADMIN_STUDENTS: '/dashboard/admin/students',
    ADMIN_CENTERS: '/dashboard/admin/centers',
    ADMIN_CLASSROOMS: '/dashboard/admin/classrooms',
    ADMIN_USER_MANAGEMENT: '/dashboard/admin/user-management',
    // Admin Content (View Only)
    ADMIN_WORLDS: '/dashboard/admin/content/worlds',
    ADMIN_ADVENTURES: '/dashboard/admin/content/adventures',
    ADMIN_CHALLENGES: '/dashboard/admin/content/challenges',
    ADMIN_MECHANIC_TYPES: '/dashboard/admin/content/mechanics',
    ADMIN_QUESTIONS: '/dashboard/admin/content/questions',
    ADMIN_MULTIMEDIA: '/dashboard/admin/content/multimedia',
    ADMIN_SCENES: '/dashboard/admin/content/scenes',
    ADMIN_DIALOGUES: '/dashboard/admin/content/dialogues',
    ADMIN_CHARACTERS: '/dashboard/admin/content/characters',
    ADMIN_BACKGROUNDS: '/dashboard/admin/content/backgrounds',
    // Admin Statistics
    ADMIN_STATISTICS: '/dashboard/admin/statistics',
    ADMIN_STATISTICS_RANKING: '/dashboard/admin/statistics/ranking',
    ADMIN_STATISTICS_STUDENTS: '/dashboard/admin/statistics/students',
    ADMIN_STATISTICS_ANALYTICS: '/dashboard/admin/statistics/analytics',
    ADMIN_STATISTICS_ORIENTATION: '/dashboard/admin/statistics/orientation',
    // SuperAdmin Statistics
    SUPERADMIN_STATISTICS: '/dashboard/superadmin/statistics',
    SUPERADMIN_STATISTICS_RANKING: '/dashboard/superadmin/statistics/ranking',
    SUPERADMIN_STATISTICS_STUDENTS: '/dashboard/superadmin/statistics/students',
    SUPERADMIN_STATISTICS_ANALYTICS: '/dashboard/superadmin/statistics/analytics',
    SUPERADMIN_STATISTICS_ORIENTATION: '/dashboard/superadmin/statistics/orientation',
    // Game Content Management
    SUPERADMIN_WORLDS: '/dashboard/superadmin/worlds',
    SUPERADMIN_ADVENTURES: '/dashboard/superadmin/adventures',
    SUPERADMIN_CHALLENGES: '/dashboard/superadmin/challenges',
    SUPERADMIN_MECHANIC_TYPES: '/dashboard/superadmin/mechanic-types',
    SUPERADMIN_QUESTIONS: '/dashboard/superadmin/questions',
    SUPERADMIN_MULTIMEDIA: '/dashboard/superadmin/multimedia',
    SUPERADMIN_SCENES: '/dashboard/superadmin/scenes',
    SUPERADMIN_DIALOGUES: '/dashboard/superadmin/dialogues',
    SUPERADMIN_CHARACTERS: '/dashboard/superadmin/characters',
    SUPERADMIN_TIMELINE: '/dashboard/superadmin/timeline',
  },
  HOME: {
    STUDENT: '/student-home',
  },
  EXAMPLES: {
    LABEL_VARIANTS: '/examples/label-variants',
    FORM_COMPONENTS: '/examples/form-components',
    SOUND_DEMO: '/examples/sound-demo',
  },
  ERROR: {
    NOT_FOUND: '/404',
    INVALID_ROLE: '/404-role',
    SERVER_ERROR: '/500',
  },
  ROOT: '/'
} as const

export type AppRoute = typeof ROUTES
export type AuthRoute = typeof ROUTES.AUTH[keyof typeof ROUTES.AUTH]
export type ProfileRoute = typeof ROUTES.PROFILE[keyof typeof ROUTES.PROFILE]
export type DashboardRoute = typeof ROUTES.DASHBOARD[keyof typeof ROUTES.DASHBOARD]
export type ExamplesRoute = typeof ROUTES.EXAMPLES[keyof typeof ROUTES.EXAMPLES]
export type ErrorRoute = typeof ROUTES.ERROR[keyof typeof ROUTES.ERROR]
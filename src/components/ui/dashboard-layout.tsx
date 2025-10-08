import { useAuth } from '@/contexts/AuthContext'
import { Button } from './button'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { useState, useEffect } from 'react'
import { 
  Menu, 
  X, 
  ChevronDown,
  Users,
  GraduationCap,
  School,
  Building,
  Globe,
  Map,
  Trophy,
  Cog,
  HelpCircle,
  Image,
  Theater,
  MessageSquare,
  MessageCircle,
  UserCircle,
  Home,
  BarChart3,
  TrendingUp
} from 'lucide-react'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"

interface DashboardLayoutProps {
  children: React.ReactNode
  title: string
}

interface NavItem {
  name: string
  href?: string
  icon?: React.ComponentType<{ className?: string }>
  children?: NavItem[]
}

interface MenuSection {
  title: string
  icon: React.ComponentType<{ className?: string }>
  items: NavItem[]
  defaultOpen?: boolean
}

export function DashboardLayout({ children, title }: DashboardLayoutProps) {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }  
  // Definir las secciones del menú según el rol
  const getMenuSections = (): MenuSection[] => {
    if (profile?.role === 'superadmin') {
      return [
        {
          title: 'Panel Principal',
          icon: Home,
          items: [
            { name: 'Dashboard', href: ROUTES.DASHBOARD.SUPERADMIN, icon: Home }
          ],
          defaultOpen: true
        },
        {
          title: 'Usuarios y Roles',
          icon: Users,
          items: [
            { name: 'Gestión de Usuarios', href: ROUTES.DASHBOARD.SUPERADMIN_USER_MANAGEMENT, icon: Users },
            { name: 'Gestión de Estudiantes', href: ROUTES.DASHBOARD.SUPERADMIN_STUDENT_MANAGEMENT, icon: GraduationCap }
          ]
        },
        {
          title: 'Académico',
          icon: School,
          items: [
            { name: 'Gestión de Centros', href: ROUTES.DASHBOARD.SUPERADMIN_CENTER_MANAGEMENT, icon: Building },
            { name: 'Gestión de Aulas', href: ROUTES.DASHBOARD.SUPERADMIN_CLASSROOM_MANAGEMENT, icon: School }
          ]
        },
        {
          title: 'Contenido Educativo',
          icon: Globe,
          items: [
            { name: 'Mundos', href: ROUTES.DASHBOARD.SUPERADMIN_WORLDS, icon: Globe },
            { name: 'Aventuras', href: ROUTES.DASHBOARD.SUPERADMIN_ADVENTURES, icon: Map },
            { 
              name: 'Retos', 
              href: ROUTES.DASHBOARD.SUPERADMIN_CHALLENGES, 
              icon: Trophy,
              children: [
                { name: 'Tipos de Mecánicas', href: ROUTES.DASHBOARD.SUPERADMIN_MECHANIC_TYPES, icon: Cog },
                { name: 'Preguntas y Respuestas', href: ROUTES.DASHBOARD.SUPERADMIN_QUESTIONS, icon: HelpCircle },
                { name: 'Recursos Multimedia', href: ROUTES.DASHBOARD.SUPERADMIN_MULTIMEDIA, icon: Image }
              ]
            }
          ]
        },
        {
          title: 'Narrativa',
          icon: Theater,
          items: [
            { name: 'Escenas', href: ROUTES.DASHBOARD.SUPERADMIN_SCENES, icon: Theater },
            { name: 'Diálogos', href: ROUTES.DASHBOARD.SUPERADMIN_DIALOGUES, icon: MessageSquare },
            { name: 'Personajes', href: ROUTES.DASHBOARD.SUPERADMIN_CHARACTERS, icon: UserCircle }
          ],
          defaultOpen: false
        },
        {
          title: 'Sistema de Ayuda',
          icon: MessageCircle,
          items: [
            { name: 'Gestión de Chatbox', href: '/dashboard/superadmin/chatbox', icon: MessageCircle }
          ],
          defaultOpen: false
        },
        {
          title: 'Vista General',
          icon: Globe,
          items: [
            { name: 'Timeline', href: ROUTES.DASHBOARD.SUPERADMIN_TIMELINE, icon: Globe }
          ],
          defaultOpen: false
        },
        {
          title: 'Estadísticas y Rankings',
          icon: BarChart3,
          items: [
            { name: 'Estadísticas Generales', href: ROUTES.DASHBOARD.SUPERADMIN_STATISTICS, icon: BarChart3 },
            { name: 'Ranking Global', href: ROUTES.DASHBOARD.SUPERADMIN_STATISTICS_RANKING, icon: Trophy },
            { name: 'Progreso de Estudiantes', href: ROUTES.DASHBOARD.SUPERADMIN_STATISTICS_STUDENTS, icon: TrendingUp },
            { name: 'Análisis de Respuestas', href: ROUTES.DASHBOARD.SUPERADMIN_STATISTICS_ANALYTICS, icon: UserCircle },
            { name: 'Panel de Orientación', href: ROUTES.DASHBOARD.SUPERADMIN_STATISTICS_ORIENTATION, icon: Users }
          ],
          defaultOpen: false
        }
      ]
    } else if (profile?.role === 'admin') {
      return [
        {
          title: 'Panel Principal',
          icon: Home,
          items: [
            { name: 'Dashboard', href: ROUTES.DASHBOARD.ADMIN, icon: Home }
          ],
          defaultOpen: true
        },
        {
          title: 'Gestión de Estudiantes',
          icon: GraduationCap,
          items: [
            { name: 'Mis Estudiantes', href: ROUTES.DASHBOARD.ADMIN_STUDENTS, icon: GraduationCap }
          ]
        },
        {
          title: 'Académico',
          icon: School,
          items: [
            { name: 'Gestión de Centros', href: ROUTES.DASHBOARD.ADMIN_CENTERS, icon: Building },
            { name: 'Gestión de Aulas', href: ROUTES.DASHBOARD.ADMIN_CLASSROOMS, icon: School }
          ]
        },
        {
          title: 'Contenido Educativo',
          icon: Globe,
          items: [
            { name: 'Mundos', href: ROUTES.DASHBOARD.ADMIN_WORLDS, icon: Globe },
            { name: 'Aventuras', href: ROUTES.DASHBOARD.ADMIN_ADVENTURES, icon: Map },
            { 
              name: 'Retos', 
              href: ROUTES.DASHBOARD.ADMIN_CHALLENGES, 
              icon: Trophy,
              children: [
                { name: 'Tipos de Mecánicas', href: ROUTES.DASHBOARD.ADMIN_MECHANIC_TYPES, icon: Cog },
                { name: 'Preguntas y Respuestas', href: ROUTES.DASHBOARD.ADMIN_QUESTIONS, icon: HelpCircle },
                { name: 'Recursos Multimedia', href: ROUTES.DASHBOARD.ADMIN_MULTIMEDIA, icon: Image }
              ]
            },
            { name: 'Escenas', href: ROUTES.DASHBOARD.ADMIN_SCENES, icon: Theater },
            { name: 'Diálogos', href: ROUTES.DASHBOARD.ADMIN_DIALOGUES, icon: MessageSquare },
            { name: 'Personajes', href: ROUTES.DASHBOARD.ADMIN_CHARACTERS, icon: UserCircle }
          ]
        },
        {
          title: 'Estadísticas y Rankings',
          icon: BarChart3,
          items: [
            { name: 'Estadísticas Generales', href: ROUTES.DASHBOARD.ADMIN_STATISTICS, icon: BarChart3 },
            { name: 'Ranking Global', href: ROUTES.DASHBOARD.ADMIN_STATISTICS_RANKING, icon: Trophy },
            { name: 'Progreso de Estudiantes', href: ROUTES.DASHBOARD.ADMIN_STATISTICS_STUDENTS, icon: TrendingUp },
            { name: 'Análisis de Respuestas', href: ROUTES.DASHBOARD.ADMIN_STATISTICS_ANALYTICS, icon: UserCircle },
            { name: 'Panel de Orientación', href: ROUTES.DASHBOARD.ADMIN_STATISTICS_ORIENTATION, icon: Users }
          ],
          defaultOpen: false
        }
      ]
    }
    return []
  }
  
  const menuSections = getMenuSections()
  
  // Persistent state for collapsible sections using localStorage
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('dashboard-menu-state')
      if (saved) {
        const savedState = JSON.parse(saved)
        // Merge with defaults to ensure new sections are handled
        const defaultOpen: Record<string, boolean> = {}
        menuSections.forEach(section => {
          defaultOpen[section.title] = section.defaultOpen || savedState[section.title] || false
        })
        return defaultOpen
      }
    } catch (error) {
      console.warn('Failed to load menu state from localStorage:', error)
    }
    
    // Fallback to default state
    const defaultOpen: Record<string, boolean> = {}
    menuSections.forEach(section => {
      defaultOpen[section.title] = section.defaultOpen || false
    })
    return defaultOpen
  })

  // Save state to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('dashboard-menu-state', JSON.stringify(openSections))
    } catch (error) {
      console.warn('Failed to save menu state to localStorage:', error)
    }
  }, [openSections])

  const toggleSection = (sectionTitle: string) => {
    setOpenSections(prev => ({
      ...prev,
      [sectionTitle]: !prev[sectionTitle]
    }))
  }

  const NavLinks = () => (
    <div className="space-y-2">
      {menuSections.map((section) => (        <Collapsible 
          key={section.title}
          open={openSections[section.title]}
          onOpenChange={() => toggleSection(section.title)}
        >          {section.items.length === 1 && !!section.items[0].href ? (
            // Si la sección tiene solo un elemento con href, hacer click directo
            <Link
              to={section.items[0].href}
              onClick={() => {
                if (window.innerWidth < 1024) {
                  setIsMobileMenuOpen(false)
                }
              }}
              className={`flex items-center justify-between w-full px-3 py-2 text-sm font-medium rounded-md hover:bg-muted transition-colors ${
                location.pathname === section.items[0].href
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-2">
                <section.icon className="h-4 w-4" />
                <span>{section.title}</span>
              </div>
            </Link>
          ) : (
            // Si la sección tiene múltiples elementos, usar CollapsibleTrigger
            <CollapsibleTrigger 
              className="flex items-center justify-between w-full px-3 py-2 text-sm font-medium rounded-md hover:bg-muted transition-colors group"
            >
              <div className="flex items-center gap-2">
                <section.icon className="h-4 w-4" />
                <span>{section.title}</span>
              </div>
              <ChevronDown className={`h-4 w-4 transition-transform ${openSections[section.title] ? 'rotate-180' : ''}`} />
            </CollapsibleTrigger>
          )}
          {section.items.length > 1 && (
            <CollapsibleContent className="space-y-1">
              {section.items.map((item) => (
                <div key={item.name}>
                  {item.href ? (
                    <Link
                      to={item.href}
                      onClick={() => {
                        // Don't close mobile menu for desktop navigation
                        if (window.innerWidth < 1024) {
                          setIsMobileMenuOpen(false)
                        }
                      }}
                      className={`block px-6 py-2 text-sm rounded-md transition-colors ${
                        location.pathname === item.href
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {item.icon && <item.icon className="h-4 w-4" />}
                        {item.name}
                      </div>
                    </Link>
                  ) : (
                    <div className="px-6 py-2">
                      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                        {item.icon && <item.icon className="h-4 w-4" />}
                        {item.name}
                      </div>
                    </div>
                  )}
                  
                  {/* Render children/subitems */}
                  {item.children && (
                    <div className="ml-4 space-y-1">
                      {item.children.map((child) => (
                        <Link
                          key={child.name}
                          to={child.href!}
                          onClick={() => {
                            // Don't close mobile menu for desktop navigation
                            if (window.innerWidth < 1024) {
                              setIsMobileMenuOpen(false)
                            }
                          }}
                          className={`block px-8 py-1.5 text-xs rounded-md transition-colors ${
                            location.pathname === child.href
                              ? 'bg-primary/10 text-primary'
                              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            {child.icon && <child.icon className="h-3 w-3" />}
                            {child.name}
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </CollapsibleContent>
          )}
        </Collapsible>
      ))}
    </div>
  )

  return (
    <div className="min-h-screen bg-background">
      {/* Barra superior */}
      <nav className="border-b bg-card fixed w-full top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center">
              {/* Botón de menú móvil */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="inline-flex items-center justify-center p-2 rounded-md text-foreground hover:bg-muted lg:hidden"
              >
                {isMobileMenuOpen ? (
                  <X className="block h-6 w-6" aria-hidden="true" />
                ) : (
                  <Menu className="block h-6 w-6" aria-hidden="true" />
                )}
              </button>
              <h1 className="text-xl md:text-2xl font-bold ml-2 md:ml-0">{title}</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-muted-foreground hidden sm:inline">
                {profile?.name} {profile?.last_name}
              </span>
              <Button variant="outline" onClick={handleSignOut} size="sm">
                Cerrar sesión
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Menú móvil */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setIsMobileMenuOpen(false)} />
          <div className="fixed inset-y-0 left-0 w-64 bg-card py-4 px-2 overflow-y-auto">
            <div className="mb-4 px-4">
              <span className="text-sm text-muted-foreground">
                {profile?.name} {profile?.last_name}
              </span>
            </div>
            <NavLinks />
          </div>
        </div>
      )}

      {/* Layout principal con sidebar */}
      <div className="flex min-h-screen pt-16">
        {/* Sidebar desktop */}
        <div className="hidden lg:block w-64 bg-card border-r fixed h-full left-0">
          <nav className="p-4">
            <NavLinks />
          </nav>
        </div>

        {/* Contenido principal */}
        <main className="flex-1 lg:pl-64">
          <div className="p-4 md:p-6 lg:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
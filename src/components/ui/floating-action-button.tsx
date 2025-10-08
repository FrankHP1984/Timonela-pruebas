import { useState } from "react"
import { Button } from "./button"
import { MenuIcon, Settings, Award, LogOut } from "lucide-react"

interface FloatingActionButtonProps {
  onSettingsClick?: () => void
  onAchievementsClick?: () => void
  onLogoutClick?: () => void
}

export function FloatingActionButton({
  onSettingsClick = () => {},
  onAchievementsClick = () => {},
  onLogoutClick = () => {},
}: FloatingActionButtonProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  return (
    <div className="flex flex-col gap-4 z-50">
      <Button 
        variant="outline" 
        className="text-white [&_svg]:size-8 bg-gradient-to-b from-sky-500 to-violet-400 rounded-[40px] shadow-[5px_5px_18px_0px_rgba(0,0,0,0.40)] outline-[3px] outline-offset-[-3px] outline-[#243877] w-16 h-16 z-50" 
        aria-label="Menú"
        onClick={() => setIsMenuOpen(!isMenuOpen)}
      >
        <MenuIcon size={32} className={`transform transition-transform duration-300 ${isMenuOpen ? 'rotate-45' : ''}`}/>
      </Button>
      <div className={`flex flex-col gap-4 transition-all duration-300 ${isMenuOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'}`}>
        <Button
          variant="outline"
          className="text-black [&_svg]:size-6 bg-white rounded-full shadow-[5px_5px_18px_0px_rgba(0,0,0,0.40)] outline-[3px] outline-offset-[-3px] outline-[#15b3ff] w-14 h-14 hover:scale-110 transition-transform"
          aria-label="Configuración"
          onClick={onSettingsClick}
        >
          <Settings className="text-black" />
        </Button>
        <Button
          variant="outline"
          className="text-black [&_svg]:size-6 bg-white rounded-full shadow-[5px_5px_18px_0px_rgba(0,0,0,0.40)] outline-[3px] outline-offset-[-3px] outline-[#15b3ff] w-14 h-14 hover:scale-110 transition-transform"
          aria-label="Logros"
          onClick={onAchievementsClick}
        >
          <Award className="text-black" />
        </Button>
        <Button
          variant="outline"
          className="text-black [&_svg]:size-6 bg-white rounded-full shadow-[5px_5px_18px_0px_rgba(0,0,0,0.40)] outline-[3px] outline-offset-[-3px] outline-[#15b3ff] w-14 h-14 hover:scale-110 transition-transform"
          aria-label="Cerrar sesión"
          onClick={onLogoutClick}
        >
          <LogOut className="text-black" />
        </Button>
      </div>
    </div>
  )
}

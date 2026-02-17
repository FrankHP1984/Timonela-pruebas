import { useState, useEffect, useCallback } from 'react';
import { SpaceBackground } from '@/components/SpaceBackground';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { useRankingPage } from '@/hooks/useRanking';
import { RankingFilters as RankingFiltersComponent, type RankingFilters as RankingFiltersType } from '@/components/ranking/RankingFilters';
import DoblonAndPositionIndicator from '@/components/DoblonAndPositionIndicator';
import NameBox from '@/components/nameBox';
import { useAuth } from '@/contexts/AuthContext';
import { CenterManagementService } from '@/services/center-management.service';
import { StudentDetail } from '@/types/centers';
import { toast } from 'sonner'
import { ROUTES } from '@/constants/routes';
import { useBackgroundAudio } from '@/hooks/useBackgroundAudio';
// =====================================
// TIPOS PARA EL SISTEMA DE RANKING
// =====================================

// Información de posición del usuario en el ranking
interface UserPosition {
  position: number;
  userDoubloons: number;
  modeSpecificInfo: Record<string, any>;
}

// Tipo base para elementos de ranking
interface BaseRankingItem {
  position: number;
  doubloons: number;
  centerName: string;
  course: string;
  educationalStage: string;
  province: string;
}

// Ranking libre - usuarios individuales
interface LibreUser extends BaseRankingItem {
  studentId: string;
  username: string;
  displayName: string;
}

// Ranking aula individual - usuarios de la misma aula
interface AulaIndividualUser extends BaseRankingItem {
  studentId: string;
  username: string;
  displayName: string;
  isCurrentUser: boolean;
}

// Ranking aula grupal - estudiantes grupales
interface AulaGrupalUser extends BaseRankingItem {
  studentId: string;
  username: string;
  isCurrentUser: boolean;
}

// Props para cada tabla de ranking
type LibreRankingTableProps = {
  data: LibreUser[];
  userPosition?: UserPosition | null;
  onLoadMore?: () => void;
  hasMore?: boolean;
  loading?: boolean;
};

type AulaIndividualRankingTableProps = {
  data: AulaIndividualUser[];
  userPosition?: UserPosition | null;
  onLoadMore?: () => void;
  hasMore?: boolean;
  loading?: boolean;
};

type AulaGrupalRankingTableProps = {
  data: AulaGrupalUser[];
  userPosition?: UserPosition | null;
  onLoadMore?: () => void;
  hasMore?: boolean;
  loading?: boolean;
};

// =====================================
// COMPONENTE POSICIÓN DEL USUARIO
// =====================================

interface UserPositionCardProps {
  userPosition: UserPosition | null;
  username?: string;
  rankingMode: string;
  loading?: boolean;
  isUserProfileLoading?: boolean;
}

function UserPositionCard({ userPosition, username, rankingMode: _rankingMode, loading, isUserProfileLoading }: UserPositionCardProps) {
   const navigate = useNavigate();
  if (loading && isUserProfileLoading) {
    return (
      <Card className="bg-amber-500/20 border-amber-400/50">
        <CardContent className="p-4">
          <div className="flex items-center justify-center">
            <div className="text-white">Cargando posición...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!userPosition) {
    return null;
  }

/*   const getModeLabel = (mode: string) => {
    switch (mode) {
      case 'libre': return 'Ranking Global';
      case 'aula_individual': return 'Ranking de Aula';
      case 'aula_grupal': return 'Ranking de Aulas';
      default: return 'Ranking';
    }
  }; */

  return (
    <div className="flex flex-col sm:flex-row w-full justify-between items-center gap-4 sm:gap-0 px-2 sm:px-0">
        {/* Logo */}
        <div className="flex-shrink-0">
          <a href={ROUTES.HOME.STUDENT}>
            <img src="/logo/logo.png" alt="Timonela" className="w-32 sm:w-full max-w-48 cursor-pointer" />
          </a>
        </div>

      
      {/* Stats + Botón flotante */}
      <div className="flex flex-col-reverse sm:flex-row items-center gap-4 sm:gap-8 w-full sm:w-auto justify-center sm:justify-end order-2 sm:order-2">
        <div className="flex flex-col-reverse items-center sm:items-start sm:mr-28">
          <DoblonAndPositionIndicator amount={userPosition.userDoubloons} positionRanking={userPosition.position} />
          <div className="rotate-6">
            <NameBox name={username || 'Estudiante'} />
          </div>
        </div>
        
        <Button
          onClick={() => navigate(ROUTES.HOME.STUDENT)}
          variant="primary"
          className="hover:bg-red-700 text-white p-2 rounded-lg transition-colors"
          size="lg"
        >
          <X className="w-6 h-6 sm:w-9 sm:h-9" />
        </Button>
      </div>
    </div>
  );
}

// =====================================
// TABLAS DE RANKING
// =====================================

function LibreRankingTable({ data, userPosition: _userPosition, onLoadMore, hasMore, loading }: LibreRankingTableProps) {
  return (
    <div className="w-full h-full overflow-auto max-h-[calc(100svh-300px)] scrollbar-thin">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px]">
          <thead className="sticky top-0 bg-black/60 z-10">
            <tr className="border-b-2 border-indigo-500/70">
              <th className="py-3 px-1 sm:py-5 sm:px-4 text-center font-bold text-xs sm:text-base lg:text-xl text-white font-timonela-title">Posición</th>
              <th className="py-3 px-1 sm:py-5 sm:px-4 text-center font-bold text-xs sm:text-base lg:text-xl text-white font-timonela-title">Usuario</th>
              <th className="py-3 px-1 sm:py-5 sm:px-4 text-center font-bold text-xs sm:text-base lg:text-xl text-white font-timonela-title">Puntuación</th>
              <th className="py-3 px-1 sm:py-5 sm:px-4 text-center font-bold text-xs sm:text-base lg:text-xl text-white font-timonela-title hidden md:table-cell">Centro</th>
              <th className="py-3 px-1 sm:py-5 sm:px-4 text-center font-bold text-xs sm:text-base lg:text-xl text-white font-timonela-title hidden lg:table-cell">Curso</th>
              <th className="py-3 px-1 sm:py-5 sm:px-4 text-center font-bold text-xs sm:text-base lg:text-xl text-white font-timonela-title hidden lg:table-cell">Provincia</th>
            </tr>
          </thead>
          <tbody>
            {data.map((user) => (
              <tr key={`${user.position}-${user.studentId}`}
                className="border-b border-indigo-500/50 hover:bg-indigo-900/50 transition-colors">
                <td className="py-2 px-1 sm:py-4 sm:px-2 text-center text-white font-bold text-sm sm:text-base">{user.position}</td>
                <td className="py-2 px-1 sm:py-4 sm:px-2 text-center text-white text-sm sm:text-base truncate max-w-[120px] sm:max-w-none">{user.displayName}</td>
                <td className="py-2 px-1 sm:py-4 sm:px-2 text-center text-white flex items-center justify-center gap-1 text-sm sm:text-base">
                  <span>{user.doubloons}</span>
                  <span className="text-yellow-400">🪙</span>
                </td>
                <td className="py-2 px-1 sm:py-4 sm:px-2 text-center text-white text-sm sm:text-base hidden md:table-cell truncate max-w-[150px]">{user.centerName}</td>
                <td className="py-2 px-1 sm:py-4 sm:px-2 text-center text-white text-sm sm:text-base hidden lg:table-cell">{user.course}</td>
                <td className="py-2 px-1 sm:py-4 sm:px-2 text-center text-white text-sm sm:text-base hidden lg:table-cell">{user.province}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hasMore && (
        <div className="p-4 text-center">
          <Button
            onClick={onLoadMore}
            disabled={loading}
            className="bg-indigo-600 hover:bg-indigo-700 text-white w-full sm:w-auto"
          >
            {loading ? 'Cargando...' : 'Cargar más'}
          </Button>
        </div>
      )}
    </div>
  );
}

function AulaIndividualRankingTable({ data, userPosition: _userPosition, onLoadMore, hasMore, loading }: AulaIndividualRankingTableProps) {
  return (
    <div className="w-full h-full overflow-auto max-h-[calc(100svh-300px)] scrollbar-thin">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px]">
          <thead className="sticky top-0 bg-black/60 z-10">
            <tr className="border-b-2 border-indigo-500/70">
              <th className="py-3 px-1 sm:py-5 sm:px-4 text-center font-bold text-xs sm:text-base lg:text-xl text-white font-timonela-title">Posición</th>
              <th className="py-3 px-1 sm:py-5 sm:px-4 text-center font-bold text-xs sm:text-base lg:text-xl text-white font-timonela-title">Usuario</th>
              <th className="py-3 px-1 sm:py-5 sm:px-4 text-center font-bold text-xs sm:text-base lg:text-xl text-white font-timonela-title">Puntuación</th>
              <th className="py-3 px-1 sm:py-5 sm:px-4 text-center font-bold text-xs sm:text-base lg:text-xl text-white font-timonela-title hidden md:table-cell">Centro</th>
              <th className="py-3 px-1 sm:py-5 sm:px-4 text-center font-bold text-xs sm:text-base lg:text-xl text-white font-timonela-title hidden lg:table-cell">Curso</th>
            </tr>
          </thead>
          <tbody>
            {data.map((user) => (
              <tr key={`${user.position}-${user.studentId}`}
                className={`border-b border-indigo-500/50 hover:bg-indigo-900/50 transition-colors ${user.isCurrentUser ? 'bg-amber-500/20 border-amber-400' : ''}`}>
                <td className="py-2 px-1 sm:py-4 sm:px-2 text-center text-white font-bold text-sm sm:text-base">{user.position}</td>
                <td className="py-2 px-1 sm:py-4 sm:px-2 text-center text-white text-sm sm:text-base">
                  <span className="truncate max-w-[120px] sm:max-w-none inline-block">{user.displayName}</span>
                  {user.isCurrentUser && <span className="ml-2 text-amber-400">★</span>}
                </td>
                <td className="py-2 px-1 sm:py-4 sm:px-2 text-center text-white flex items-center justify-center gap-1 text-sm sm:text-base">
                  <span>{user.doubloons}</span>
                  <span className="text-yellow-400">🪙</span>
                </td>
                <td className="py-2 px-1 sm:py-4 sm:px-2 text-center text-white text-sm sm:text-base hidden md:table-cell truncate max-w-[150px]">{user.centerName}</td>
                <td className="py-2 px-1 sm:py-4 sm:px-2 text-center text-white text-sm sm:text-base hidden lg:table-cell">{user.course}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hasMore && (
        <div className="p-4 text-center">
          <Button
            onClick={onLoadMore}
            disabled={loading}
            className="bg-indigo-600 hover:bg-indigo-700 text-white w-full sm:w-auto"
          >
            {loading ? 'Cargando...' : 'Cargar más'}
          </Button>
        </div>
      )}
    </div>
  );
}

function AulaGrupalRankingTable({ data, userPosition: _userPosition, onLoadMore, hasMore, loading }: AulaGrupalRankingTableProps) {
  return (
    <div className="w-full h-full overflow-auto max-h-[calc(100svh-300px)] scrollbar-thin">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[800px]">
          <thead className="sticky top-0 bg-black/60 z-10">
            <tr className="border-b-2 border-indigo-500/70">
              <th className="py-3 px-1 sm:py-5 sm:px-4 text-center font-bold text-xs sm:text-base lg:text-xl text-white font-timonela-title">Posición</th>
              <th className="py-3 px-1 sm:py-5 sm:px-4 text-center font-bold text-xs sm:text-base lg:text-xl text-white font-timonela-title">Grupo</th>
              <th className="py-3 px-1 sm:py-5 sm:px-4 text-center font-bold text-xs sm:text-base lg:text-xl text-white font-timonela-title">Puntuación</th>
              <th className="py-3 px-1 sm:py-5 sm:px-4 text-center font-bold text-xs sm:text-base lg:text-xl text-white font-timonela-title hidden md:table-cell">Etapa</th>
              <th className="py-3 px-1 sm:py-5 sm:px-4 text-center font-bold text-xs sm:text-base lg:text-xl text-white font-timonela-title hidden md:table-cell">Centro</th>
              <th className="py-3 px-1 sm:py-5 sm:px-4 text-center font-bold text-xs sm:text-base lg:text-xl text-white font-timonela-title hidden lg:table-cell">Curso</th>
              <th className="py-3 px-1 sm:py-5 sm:px-4 text-center font-bold text-xs sm:text-base lg:text-xl text-white font-timonela-title hidden lg:table-cell">Provincia</th>
            </tr>
          </thead>
          <tbody>
            {data.map((estudiante) => (
              <tr key={`${estudiante.position}-${estudiante.studentId}`}
                className={`border-b border-indigo-500/50 hover:bg-indigo-900/50 transition-colors ${estudiante.isCurrentUser ? 'bg-amber-500/20 border-amber-400' : ''}`}>
                <td className="py-2 px-1 sm:py-4 sm:px-2 text-center text-white font-bold text-sm sm:text-base">{estudiante.position}</td>
                <td className="py-2 px-1 sm:py-4 sm:px-2 text-center text-white text-sm sm:text-base">
                  <span className="truncate max-w-[120px] sm:max-w-none inline-block">{estudiante.username}</span>
                  {estudiante.isCurrentUser && <span className="ml-2 text-amber-400">★</span>}
                </td>
                <td className="py-2 px-1 sm:py-4 sm:px-2 text-center text-white flex items-center justify-center gap-1 text-sm sm:text-base">
                  <span>{estudiante.doubloons}</span>
                  <span className="text-yellow-400">🪙</span>
                </td>
                <td className="py-2 px-1 sm:py-4 sm:px-2 text-center text-white text-sm sm:text-base hidden md:table-cell">{estudiante.educationalStage}</td>
                <td className="py-2 px-1 sm:py-4 sm:px-2 text-center text-white text-sm sm:text-base hidden md:table-cell truncate max-w-[150px]">{estudiante.centerName}</td>
                <td className="py-2 px-1 sm:py-4 sm:px-2 text-center text-white text-sm sm:text-base hidden lg:table-cell">{estudiante.course}</td>
                <td className="py-2 px-1 sm:py-4 sm:px-2 text-center text-white text-sm sm:text-base hidden lg:table-cell">{estudiante.province}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hasMore && (
        <div className="p-4 text-center">
          <Button
            onClick={onLoadMore}
            disabled={loading}
            className="bg-indigo-600 hover:bg-indigo-700 text-white w-full sm:w-auto"
          >
            {loading ? 'Cargando...' : 'Cargar más'}
          </Button>
        </div>
      )}
    </div>
  );
}

// =====================================
// COMPONENTE PRINCIPAL
// =====================================

export default function RankingPage() {

  const { user, profile, isLoading } = useAuth()
  const [student, setStudent] = useState<StudentDetail | null>(null)
  const [isUserProfileLoading, setIsUserProfileLoading] = useState(true)
  const centerService = new CenterManagementService()
  
  // Audio de fondo para la página de ranking
  const backgroundAudio = useBackgroundAudio('/sounds/temas/Scoreboard.mp3', {
    volume: 0.4,
    loop: true,
    autoplay: true
  })
  
  // Debug en desarrollo
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      ;(window as any).debugRankingAudio = {
        ...backgroundAudio,
        forcePlay: backgroundAudio.play,
        forceStop: backgroundAudio.stop
      }
      console.log('Ranking audio debug info:', backgroundAudio.debug)
    }
  }, [backgroundAudio])
  
  // Hook principal que maneja todo el estado del ranking
  const {
    userId,
    userLoading,
    recommendedMode,
    modeLoading,
    rankingData,
    userPosition,
    hasMore,
    rankingLoading,
    rankingError,
    refetchAll,
    loadMore,
    switchMode,
    applyFilters,
    currentMode,
    currentFilters,
  } = useRankingPage();

  // Estados locales para UI
  const [activeTab, setActiveTab] = useState(currentMode);

  // Sincronizar tab activo con el modo actual
  useEffect(() => {
    setActiveTab(currentMode);
  }, [currentMode]);


  // Obtener el nombre de usuario del perfil
  useEffect(() => {
    if(!user || isLoading) return;
    if (user && profile?.role === 'student') {
      fetchStudentData()
    }
  }, [user, profile,isLoading])

  const fetchStudentData = async () => {
    if (!user?.id) return

    setIsUserProfileLoading(true)
    try {
      // Obtener detalles del estudiante
      const studentResult = await centerService.getStudentDetail(user.id)
      if (studentResult.error) {
        toast.error(studentResult.error)
        return
      }
      setStudent(studentResult.data || null)


    } catch (error) {
      console.error('Error fetching student data:', error)
      toast.error('Error al cargar los datos del estudiante')
    } finally {
      setIsUserProfileLoading(false)
    }
  }


  // Manejar cambio de tab
  const handleTabChange = useCallback((newTab: string) => {
    setActiveTab(newTab as 'libre' | 'aula_individual' | 'aula_grupal');
    switchMode(newTab as 'libre' | 'aula_individual' | 'aula_grupal');
  }, [switchMode]);

  // Manejar cambio de filtros
  const handleFiltersChange = useCallback((newFilters: RankingFiltersType) => {
    applyFilters(newFilters);
  }, [applyFilters]);

  // Manejar carga de más datos
  const handleLoadMore = useCallback(() => {
    if (!rankingLoading && hasMore) {
      loadMore();
    }
  }, [rankingLoading, hasMore, loadMore]);

  // Mostrar loader inicial
  if (userLoading || modeLoading) {
    return (
      <div
        className="w-full min-h-screen min-h-[100svh] fixed top-0 left-0 overflow-hidden flex items-center justify-center"
        style={{
          backgroundImage: 'url("/bg/conceptArtEspacio.webp")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}

      >
        <SpaceBackground />
        <div className="text-white text-xl flex items-center gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          Cargando rankings...
        </div>
      </div>
    );
  }

  return (
    <div
      className="w-full min-h-screen min-h-[100svh] fixed top-0 left-0 overflow-auto"
      style={{
        backgroundImage: 'url("/bg/conceptArtEspacio.webp")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}

    >
      <SpaceBackground />

      <div className="absolute inset-0 flex flex-col">
        {/* Header */}
        <div className="flex-shrink-0 p-2 sm:p-4 lg:p-6">
          
          {/* Posición del usuario */}
          <UserPositionCard
            userPosition={userPosition}
            username={student?.profile?.name || profile?.name || 'Estudiante'}
            rankingMode={activeTab}
            loading={rankingLoading}
            isUserProfileLoading={isUserProfileLoading}
          />
        </div>

        {/* Content */}
        <div className="flex-1 px-2 sm:px-4 lg:px-6 pb-4 sm:pb-6 space-y-4 sm:space-y-6 overflow-auto">

          
          {/* Filtros */}
          <RankingFiltersComponent
            filters={currentFilters}
            onFiltersChange={handleFiltersChange}
            disabled={rankingLoading}
          />

          {/* Error Alert */}
          {rankingError && (
            <Card className="bg-red-500/20 border-red-400/50">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-red-200">
                  <X className="w-5 h-5" />
                  <span>Error: {rankingError}</span>
                  <Button
                    onClick={refetchAll}
                    size="sm"
                    variant="outline"
                    className="ml-auto"
                  >
                    Reintentar
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}





          {/* Tabs y Tablas */}
          <Card className="bg-black/40 border-indigo-500/30 flex-1 overflow-hidden">
            <CardContent className="p-0 h-full">
              <Tabs value={activeTab} onValueChange={handleTabChange} className="h-full flex flex-col gap-10 md:gap-0">
                <div className="flex-shrink-0 p-3 sm:p-6 pb-0">
                  <TabsList className="flex flex-col sm:flex-row gap-1 sm:gap-2 w-full sm:w-1/2 bg-transparent">
                    <TabsTrigger
                      value="libre"
                      className="data-[state=active]:bg-white bg-indigo-600 data-[state=active]:text-black text-white font-timonela-title text-xs sm:text-sm w-full sm:w-auto"
                      disabled={rankingLoading}
                    >
                      Modo Libre
                      {currentMode === 'libre' && recommendedMode?.mode === 'libre' && (
                        <span className="ml-1 text-xs">★</span>
                      )}
                    </TabsTrigger>
                    <TabsTrigger
                      value="aula_individual"
                      className="data-[state=active]:bg-white bg-indigo-600 data-[state=active]:text-black text-white font-timonela-title text-xs sm:text-sm w-full sm:w-auto"
                      disabled={rankingLoading || !userId}
                    >
                      Aula Individual
                      {currentMode === 'aula_individual' && recommendedMode?.mode === 'aula_individual' && (
                        <span className="ml-1 text-xs">★</span>
                      )}
                    </TabsTrigger>
                    <TabsTrigger
                      value="aula_grupal"
                      className="data-[state=active]:bg-white bg-indigo-600 data-[state=active]:text-black text-white font-timonela-title text-xs sm:text-sm w-full sm:w-auto"
                      disabled={rankingLoading || !userId}
                    >
                      Aula Grupal
                      {currentMode === 'aula_grupal' && recommendedMode?.mode === 'aula_grupal' && (
                        <span className="ml-1 text-xs">★</span>
                      )}
                    </TabsTrigger>
                  </TabsList>
                </div>

                <div className="flex-1 overflow-hidden">
                  <TabsContent value="libre" className="h-full mt-0 p-3 sm:p-6 pt-2 sm:pt-4">
                    <LibreRankingTable
                      data={activeTab === 'libre' ? rankingData : []}
                      userPosition={userPosition}
                      onLoadMore={handleLoadMore}
                      hasMore={hasMore}
                      loading={rankingLoading}
                    />
                  </TabsContent>

                  <TabsContent value="aula_individual" className="h-full mt-0 p-3 sm:p-6 pt-2 sm:pt-4">
                    <AulaIndividualRankingTable
                      data={activeTab === 'aula_individual' ? rankingData : []}
                      userPosition={userPosition}
                      onLoadMore={handleLoadMore}
                      hasMore={hasMore}
                      loading={rankingLoading}
                    />
                  </TabsContent>

                  <TabsContent value="aula_grupal" className="h-full mt-0 p-3 sm:p-6 pt-2 sm:pt-4">
                    <AulaGrupalRankingTable
                      data={activeTab === 'aula_grupal' ? rankingData : []}
                      userPosition={userPosition}
                      onLoadMore={handleLoadMore}
                      hasMore={hasMore}
                      loading={rankingLoading}
                    />
                  </TabsContent>
                </div>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}


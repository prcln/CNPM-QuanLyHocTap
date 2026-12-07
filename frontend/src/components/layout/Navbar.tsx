import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Sun, Moon, Home } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { PortalTab } from '@/components/portal/Sidebar'

interface NavbarProps {
  onEnterPortal: () => void
  isDark: boolean
  toggleDarkMode: () => void
  activeView: 'landing' | 'portal'
  onNavigateHome: () => void
  activeTab: PortalTab
  onSelectTab: (tab: PortalTab) => void
}

type LandingSection = 'hero' | 'features' | 'quyche' | 'faq'

const LANDING_NAV_ITEMS: { id: LandingSection; label: string }[] = [
  { id: 'hero', label: 'Trang chủ' },
  { id: 'features', label: 'Tính năng' },
  { id: 'quyche', label: 'Quy chế tín chỉ' },
  { id: 'faq', label: 'Hỏi đáp' },
]

const PORTAL_NAV_ITEMS: { id: PortalTab; label: string }[] = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'courses', label: 'Học phần' },
  { id: 'assignments', label: 'Bài tập' },
  { id: 'grades', label: 'Bảng điểm' },
  { id: 'schedule', label: 'Thời khóa biểu' },
  { id: 'activities', label: 'Ngoại khóa' },
]

export const Navbar: React.FC<NavbarProps> = ({
  onEnterPortal,
  isDark,
  toggleDarkMode,
  activeView,
  onNavigateHome,
  activeTab,
  onSelectTab,
}) => {
  const [activeSection, setActiveSection] = useState<LandingSection>('hero')

  useEffect(() => {
    if (activeView !== 'landing') return

    const handleScroll = () => {
      const scrollMarker = window.scrollY + 140
      let current: LandingSection = 'hero'
      for (const item of LANDING_NAV_ITEMS) {
        const el = document.getElementById(item.id)
        if (el && el.offsetTop <= scrollMarker) {
          current = item.id
        }
      }
      setActiveSection(current)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [activeView])

  const handleLandingClick = (sectionId: LandingSection) => {
    setActiveSection(sectionId)
    if (sectionId === 'hero') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' })
  }

  const getDesktopItemClass = (isActive: boolean) =>
    `relative px-3.5 py-1.5 rounded-full text-xs uppercase tracking-[0.07em] transition-all whitespace-nowrap cursor-pointer ${
      isActive
        ? 'font-bold text-primary bg-primary/10 dark:bg-primary/15'
        : 'font-semibold text-muted-foreground hover:text-foreground hover:bg-accent/60'
    }`

  const getMobileItemClass = (isActive: boolean) =>
    `px-3 py-1 rounded-full text-[11px] uppercase tracking-[0.06em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      isActive
        ? 'font-bold bg-primary/12 text-primary'
        : 'font-semibold text-muted-foreground hover:text-foreground'
    }`

  const handleLogoClick = () => {
    if (activeView === 'portal') {
      onSelectTab('overview')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    setActiveSection('hero')
    onNavigateHome()
  }

  return (
    <header className="sticky top-0 z-50 w-full px-3 sm:px-6 pt-3 pb-1">
      <div className="mx-auto max-w-7xl rounded-full border border-border/80 bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/75 transition-colors shadow-sm px-4 sm:px-7 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo — Quay lại trang chủ */}
        <button
          type="button"
          onClick={handleLogoClick}
          title={activeView === 'portal' ? 'Quay lại trang chủ Cổng Sinh Viên' : 'Quay lại trang chủ'}
          aria-label="Quay lại trang chủ"
          className="flex items-center gap-3 cursor-pointer group text-left shrink-0 rounded-full pr-2 py-1 hover:bg-accent/40 transition-colors"
        >
          <div className="relative shrink-0">
            <img
              src="/logo-icon.png"
              alt="Logo CNPM QLHT"
              className="h-9 w-9 sm:h-10 sm:w-10 object-contain group-hover:scale-105 transition-transform duration-200 drop-shadow-sm"
            />
            <span className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-background border border-border flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-2xs">
              <Home className="h-2.5 w-2.5 text-primary" />
            </span>
          </div>
          <div className="space-y-0.5">
            <span className="block font-black tracking-tight text-xl sm:text-2xl leading-none bg-clip-text text-transparent bg-gradient-to-r from-sky-600 via-blue-600 to-cyan-600 dark:from-sky-400 dark:to-cyan-300">
              CNPM • QLHT
            </span>
            <p className="text-xs sm:text-[13px] text-muted-foreground hidden sm:block font-medium leading-none">
              Cổng Quản Lý Học Tập
            </p>
          </div>
        </button>

        {/* Center Evenly Spaced Navigation */}
        {activeView === 'landing' ? (
          <nav className="hidden md:flex flex-1 items-center justify-evenly max-w-2xl mx-auto px-2">
            {LANDING_NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLandingClick(item.id)}
                  className={getDesktopItemClass(isActive)}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_rgba(14,165,233,0.7)]" />
                  )}
                </button>
              )
            })}
          </nav>
        ) : (
          <nav className="hidden lg:flex flex-1 items-center justify-evenly px-2">
            {PORTAL_NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={getDesktopItemClass(isActive)}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_rgba(14,165,233,0.7)]" />
                  )}
                </button>
              )
            })}
          </nav>
        )}

        {/* Right actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Theme switcher */}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleDarkMode}
            className="h-10 w-10 rounded-full border border-border/70 hover:bg-accent cursor-pointer"
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-700" />}
          </Button>

          {/* Primary view switch CTA (symmetric between Landing & Portal) */}
          {activeView === 'landing' ? (
            <Button
              onClick={onEnterPortal}
              className="rounded-full bg-gradient-to-r from-sky-600 via-blue-600 to-cyan-700 hover:from-sky-700 hover:to-blue-700 text-white font-semibold shadow-sm shadow-sky-500/20 px-5 h-10 text-sm group transition-all duration-200 cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <span>Cổng Sinh Viên</span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Button>
          ) : (
            <Button
              onClick={onNavigateHome}
              className="rounded-full bg-gradient-to-r from-sky-600 via-blue-600 to-cyan-700 hover:from-sky-700 hover:to-blue-700 text-white font-semibold shadow-sm shadow-sky-500/20 px-5 h-10 text-sm group transition-all duration-200 cursor-pointer"
              title="Về Trang Giới Thiệu"
            >
              <span className="flex items-center gap-1.5">
                <ArrowLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" />
                <span>Giới Thiệu</span>
              </span>
            </Button>
          )}
        </div>
      </div>

      {/* Responsive Nav Strip for smaller screens */}
      {activeView === 'landing' ? (
        <nav className="md:hidden mx-auto max-w-7xl mt-2 rounded-full border border-border/70 bg-background/90 backdrop-blur-md px-3 py-1.5 flex items-center justify-between gap-2 overflow-x-auto shadow-xs">
          {LANDING_NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleLandingClick(item.id)}
              className={getMobileItemClass(activeSection === item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      ) : (
        <nav className="lg:hidden mx-auto max-w-7xl mt-2 rounded-full border border-border/70 bg-background/90 backdrop-blur-md px-3 py-1.5 flex items-center justify-between gap-2 overflow-x-auto shadow-xs">
          {PORTAL_NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={getMobileItemClass(activeTab === item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  )
}

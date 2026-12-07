import { useState } from 'react'
import { ArrowRight, Sun, Moon, BookOpen } from 'lucide-react'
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

type LandingSection = 'top' | 'features' | 'quyche' | 'faq'

export const Navbar: React.FC<NavbarProps> = ({
  onEnterPortal,
  isDark,
  toggleDarkMode,
  activeView,
  onNavigateHome,
  activeTab,
  onSelectTab,
}) => {
  const [activeSection, setActiveSection] = useState<LandingSection>('top')

  const landingNavItems: { id: LandingSection; label: string; href?: string }[] = [
    { id: 'top', label: 'Trang chủ' },
    { id: 'features', label: 'Tính năng', href: '#features' },
    { id: 'quyche', label: 'Quy chế tín chỉ', href: '#quyche' },
    { id: 'faq', label: 'Hỏi đáp', href: '#faq' },
  ]

  const portalNavItems: { id: PortalTab; label: string }[] = [
    { id: 'overview', label: 'Tổng quan' },
    { id: 'courses', label: 'Học phần' },
    { id: 'assignments', label: 'Bài tập' },
    { id: 'grades', label: 'Bảng điểm' },
    { id: 'schedule', label: 'Thời khóa biểu' },
    { id: 'activities', label: 'Ngoại khóa' },
  ]

  const handleLandingClick = (item: { id: LandingSection; href?: string }) => {
    setActiveSection(item.id)
    if (item.id === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full px-3 sm:px-6 pt-3 pb-1">
      <div className="mx-auto max-w-7xl rounded-full border border-border/80 bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/75 transition-colors shadow-sm px-4 sm:px-7 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => {
            setActiveSection('top')
            onNavigateHome()
          }}
          className="flex items-center gap-3 cursor-pointer group text-left shrink-0"
        >
          <img
            src="/logo-icon.png"
            alt="Logo CNPM QLHT"
            className="h-9 w-9 sm:h-10 sm:w-10 object-contain shrink-0 group-hover:scale-105 transition-transform duration-200 drop-shadow-sm"
          />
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
            {landingNavItems.map((item) => {
              const isActive = activeSection === item.id
              if (item.href) {
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={() => handleLandingClick(item)}
                    className={`relative py-1.5 text-xs uppercase tracking-[0.08em] font-semibold transition-colors whitespace-nowrap ${
                      isActive
                        ? 'text-foreground drop-shadow-[0_0_8px_rgba(56,189,248,0.35)]'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rounded-full bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.8)]" />
                    )}
                  </a>
                )
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLandingClick(item)}
                  className={`relative py-1.5 text-xs uppercase tracking-[0.08em] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'text-foreground drop-shadow-[0_0_8px_rgba(56,189,248,0.35)]'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rounded-full bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.8)]" />
                  )}
                </button>
              )
            })}
          </nav>
        ) : (
          <nav className="hidden lg:flex flex-1 items-center justify-evenly px-2">
            {portalNavItems.map((item) => {
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-1.5 text-xs uppercase tracking-[0.06em] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'text-foreground drop-shadow-[0_0_8px_rgba(56,189,248,0.35)]'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rounded-full bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.8)]" />
                  )}
                </button>
              )
            })}
          </nav>
        )}

        {/* Right actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          {activeView === 'portal' && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onNavigateHome}
              className="h-9 px-3 rounded-full text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent cursor-pointer gap-1.5"
              title="Về Trang Giới Thiệu"
            >
              <BookOpen className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <span className="hidden xl:inline">Giới thiệu</span>
            </Button>
          )}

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

          {/* Enter Portal CTA */}
          {activeView === 'landing' && (
            <Button
              onClick={onEnterPortal}
              className="rounded-full bg-gradient-to-r from-sky-600 via-blue-600 to-cyan-700 hover:from-sky-700 hover:to-blue-700 text-white font-semibold shadow-sm shadow-sky-500/20 px-5 h-10 text-sm group transition-all duration-200 cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <span>Cổng Sinh Viên</span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Button>
          )}
        </div>
      </div>

      {/* Responsive Portal Nav for smaller screens (< lg) */}
      {activeView === 'portal' && (
        <nav className="lg:hidden mx-auto max-w-7xl mt-2 rounded-full border border-border/70 bg-background/90 backdrop-blur-md px-3 py-1.5 flex items-center justify-between gap-2 overflow-x-auto shadow-xs">
          {portalNavItems.map((item) => {
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative px-3 py-1 rounded-full text-[11px] uppercase tracking-[0.06em] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </nav>
      )}
    </header>
  )
}

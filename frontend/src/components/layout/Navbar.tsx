import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Globe,
  Home,
  KeyRound,
  LayoutDashboard,
  LogIn,
  LogOut,
  Moon,
  Sun,
  User,
} from 'lucide-react'
import { ChangePasswordModal } from '@/components/auth/ChangePasswordModal'
import { NotificationCenter } from '@/components/notifications/NotificationCenter'
import { InDevelopmentBadge } from '@/components/shared/InDevelopment'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'
import type { PortalTab } from '@/components/portal/Sidebar'

interface NavbarProps {
  onEnterPortal: () => void
  onNavigateProfile?: () => void
  isDark: boolean
  toggleDarkMode: () => void
  activeView: 'landing' | 'portal' | 'login' | 'profile'
  onNavigateHome: () => void
  onNavigateLogin: () => void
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

const PORTAL_NAV_ITEMS: { id: PortalTab; label: string; inDevelopment?: boolean }[] = [
  { id: 'courses', label: 'Học phần' },
  { id: 'assignments', label: 'Bài tập' },
  { id: 'documents', label: 'Tài liệu' },
  { id: 'grades', label: 'Bảng điểm' },
  { id: 'schedule', label: 'Thời khóa biểu' },
  { id: 'activities', label: 'Ngoại khóa' },
  { id: 'ai', label: 'Trợ lý AI' },
]

// Quản trị viên chỉ quản lý người dùng (UC005)
const ADMIN_NAV_ITEMS: { id: PortalTab; label: string; inDevelopment?: boolean }[] = [
  { id: 'admin', label: 'Người dùng' },
]

export const Navbar: React.FC<NavbarProps> = ({
  onEnterPortal,
  onNavigateProfile,
  isDark,
  toggleDarkMode,
  activeView,
  onNavigateHome,
  onNavigateLogin,
  activeTab,
  onSelectTab,
}) => {
  const { user, isAuthenticated, logout } = useAuth()
  const [activeSection, setActiveSection] = useState<LandingSection>('hero')
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const profileMenuRef = useRef<HTMLDivElement>(null)
  const programmaticScrollRef = useRef<{
    target: LandingSection
    timeoutId: ReturnType<typeof setTimeout> | null
  } | null>(null)
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  const clearProgrammaticScroll = () => {
    if (programmaticScrollRef.current?.timeoutId) {
      clearTimeout(programmaticScrollRef.current.timeoutId)
    }
    programmaticScrollRef.current = null
  }

  useEffect(() => {
    return () => {
      clearProgrammaticScroll()
    }
  }, [])

  useEffect(() => {
    if (activeView !== 'landing') return

    const handleScroll = () => {
      if (programmaticScrollRef.current) {
        if (programmaticScrollRef.current.timeoutId) {
          clearTimeout(programmaticScrollRef.current.timeoutId)
        }
        programmaticScrollRef.current.timeoutId = setTimeout(() => {
          programmaticScrollRef.current = null
        }, 140)
        return
      }

      const isAtPageBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24
      if (isAtPageBottom) {
        const lastSection = LANDING_NAV_ITEMS[LANDING_NAV_ITEMS.length - 1].id
        setActiveSection((prev) => (prev === lastSection ? prev : lastSection))
        return
      }

      const scrollMarker = window.scrollY + 140
      let current: LandingSection = 'hero'
      for (const item of LANDING_NAV_ITEMS) {
        const el = document.getElementById(item.id)
        if (el && el.offsetTop <= scrollMarker) {
          current = item.id
        }
      }
      setActiveSection((prev) => (prev === current ? prev : current))
    }

    const cancelLockOnManualInput = () => {
      clearProgrammaticScroll()
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('wheel', cancelLockOnManualInput, { passive: true })
    window.addEventListener('touchmove', cancelLockOnManualInput, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('wheel', cancelLockOnManualInput)
      window.removeEventListener('touchmove', cancelLockOnManualInput)
    }
  }, [activeView])

  useEffect(() => {
    if (!isProfileOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsProfileOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isProfileOpen])

  const getRoleInfo = (role?: string) => {
    switch (role) {
      case 'AD':
        return { label: 'Quản trị', color: 'text-amber-600 dark:text-amber-400' }
      case 'GV':
        return { label: 'Giảng viên', color: 'text-emerald-600 dark:text-emerald-400' }
      case 'SV':
      default:
        return { label: 'Sinh viên', color: 'text-sky-600 dark:text-sky-400' }
    }
  }

  const roleInfo = getRoleInfo(user?.role)
  const portalItems = user?.role === 'AD' ? ADMIN_NAV_ITEMS : PORTAL_NAV_ITEMS

  const handleLandingClick = (sectionId: LandingSection) => {
    clearProgrammaticScroll()
    setActiveSection(sectionId)
    programmaticScrollRef.current = {
      target: sectionId,
      timeoutId: setTimeout(() => {
        programmaticScrollRef.current = null
      }, 700),
    }

    if (sectionId === 'hero') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' })
  }

  const isPortalItemActive = (itemId: PortalTab) => {
    if (activeView !== 'portal') return false
    if (itemId === 'grades') {
      return activeTab === 'grades' || activeTab === 'simulator'
    }
    return activeTab === itemId
  }

  const getDesktopItemClass = (isActive: boolean, padding = 'px-3.5') =>
    `relative inline-flex items-center justify-center ${padding} py-1.5 rounded-full text-xs uppercase tracking-[0.07em] transition-colors duration-150 whitespace-nowrap cursor-pointer ${
      isActive
        ? 'font-bold text-primary bg-primary/10 dark:bg-primary/15'
        : 'font-semibold text-muted-foreground hover:text-foreground hover:bg-accent/60'
    }`

  const getMobileItemClass = (isActive: boolean) =>
    `inline-flex items-center justify-center px-3 py-1 rounded-full text-[11px] uppercase tracking-[0.06em] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
      isActive
        ? 'font-bold bg-primary/12 text-primary'
        : 'font-semibold text-muted-foreground hover:text-foreground'
    }`

  const renderStableLabel = (label: string) => (
    <span className="inline-grid place-items-center">
      <span className="col-start-1 row-start-1">{label}</span>
      <span
        aria-hidden="true"
        className="col-start-1 row-start-1 invisible font-bold pointer-events-none select-none"
      >
        {label}
      </span>
    </span>
  )

  const handleLogoClick = () => {
    setIsProfileOpen(false)
    if ((activeView === 'portal' || activeView === 'profile') && isAuthenticated) {
      onSelectTab('overview')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    setActiveSection('hero')
    onNavigateHome()
  }

  const handleLogout = async () => {
    setIsProfileOpen(false)
    await logout()
    onNavigateLogin()
  }

  return (
    <header className="sticky top-0 z-50 w-full px-3 sm:px-6 pt-3 pb-1">
      <div className="mx-auto max-w-7xl rounded-full border border-border/80 bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/75 transition-colors shadow-sm px-4 sm:px-7 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo — Click to open Overview in Portal or Home on Landing */}
        <button
          type="button"
          onClick={handleLogoClick}
          title={activeView === 'portal' ? 'Về Bảng điều khiển Tổng quan' : 'Quay lại trang chủ'}
          aria-label={activeView === 'portal' ? 'Về Bảng điều khiển Tổng quan' : 'Quay lại trang chủ'}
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
        {activeView === 'landing' && (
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
                  {renderStableLabel(item.label)}
                  {isActive && (
                    <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_rgba(14,165,233,0.7)]" />
                  )}
                </button>
              )
            })}
          </nav>
        )}

        {(activeView === 'portal' || activeView === 'profile') && isAuthenticated && (
          <nav className="hidden xl:flex flex-1 items-center justify-evenly max-w-3xl mx-auto px-2">
            {portalItems.map((item) => {
              const isActive = isPortalItemActive(item.id)
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={getDesktopItemClass(isActive, 'px-2')}
                >
                  {renderStableLabel(item.label)}
                  {item.inDevelopment && <span className="ml-1"><InDevelopmentBadge /></span>}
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
            className="h-9 w-9 sm:h-10 sm:w-10 rounded-full border border-border/70 hover:bg-accent cursor-pointer"
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-700" />}
          </Button>

          {/* Authentication & Profile Dropdown */}
          {isAuthenticated && user ? (
            <div className="flex items-center gap-2">
              {(!user.role || user.role === 'SV') && (
                <NotificationCenter
                  enabled={isAuthenticated}
                  onNavigateTab={(tab) => {
                    if (activeView !== 'portal') onEnterPortal()
                    onSelectTab(tab)
                  }}
                />
              )}
              {activeView !== 'portal' && (
                <Button
                  onClick={onEnterPortal}
                  className="hidden sm:inline-flex rounded-full bg-gradient-to-r from-sky-600 via-blue-600 to-cyan-700 hover:from-sky-700 hover:to-blue-700 text-white font-semibold shadow-sm shadow-sky-500/20 px-4 sm:px-5 h-9 sm:h-10 text-xs sm:text-sm group transition-all duration-200 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <span>Cổng Sinh Viên</span>
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </Button>
              )}

              {/* User Profile Dropdown */}
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsProfileOpen((prev) => !prev)}
                  aria-haspopup="menu"
                  aria-expanded={isProfileOpen}
                  aria-label="Menu tài khoản"
                  className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border border-border/70 bg-card/70 hover:bg-accent/60 cursor-pointer transition-colors"
                >
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-tr from-sky-500 via-blue-600 to-cyan-600 flex items-center justify-center text-white text-xs font-bold shadow-xs shrink-0">
                    {user.fullName ? user.fullName.split(' ').slice(-1)[0][0] : <User className="h-3.5 w-3.5" />}
                  </div>
                  <div className="hidden md:block text-left">
                    <p className="text-xs font-bold text-foreground leading-tight truncate max-w-[120px]">
                      {user.fullName}
                    </p>
                    <p className="text-[10px] text-muted-foreground leading-none mt-0.5">
                      <span className={`font-semibold ${roleInfo.color}`}>{roleInfo.label}</span>
                      {' • '}
                      <span>{user.studentId || user.lecturerId || user.username}</span>
                    </p>
                  </div>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 ${
                      isProfileOpen ? 'rotate-180 text-foreground' : ''
                    }`}
                  />
                </button>

                {isProfileOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2.5 w-60 rounded-2xl border border-border/80 bg-popover/95 text-popover-foreground backdrop-blur-xl shadow-xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150"
                  >
                    {/* User summary header */}
                    <div className="px-3 py-2.5 border-b border-border/60 mb-1">
                      <p className="text-sm font-bold text-foreground truncate">{user.fullName}</p>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        <span className={`font-semibold ${roleInfo.color}`}>{roleInfo.label}</span>
                        {' • '}
                        <span>{user.studentId || user.lecturerId || user.username}</span>
                      </p>
                    </div>

                    {onNavigateProfile && (!user.role || user.role === 'SV') && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsProfileOpen(false)
                          onNavigateProfile()
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                          activeView === 'profile'
                            ? 'bg-primary/10 text-primary font-semibold'
                            : 'text-foreground hover:bg-accent'
                        }`}
                      >
                        <User className="h-4 w-4 text-primary shrink-0" />
                        <span>Hồ sơ & Cài đặt</span>
                      </button>
                    )}

                    {activeView !== 'portal' && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsProfileOpen(false)
                          onEnterPortal()
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-foreground hover:bg-accent transition-colors cursor-pointer"
                      >
                        <LayoutDashboard className="h-4 w-4 text-primary shrink-0" />
                        <span>Cổng Sinh Viên</span>
                      </button>
                    )}

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsProfileOpen(false)
                        onNavigateHome()
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-foreground hover:bg-accent transition-colors cursor-pointer"
                    >
                      <Globe className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
                      <span>Trang giới thiệu</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsProfileOpen(false)
                        setIsChangingPassword(true)
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-foreground hover:bg-accent transition-colors cursor-pointer"
                    >
                      <KeyRound className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
                      <span>Đổi mật khẩu</span>
                    </button>

                    <div className="my-1 border-t border-border/60" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-4 w-4 shrink-0" />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {activeView === 'login' ? (
                <Button
                  variant="outline"
                  onClick={onNavigateHome}
                  className="rounded-full border-border/80 hover:bg-accent font-semibold h-9 sm:h-10 px-4 text-xs sm:text-sm group cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <ArrowLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" />
                    <span>Trang Chủ</span>
                  </span>
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={onNavigateLogin}
                  className="rounded-full border-border/80 hover:bg-accent font-semibold h-9 sm:h-10 px-3.5 sm:px-4 text-xs sm:text-sm cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <LogIn className="h-4 w-4 text-primary" />
                    <span>Đăng Nhập</span>
                  </span>
                </Button>
              )}

              {activeView === 'landing' && (
                <Button
                  onClick={onEnterPortal}
                  className="rounded-full bg-gradient-to-r from-sky-600 via-blue-600 to-cyan-700 hover:from-sky-700 hover:to-blue-700 text-white font-semibold shadow-sm shadow-sky-500/20 px-4 sm:px-5 h-9 sm:h-10 text-xs sm:text-sm group transition-all duration-200 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <span>Cổng Sinh Viên</span>
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Responsive Nav Strip for smaller screens */}
      {activeView === 'landing' && (
        <nav className="md:hidden mx-auto max-w-7xl mt-2 rounded-full border border-border/70 bg-background/90 backdrop-blur-md px-3 py-1.5 flex items-center justify-between gap-2 overflow-x-auto shadow-xs">
          {LANDING_NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleLandingClick(item.id)}
              className={getMobileItemClass(activeSection === item.id)}
            >
              {renderStableLabel(item.label)}
            </button>
          ))}
        </nav>
      )}

      {(activeView === 'portal' || activeView === 'profile') && isAuthenticated && (
        <nav className="xl:hidden mx-auto max-w-7xl mt-2 rounded-full border border-border/70 bg-background/90 backdrop-blur-md px-3 py-1.5 flex items-center justify-between gap-2 overflow-x-auto shadow-xs">
          {portalItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={getMobileItemClass(isPortalItemActive(item.id))}
            >
              {renderStableLabel(item.label)}
              {item.inDevelopment && <span className="ml-1"><InDevelopmentBadge /></span>}
            </button>
          ))}
        </nav>
      )}

      {/* Header có backdrop-blur nên hộp thoại phải render ra ngoài */}
      {isChangingPassword &&
        createPortal(<ChangePasswordModal onClose={() => setIsChangingPassword(false)} />, document.body)}
    </header>
  )
}

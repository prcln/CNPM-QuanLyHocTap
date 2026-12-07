import React from 'react'
import { ArrowRight, Sun, Moon, LogIn } from 'lucide-react'
import { AccountMenu } from '@/components/layout/AccountMenu'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'

interface NavbarProps {
  onEnterPortal: () => void
  isDark: boolean
  toggleDarkMode: () => void
  activeView: 'landing' | 'portal' | 'login'
  onNavigateHome: () => void
  onNavigateLogin: () => void
}

const LANDING_LINKS = [
  { href: '#features', label: 'Tính năng' },
  { href: '#quyche', label: 'Quy chế tín chỉ' },
  { href: '#faq', label: 'Hỏi đáp' },
]

export const Navbar: React.FC<NavbarProps> = ({
  onEnterPortal,
  isDark,
  toggleDarkMode,
  activeView,
  onNavigateHome,
  onNavigateLogin,
}) => {
  const { isAuthenticated } = useAuth()

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/85 backdrop-blur-md transition-colors">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
        <button
          type="button"
          onClick={onNavigateHome}
          className="flex cursor-pointer items-center gap-3"
          aria-label="Về trang chủ"
        >
          <img src="/logo-icon.png" alt="" className="h-10 w-auto shrink-0 object-contain" />
          <span className="bg-gradient-to-r from-sky-600 to-cyan-600 bg-clip-text text-xl font-black tracking-tight text-transparent dark:from-sky-400 dark:to-cyan-300">
            CNPM • QLHT
          </span>
        </button>

        {activeView === 'landing' && (
          <nav className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
            {LANDING_LINKS.map((link) => (
              <a key={link.href} href={link.href} className="transition-colors hover:text-foreground">
                {link.label}
              </a>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleDarkMode}
            className="h-9 w-9 cursor-pointer rounded-full"
            aria-label="Đổi giao diện sáng/tối"
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </Button>

          {isAuthenticated ? (
            <AccountMenu
              showPortalLink={activeView !== 'portal'}
              onEnterPortal={onEnterPortal}
              onLoggedOut={onNavigateLogin}
            />
          ) : (
            activeView !== 'login' && (
              <Button variant="outline" onClick={onNavigateLogin} className="h-9 cursor-pointer rounded-full px-4">
                <LogIn className="h-4 w-4" />
                Đăng nhập
              </Button>
            )
          )}

          {activeView === 'landing' && (
            <Button
              onClick={onEnterPortal}
              className="hidden h-9 cursor-pointer rounded-full bg-gradient-to-r from-sky-600 to-cyan-700 px-4 font-semibold text-white hover:from-sky-700 hover:to-blue-700 sm:inline-flex"
            >
              Cổng Sinh Viên
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </header>
  )
}

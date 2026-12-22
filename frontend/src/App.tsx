import { useState, useEffect, useCallback } from 'react'
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { LandingPage } from '@/components/landing/LandingPage'
import { LoginPage } from '@/components/auth/LoginPage'
import RegisterPage from '@/pages/RegisterPage'
import type { PortalTab } from '@/components/portal/Sidebar'
import { OverviewDashboard } from '@/components/portal/OverviewDashboard'
import { CourseList } from '@/components/courses/CourseList'
import { AssignmentList } from '@/components/assignments/AssignmentList'
import { DocumentList } from '@/components/documents/DocumentList'
import { GradeTracker } from '@/components/grades/GradeTracker'
import { GradeSimulator } from '@/components/grades/GradeSimulator'
import { ScheduleView } from '@/components/schedule/ScheduleView'
import { ExtracurricularView } from '@/components/activities/ExtracurricularView'
import { AIChatbot } from '@/components/ai/AIChatbot'
import { ProfileSetting } from '@/components/profile/ProfileSetting'
import { AdminUsers } from '@/components/admin/AdminUsers'
import { useAuth } from '@/context/AuthContext'
import { useWebMcp } from '@/hooks/useWebMcp'
import { Button } from '@/components/ui/button'
import {
  ShieldAlert,
} from 'lucide-react'
import { parseRoute, syncUrl, type AppView } from '@/lib/router'

export type { AppView }

export default function App() {
  const { isAuthenticated, user } = useAuth()
  useWebMcp(user)
  const [view, setView] = useState<AppView>(() => parseRoute().view)
  const [activeTab, setActiveTab] = useState<PortalTab>(() => parseRoute().tab || 'overview')
  const [isDark, setIsDark] = useState(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark')
    }
    return false
  })

  const navigate = useCallback((nextView: AppView, nextTab?: PortalTab) => {
    setView(nextView)
    if (nextTab) {
      setActiveTab(nextTab)
    }
    syncUrl(nextView, nextTab || (nextView === 'portal' ? activeTab : undefined))
    window.scrollTo({ top: 0 })
  }, [activeTab])

  const handleSelectTab = (tab: PortalTab) => {
    setView('portal')
    setActiveTab(tab)
    syncUrl('portal', tab)
    window.scrollTo({ top: 0 })
  }

  // Listen for 401 Unauthorized events from apiClient to redirect to login
  useEffect(() => {
    const handleUnauthorized = () => {
      navigate('login')
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [navigate])

  // Keep route in sync with browser navigation (Back / Forward / Hashchange / Reload)
  useEffect(() => {
    const initial = parseRoute()
    syncUrl(initial.view, initial.view === 'portal' ? initial.tab || 'overview' : undefined, true)

    const handleLocationChange = () => {
      const next = parseRoute()
      setView(next.view)
      if (next.tab) {
        setActiveTab(next.tab)
      }
    }

    window.addEventListener('popstate', handleLocationChange)
    window.addEventListener('hashchange', handleLocationChange)
    return () => {
      window.removeEventListener('popstate', handleLocationChange)
      window.removeEventListener('hashchange', handleLocationChange)
    }
  }, [])

  const toggleDarkMode = () => {
    setIsDark((prev) => {
      const next = !prev
      if (next) {
        document.documentElement.classList.add('dark')
      } else {
        document.documentElement.classList.remove('dark')
      }
      return next
    })
  }

  const handleLoginSuccess = (targetTab: PortalTab = 'overview') => {
    navigate('portal', targetTab)
  }

  const handleEnterPortal = (targetTab?: PortalTab) => {
    const hasStoredUser = typeof window !== 'undefined' && !!localStorage.getItem('cnpm_current_user')
    if (!isAuthenticated && !hasStoredUser) {
      navigate('login')
      return
    }
    navigate('portal', targetTab || activeTab || 'overview')
  }

  const handleNavigateHome = () => {
    navigate('landing')
  }

  const handleNavigateSection = (sectionId: 'quyche' | 'faq') => {
    navigate('landing')
    setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' })
    }, 50)
  }

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors flex flex-col">
      {/* Universal Top Navbar */}
      <Navbar
        onEnterPortal={() => handleEnterPortal('overview')}
        onNavigateProfile={() => navigate('profile')}
        isDark={isDark}
        toggleDarkMode={toggleDarkMode}
        activeView={view === 'register' ? 'login' : view}
        onNavigateHome={handleNavigateHome}
        onNavigateLogin={() => navigate('login')}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
      />

      {/* View 1: Landing Page */}
      {view === 'landing' && (
        <>
          <main className="flex-1">
            <LandingPage
              onEnterPortal={handleEnterPortal}
              onNavigateLogin={() => navigate('login')}
            />
          </main>
          <Footer
            onSelectTab={(tab) => handleEnterPortal(tab)}
            onNavigateSection={handleNavigateSection}
          />
        </>
      )}

      {/* View 2: Login Page */}
      {view === 'login' && (
        <>
          <main className="flex-1">
            <LoginPage
              onSuccess={() => handleLoginSuccess('overview')}
              onBackToLanding={handleNavigateHome}
              onSwitchToRegister={() => navigate('register')}
            />
          </main>
          <Footer
            onSelectTab={(tab) => handleEnterPortal(tab)}
            onNavigateSection={handleNavigateSection}
          />
        </>
      )}

      {/* View 3: Register Page */}
      {view === 'register' && (
        <>
          <main className="flex-1">
            <RegisterPage
              onRegisterSuccess={() => handleLoginSuccess('overview')}
              onSwitchToLogin={() => navigate('login')}
            />
          </main>
          <Footer
            onSelectTab={(tab) => handleEnterPortal(tab)}
            onNavigateSection={handleNavigateSection}
          />
        </>
      )}

      {/* View 4a: Protected Portal / Profile Route Guard */}
      {(view === 'portal' || view === 'profile') && !isAuthenticated && (
        <>
          <main className="flex-1 flex items-center justify-center p-6 bg-background">
            <div className="max-w-md w-full text-center space-y-4 p-8 border border-border/80 rounded-2xl bg-card shadow-xl">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">Yêu Cầu Đăng Nhập</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Bạn cần đăng nhập để truy cập Cổng Học Tập và tra cứu thông tin học tập cá nhân theo quy định bảo mật hệ thống.
              </p>
              <div className="pt-2 flex flex-col gap-2.5">
                <Button
                  onClick={() => navigate('login')}
                  className="w-full bg-gradient-to-r from-sky-600 via-blue-600 to-cyan-700 hover:from-sky-700 hover:to-blue-700 text-white font-semibold cursor-pointer"
                >
                  Đăng Nhập Ngay
                </Button>
                <Button
                  variant="outline"
                  onClick={handleNavigateHome}
                  className="w-full cursor-pointer"
                >
                  Quay Lại Trang Chủ
                </Button>
              </div>
            </div>
          </main>
          <Footer
            onSelectTab={(tab) => handleEnterPortal(tab)}
            onNavigateSection={handleNavigateSection}
          />
        </>
      )}

      {/* View 4b: Authenticated Student Portal with Top Navbar */}
      {view === 'portal' && isAuthenticated && (
        <>
          <main className="flex-1 subtle-mesh px-4 sm:px-8 pt-4 sm:pt-5 pb-10">
            <div className="max-w-7xl mx-auto space-y-6">
              {/* Quản trị viên chỉ có màn hình quản trị người dùng (UC005) */}
              {user?.role === 'AD' && <AdminUsers />}
              {/* Dynamic Content Body based on tab */}
              {user?.role !== 'AD' && activeTab === 'overview' && (
                <OverviewDashboard onNavigateTab={handleSelectTab} />
              )}
              {user?.role !== 'AD' && activeTab === 'courses' && <CourseList onNavigateTab={handleSelectTab} />}
              {user?.role !== 'AD' && activeTab === 'assignments' && <AssignmentList />}
              {user?.role !== 'AD' && activeTab === 'documents' && <DocumentList />}
              {user?.role !== 'AD' && activeTab === 'grades' && (
                <GradeTracker onOpenSimulator={() => handleSelectTab('simulator')} />
              )}
              {user?.role !== 'AD' && activeTab === 'simulator' && (
                <GradeSimulator onSwitchToRealGrades={() => handleSelectTab('grades')} />
              )}
              {user?.role !== 'AD' && activeTab === 'schedule' && (
                <ScheduleView onNavigateActivities={() => handleSelectTab('activities')} />
              )}
              {user?.role !== 'AD' && activeTab === 'activities' && <ExtracurricularView />}
              {user?.role !== 'AD' && activeTab === 'ai' && <AIChatbot key={user?.username} />}
            </div>
          </main>

          <Footer
            onSelectTab={(tab) => handleEnterPortal(tab)}
            onNavigateSection={handleNavigateSection}
          />
        </>
      )}

      {/* View 5: Standalone Student Profile & Account Settings Page (/profile) */}
      {view === 'profile' && isAuthenticated && (
        <>
          <main className="flex-1 subtle-mesh px-4 sm:px-8 pt-4 sm:pt-5 pb-10">
            <div className="max-w-7xl mx-auto">
              <ProfileSetting
                onBackToPortal={() => navigate('portal', activeTab)}
                onNavigateTab={(tab) => navigate('portal', tab)}
              />
            </div>
          </main>

          <Footer
            onSelectTab={(tab) => handleEnterPortal(tab)}
            onNavigateSection={handleNavigateSection}
          />
        </>
      )}
    </div>
  )
}

import { useState } from 'react'
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { LandingPage } from '@/components/landing/LandingPage'
import type { PortalTab } from '@/components/portal/Sidebar'
import { OverviewDashboard } from '@/components/portal/OverviewDashboard'
import { CourseList } from '@/components/courses/CourseList'
import { AssignmentList } from '@/components/assignments/AssignmentList'
import { GradeTracker } from '@/components/grades/GradeTracker'
import { ScheduleView } from '@/components/schedule/ScheduleView'
import { ExtracurricularView } from '@/components/activities/ExtracurricularView'
import { MockApiControlBar } from '@/components/shared/MockApiControlBar'
import { BookOpen, CheckSquare, Award, Calendar, LayoutDashboard, Flame } from 'lucide-react'


export default function App() {
  const [view, setView] = useState<'landing' | 'portal'>('portal')
  const [activeTab, setActiveTab] = useState<PortalTab>('overview')
  const [isDark, setIsDark] = useState(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark')
    }
    return false
  })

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

  const handleEnterPortal = (targetTab?: PortalTab) => {
    setView('portal')
    if (targetTab) {
      setActiveTab(targetTab)
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleNavigateHome = () => {
    setView('landing')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleNavigateSection = (sectionId: 'quyche' | 'faq') => {
    setView('landing')
    setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' })
    }, 50)
  }

  const tabLabels: Record<PortalTab, { title: string; subtitle: string; icon: React.ComponentType<{ className?: string }> }> = {
    overview: {
      title: 'Bảng Điều Khiển Tổng Quan',
      subtitle: 'Xem nhanh tiến độ học tập, lịch học trong ngày và deadline cần nộp gấp',
      icon: LayoutDashboard,
    },
    courses: {
      title: 'Học Phần & Lớp Học',
      subtitle: 'Danh sách các môn học đăng ký trong học kỳ, số tín chỉ và giảng viên phụ trách',
      icon: BookOpen,
    },
    assignments: {
      title: 'Bài Tập & Deadline',
      subtitle: 'Theo dõi hạn nộp bài tập, phân cấp mức độ ưu tiên và đếm ngược thời gian thực',
      icon: CheckSquare,
    },
    grades: {
      title: 'Bảng Điểm & GPA Học Kỳ',
      subtitle: 'Tính điểm trung bình học phần, quy đổi sang thang điểm 4 và xếp loại học lực chuẩn tín chỉ',
      icon: Award,
    },
    schedule: {
      title: 'Thời Khóa Biểu Tuần',
      subtitle: 'Lưới hiển thị lịch học theo ngày và ca học trong tuần chuẩn QLĐT Bách Khoa HUST',
      icon: Calendar,
    },
    activities: {
      title: 'Hoạt Động Ngoại Khóa & Săn ĐRL',
      subtitle: 'Theo dõi sự kiện Đoàn - Hội, đăng ký tham gia và săn Điểm Rèn Luyện (ĐRL) chuẩn CTSV',
      icon: Flame,
    },
  }

  const currentTabMeta = tabLabels[activeTab]
  const TabIcon = currentTabMeta.icon

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors flex flex-col">
      {/* Universal Top Navbar */}
      <Navbar
        onEnterPortal={() => handleEnterPortal('overview')}
        isDark={isDark}
        toggleDarkMode={toggleDarkMode}
        activeView={view}
        onNavigateHome={handleNavigateHome}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
      />

      {/* View 1: Landing Page */}
      {view === 'landing' ? (
        <>
          <main className="flex-1">
            <LandingPage onEnterPortal={handleEnterPortal} />
          </main>
          <Footer
            onSelectTab={(tab) => handleEnterPortal(tab)}
            onNavigateSection={handleNavigateSection}
          />
        </>
      ) : (
        /* View 2: Student Portal with Top Navbar */
        <>
          <main className="flex-1 subtle-mesh px-4 sm:px-8 pt-4 sm:pt-5 pb-10">
            <div className="max-w-7xl mx-auto space-y-6">
              {/* Data Source & Latency Control Bar */}
              <MockApiControlBar />

              {/* Sub-header for active portal tab */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border/60">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                      <TabIcon className="h-5 w-5" />
                    </div>
                    <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
                      {currentTabMeta.title}
                    </h1>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {currentTabMeta.subtitle}
                  </p>
                </div>
              </div>

              {/* Dynamic Content Body based on tab */}
              {activeTab === 'overview' && (
                <OverviewDashboard onNavigateTab={setActiveTab} />
              )}
              {activeTab === 'courses' && <CourseList />}
              {activeTab === 'assignments' && <AssignmentList />}
              {activeTab === 'grades' && <GradeTracker />}
              {activeTab === 'schedule' && (
                <ScheduleView onNavigateActivities={() => setActiveTab('activities')} />
              )}
              {activeTab === 'activities' && <ExtracurricularView />}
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


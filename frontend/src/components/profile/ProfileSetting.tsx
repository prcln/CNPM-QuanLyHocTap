import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import {
  ArrowLeft,
  Award,
  BookOpen,
  Building2,
  Cake,
  CheckCircle2,
  Globe2,
  GraduationCap,
  IdCard,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  TrendingUp,
  UserCheck,
} from 'lucide-react'
import { authApi } from '@/api/authApi'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ErrorState, LoadingState, useToast } from '@/components/shared'
import { useProfile, useUpdateProfile } from '@/hooks/useProfile'
import { useReminderSettings, useUpdateReminderSettings } from '@/hooks/useNotifications'
import { calculateAge, formatBirthDateVi } from '@/lib/profile.utils'
import { getAcademicStanding } from '@/lib/score.utils'
import { DEFAULT_TIMEZONE, SUPPORTED_TIMEZONES } from '@/lib/deadline.utils'
import type { StudentProfile } from '@/types/student'
import type { PortalTab } from '@/components/portal/Sidebar'

export interface ProfileSettingProps {
  onBackToPortal?: () => void
  onNavigateTab?: (tab: PortalTab) => void
}

const STATUS_OPTIONS = ['Đang học', 'Học', 'Bảo lưu', 'Trao đổi', 'Đã tốt nghiệp']
const GENDER_OPTIONS = ['Nam', 'Nữ', 'Khác']

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'SV'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function ProfileSetting({ onBackToPortal, onNavigateTab }: ProfileSettingProps) {
  const { data: profile, isLoading, isFetching, error, refetch } = useProfile()

  if (isLoading) {
    return <LoadingState count={4} message="Đang tải hồ sơ sinh viên và chỉ số học tập..." />
  }

  if (error || !profile) {
    return (
      <ErrorState
        title="Không thể tải hồ sơ cá nhân"
        message={error?.message || 'Không lấy được thông tin tài khoản sinh viên từ máy chủ.'}
        onRetry={() => refetch()}
        isRetrying={isFetching}
      />
    )
  }

  const age = calculateAge(profile.ngaySinh)
  const standing =
    profile.standing != null
      ? getAcademicStanding(profile.cpa)
      : { text: 'Chưa xếp loại', color: 'text-muted-foreground' }

  // Guardrail 6: dùng key theo dữ liệu đã lưu để form tự đồng bộ mà không gọi setState trong useEffect
  const formResetKey = [
    profile.masv,
    profile.hoten,
    profile.ngaySinh ?? '',
    profile.gioiTinh,
    profile.email,
    profile.khoa ?? '',
    profile.lop,
    profile.chuongTrinh,
    profile.truong,
    profile.trangThai,
  ].join('|')

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            {onBackToPortal && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onBackToPortal}
                className="h-8 px-2.5 gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Cổng học tập</span>
              </Button>
            )}
            <Badge variant="outline" className="font-mono text-[11px]">
              /profile
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Hồ Sơ Sinh Viên & Cài Đặt Tài Khoản
          </h1>
          <p className="text-sm text-muted-foreground">
            Quản lý thông tin định danh học tập, theo dõi CPA tích lũy và thiết lập bảo mật tài khoản
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onNavigateTab && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onNavigateTab('grades')}
              className="gap-1.5 cursor-pointer"
            >
              <Award className="h-4 w-4 text-primary" />
              <span>Xem Bảng Điểm & GPA</span>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin text-primary' : ''}`} />
            <span>Làm mới</span>
          </Button>
        </div>
      </div>

      {/* Hero Student Identity Banner */}
      <section className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-sky-600/10 via-card to-cyan-500/5 p-6 shadow-xs">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="h-20 w-20 rounded-2xl bg-gradient-to-tr from-sky-600 via-blue-600 to-cyan-600 text-white flex items-center justify-center text-2xl font-black shadow-lg shadow-sky-600/25 shrink-0">
              {getInitials(profile.hoten)}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-extrabold text-foreground">{profile.hoten}</h2>
                <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  {profile.trangThai || 'Đang học'}
                </Badge>
                {profile.khoa && (
                  <Badge variant="secondary" className="font-mono font-bold">
                    Khóa K{profile.khoa}
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-foreground">
                  <IdCard className="h-3.5 w-3.5 text-primary" />
                  MSSV: {profile.masv}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Cake className="h-3.5 w-3.5 text-primary" />
                  {age !== null
                    ? `${age} tuổi (${formatBirthDateVi(profile.ngaySinh)})`
                    : 'Chưa cập nhật ngày sinh'}
                </span>
                {profile.gioiTinh && (
                  <span className="inline-flex items-center gap-1.5">
                    <UserCheck className="h-3.5 w-3.5 text-primary" />
                    Giới tính: {profile.gioiTinh}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-primary" />
                  {profile.email || 'Chưa cập nhật email'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                  {profile.truong || 'Chưa cập nhật trường/viện'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                  {profile.chuongTrinh || 'Chương trình chuẩn'}
                  {profile.lop ? ` • Lớp ${profile.lop}` : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Compact Account Tag */}
          <div className="rounded-xl border bg-background/80 backdrop-blur-xs px-4 py-3 text-xs space-y-1 self-start lg:self-center shrink-0">
            <div className="text-muted-foreground font-medium">Tài khoản đăng nhập</div>
            <div className="font-mono text-sm font-bold text-foreground">@{profile.username}</div>
            <div className="text-[11px] text-muted-foreground flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>Sinh viên chính quy</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Academic Metric Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border bg-gradient-to-br from-primary/10 via-card to-card p-5 space-y-1 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">CPA Tích Lũy (Hệ 4)</span>
            <Award className="h-4 w-4 text-primary" />
          </div>
          <div className="text-3xl font-extrabold text-foreground tabular-nums">
            {profile.cpa.toFixed(2)}{' '}
            <span className="text-sm font-normal text-muted-foreground">/ 4.0</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Xếp loại: <span className={`font-semibold ${standing.color}`}>{standing.text}</span>
          </p>
        </div>

        <div className="rounded-2xl border bg-gradient-to-br from-blue-500/10 via-card to-card p-5 space-y-1 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Điểm TB Hệ 10</span>
            <TrendingUp className="h-4 w-4 text-blue-500" />
          </div>
          <div className="text-3xl font-extrabold text-foreground tabular-nums">
            {profile.gpa10.toFixed(2)}{' '}
            <span className="text-sm font-normal text-muted-foreground">/ 10</span>
          </div>
          <p className="text-xs text-muted-foreground">Tính tự động từ bảng điểm học phần</p>
        </div>

        <div className="rounded-2xl border bg-gradient-to-br from-sky-500/10 via-card to-card p-5 space-y-1 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Tín Chỉ Tích Lũy</span>
            <GraduationCap className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="text-3xl font-extrabold text-foreground tabular-nums">
            {profile.totalAccumulatedCredits}{' '}
            <span className="text-sm font-normal text-muted-foreground">
              / {profile.totalCredits} TC
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {profile.failedCredits > 0
              ? `${profile.failedCredits} tín chỉ chưa đạt (F)`
              : 'Không có tín chỉ nợ'}
          </p>
        </div>

        <div className="rounded-2xl border bg-card p-5 space-y-1 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider">Khóa & Lớp Quản Lý</span>
            <IdCard className="h-4 w-4 text-primary" />
          </div>
          <div className="text-2xl font-extrabold text-foreground truncate">
            {profile.khoa ? `Khóa K${profile.khoa}` : 'Chưa đặt khóa'}
          </div>
          <p className="text-xs text-muted-foreground truncate">
            {profile.lop ? `Lớp: ${profile.lop}` : 'Chưa cập nhật lớp sinh viên'}
          </p>
        </div>
      </section>

      {/* Main Two-Column Settings Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ProfileEditForm key={formResetKey} profile={profile} />
        </div>

        <div className="space-y-6">
          <PasswordChangeCard />
          <PreferenceQuickCard />
        </div>
      </div>
    </div>
  )
}

function ProfileEditForm({ profile }: { profile: StudentProfile }) {
  const { toast } = useToast()
  const updateProfileMutation = useUpdateProfile()

  const [hoten, setHoten] = useState(profile.hoten)
  const [ngaySinh, setNgaySinh] = useState(profile.ngaySinh ?? '')
  const [gioiTinh, setGioiTinh] = useState(profile.gioiTinh || 'Nam')
  const [email, setEmail] = useState(profile.email)
  const [khoaText, setKhoaText] = useState(profile.khoa !== null ? String(profile.khoa) : '')
  const [lop, setLop] = useState(profile.lop)
  const [chuongTrinh, setChuongTrinh] = useState(profile.chuongTrinh)
  const [truong, setTruong] = useState(profile.truong)
  const [trangThai, setTrangThai] = useState(profile.trangThai || 'Đang học')

  const previewAge = calculateAge(ngaySinh || null)

  const isDirty =
    hoten !== profile.hoten ||
    (ngaySinh || null) !== (profile.ngaySinh || null) ||
    gioiTinh !== (profile.gioiTinh || 'Nam') ||
    email !== profile.email ||
    khoaText !== (profile.khoa !== null ? String(profile.khoa) : '') ||
    lop !== profile.lop ||
    chuongTrinh !== profile.chuongTrinh ||
    truong !== profile.truong ||
    trangThai !== (profile.trangThai || 'Đang học')

  const handleReset = () => {
    setHoten(profile.hoten)
    setNgaySinh(profile.ngaySinh ?? '')
    setGioiTinh(profile.gioiTinh || 'Nam')
    setEmail(profile.email)
    setKhoaText(profile.khoa !== null ? String(profile.khoa) : '')
    setLop(profile.lop)
    setChuongTrinh(profile.chuongTrinh)
    setTruong(profile.truong)
    setTrangThai(profile.trangThai || 'Đang học')
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!hoten.trim()) {
      toast.warning('Họ và tên không được để trống.')
      return
    }
    const parsedKhoa = khoaText.trim() === '' ? null : Number(khoaText)
    if (parsedKhoa !== null && (!Number.isInteger(parsedKhoa) || parsedKhoa < 1 || parsedKhoa > 150)) {
      toast.warning('Khóa đào tạo phải là số nguyên từ 1 đến 150 (ví dụ: 66).')
      return
    }

    updateProfileMutation.mutate(
      {
        hoten: hoten.trim(),
        ngaySinh: ngaySinh.trim() || null,
        gioiTinh: gioiTinh.trim() || null,
        email: email.trim() || null,
        khoa: parsedKhoa,
        lop: lop.trim() || null,
        chuongTrinh: chuongTrinh.trim() || null,
        truong: truong.trim() || null,
        trangThai: trangThai.trim() || 'Đang học',
      },
      {
        onSuccess: () => {
          toast.success('Đã cập nhật thông tin hồ sơ sinh viên thành công!')
        },
        onError: (err) => {
          toast.error(err.message || 'Cập nhật hồ sơ thất bại. Vui lòng kiểm tra lại dữ liệu.')
        },
      },
    )
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border bg-card p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-4">
        <div>
          <h3 className="text-base font-bold text-foreground">Thông Tin Cá Nhân & Học Vụ</h3>
          <p className="text-xs text-muted-foreground">
            Cập nhật họ tên, ngày sinh (tuổi), khóa, lớp và chương trình đào tạo của bạn
          </p>
        </div>
        <Badge variant="outline" className="w-fit text-[11px] gap-1">
          <Lock className="h-3 w-3 text-muted-foreground" />
          <span>MSSV & CPA cố định theo hệ thống</span>
        </Badge>
      </div>

      {/* Read-only System Identifiers */}
      <div className="grid gap-4 sm:grid-cols-3 rounded-xl border bg-muted/30 p-3.5">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Mã số sinh viên (MSSV)</Label>
          <Input value={String(profile.masv)} disabled className="font-mono font-bold bg-muted/50 h-9" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Tên tài khoản</Label>
          <Input value={profile.username} disabled className="font-mono bg-muted/50 h-9" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">CPA tích lũy hiện tại</Label>
          <Input
            value={`${profile.cpa.toFixed(2)} / 4.00`}
            disabled
            className="font-mono font-bold bg-muted/50 h-9"
          />
        </div>
      </div>

      {/* Editable Personal Information */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="profile-hoten">Họ và tên sinh viên *</Label>
          <Input
            id="profile-hoten"
            required
            maxLength={255}
            placeholder="VD: Nguyễn Văn An"
            value={hoten}
            onChange={(e) => setHoten(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="profile-dob">
            Ngày sinh {previewAge !== null ? `(${previewAge} tuổi)` : ''}
          </Label>
          <Input
            id="profile-dob"
            type="date"
            max={new Date().toISOString().slice(0, 10)}
            value={ngaySinh}
            onChange={(e) => setNgaySinh(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="profile-gender">Giới tính</Label>
          <select
            id="profile-gender"
            value={gioiTinh}
            onChange={(e) => setGioiTinh(e.target.value)}
            className="w-full h-9 rounded-md border bg-background px-3 text-sm shadow-xs focus:ring-1 focus:ring-ring"
          >
            {GENDER_OPTIONS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="profile-email">Email liên hệ / Email SIS</Label>
          <Input
            id="profile-email"
            type="email"
            maxLength={255}
            placeholder="VD: an.nv210001@sis.hust.edu.vn"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </div>

      {/* Editable Academic Information */}
      <div className="grid gap-4 sm:grid-cols-3 pt-2 border-t">
        <div className="space-y-1.5">
          <Label htmlFor="profile-khoa">Khóa (số khóa K...)</Label>
          <Input
            id="profile-khoa"
            type="number"
            min={1}
            max={150}
            placeholder="VD: 66"
            value={khoaText}
            onChange={(e) => setKhoaText(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="profile-lop">Lớp sinh viên</Label>
          <Input
            id="profile-lop"
            maxLength={255}
            placeholder="VD: K66 - CNPM 01"
            value={lop}
            onChange={(e) => setLop(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="profile-status">Trạng thái học tập</Label>
          <select
            id="profile-status"
            value={trangThai}
            onChange={(e) => setTrangThai(e.target.value)}
            className="w-full h-9 rounded-md border bg-background px-3 text-sm shadow-xs focus:ring-1 focus:ring-ring"
          >
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5 sm:col-span-1">
          <Label htmlFor="profile-program">Chương trình đào tạo</Label>
          <Input
            id="profile-program"
            maxLength={255}
            placeholder="VD: CNPM / Kỹ sư chất lượng cao"
            value={chuongTrinh}
            onChange={(e) => setChuongTrinh(e.target.value)}
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="profile-school">Trường / Khoa / Viện quản lý</Label>
          <Input
            id="profile-school"
            maxLength={255}
            placeholder="VD: Trường Công nghệ Thông tin & Truyền thông"
            value={truong}
            onChange={(e) => setTruong(e.target.value)}
          />
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex items-center justify-end gap-2.5 pt-3 border-t">
        <Button
          type="button"
          variant="outline"
          onClick={handleReset}
          disabled={!isDirty || updateProfileMutation.isPending}
          className="gap-1.5 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Khôi phục</span>
        </Button>
        <Button
          type="submit"
          disabled={!isDirty || updateProfileMutation.isPending}
          className="gap-1.5 bg-gradient-to-r from-sky-600 via-blue-600 to-cyan-700 hover:from-sky-700 hover:to-blue-700 text-white cursor-pointer"
        >
          <Save className="h-4 w-4" />
          <span>{updateProfileMutation.isPending ? 'Đang lưu...' : 'Lưu thay đổi hồ sơ'}</span>
        </Button>
      </div>
    </form>
  )
}

function PasswordChangeCard() {
  const { toast } = useToast()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const changePasswordMutation = useMutation({
    mutationFn: () => authApi.changePassword(currentPassword, newPassword),
    onSuccess: () => {
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      toast.success('Đã đổi mật khẩu tài khoản thành công!')
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Đổi mật khẩu thất bại.')
    },
  })

  const handlePasswordSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (newPassword.length < 6) {
      toast.warning('Mật khẩu mới cần ít nhất 6 ký tự.')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.warning('Mật khẩu xác nhận không khớp.')
      return
    }
    changePasswordMutation.mutate()
  }

  return (
    <form onSubmit={handlePasswordSubmit} className="rounded-2xl border bg-card p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <KeyRound className="h-4 w-4 text-primary" />
        <div>
          <h3 className="text-sm font-bold text-foreground">Đổi Mật Khẩu Tài Khoản</h3>
          <p className="text-[11px] text-muted-foreground">Thu hồi các phiên cũ sau khi đổi</p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="space-y-1">
          <Label htmlFor="acc-pw-current" className="text-xs">
            Mật khẩu hiện tại *
          </Label>
          <Input
            id="acc-pw-current"
            type="password"
            required
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="acc-pw-new" className="text-xs">
            Mật khẩu mới (tối thiểu 6 ký tự) *
          </Label>
          <Input
            id="acc-pw-new"
            type="password"
            required
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="acc-pw-confirm" className="text-xs">
            Nhập lại mật khẩu mới *
          </Label>
          <Input
            id="acc-pw-confirm"
            type="password"
            required
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>
      </div>

      <Button
        type="submit"
        variant="default"
        size="sm"
        disabled={changePasswordMutation.isPending}
        className="w-full cursor-pointer"
      >
        {changePasswordMutation.isPending ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
      </Button>
    </form>
  )
}

function PreferenceQuickCard() {
  const { toast } = useToast()
  const { data: settings } = useReminderSettings()
  const updateSettingsMutation = useUpdateReminderSettings()
  const activeTimezone = settings?.timezone ?? DEFAULT_TIMEZONE

  return (
    <div className="rounded-2xl border bg-card p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <Globe2 className="h-4 w-4 text-primary" />
        <div>
          <h3 className="text-sm font-bold text-foreground">Múi Giờ & Nhắc Hạn</h3>
          <p className="text-[11px] text-muted-foreground">Đồng bộ với lịch bài tập và thông báo</p>
        </div>
      </div>

      <div className="space-y-3 text-xs">
        <div className="space-y-1.5">
          <Label htmlFor="profile-timezone" className="text-xs">
            Múi giờ cá nhân (IANA)
          </Label>
          <select
            id="profile-timezone"
            value={activeTimezone}
            onChange={(e) =>
              updateSettingsMutation.mutate(
                { timezone: e.target.value },
                {
                  onSuccess: (saved) => toast.success(`Đã lưu múi giờ ${saved.timezone}.`),
                  onError: (err) => toast.error(err.message || 'Không thể lưu múi giờ.'),
                },
              )
            }
            className="w-full h-9 rounded-md border bg-background px-2.5 text-xs shadow-xs"
          >
            {SUPPORTED_TIMEZONES.map((tz) => (
              <option key={tz.value} value={tz.value}>
                {tz.label}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center justify-between gap-2 rounded-xl border p-3 bg-muted/20 cursor-pointer">
          <span className="font-medium text-foreground">Nhận thông báo nhắc deadline</span>
          <input
            type="checkbox"
            checked={settings?.remindersEnabled ?? true}
            onChange={(e) =>
              updateSettingsMutation.mutate({ remindersEnabled: e.target.checked })
            }
            className="h-4 w-4 accent-primary cursor-pointer"
          />
        </label>
      </div>
    </div>
  )
}

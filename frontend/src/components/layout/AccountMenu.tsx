import { useState } from 'react'
import { createPortal } from 'react-dom'
import { DropdownMenu } from 'radix-ui'
import { ChevronDown, KeyRound, LayoutDashboard, LogOut } from 'lucide-react'
import { ChangePasswordModal } from '@/components/auth/ChangePasswordModal'
import { useAuth } from '@/context/AuthContext'

const ROLE_LABELS: Record<string, string> = {
  AD: 'Quản trị viên',
  GV: 'Giảng viên',
  SV: 'Sinh viên',
}

const ITEM_CLASS =
  'flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none transition-colors data-[highlighted]:bg-accent'

interface AccountMenuProps {
  showPortalLink: boolean
  onEnterPortal: () => void
  onLoggedOut: () => void
}

export function AccountMenu({ showPortalLink, onEnterPortal, onLoggedOut }: AccountMenuProps) {
  const { user, logout } = useAuth()
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  if (!user) return null

  const displayName = user.fullName || user.username
  const identifier = user.studentId || user.lecturerId || user.username

  const handleLogout = async () => {
    await logout()
    onLoggedOut()
  }

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-border/70 bg-card/60 py-1 pr-2.5 pl-1 transition-colors hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
            aria-label="Menu tài khoản"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr from-sky-500 to-cyan-600 text-xs font-bold text-white">
              {displayName.trim().split(' ').slice(-1)[0]?.[0]?.toUpperCase() || '?'}
            </span>
            <span className="hidden max-w-[130px] truncate text-sm font-semibold sm:block">{displayName}</span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
        </DropdownMenu.Trigger>

        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={8}
            className="z-50 w-60 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
          >
            <div className="px-2.5 py-2">
              <p className="truncate text-sm font-bold">{displayName}</p>
              <p className="truncate text-xs text-muted-foreground">
                {ROLE_LABELS[user.role ?? 'SV']} · {identifier}
              </p>
            </div>
            <DropdownMenu.Separator className="my-1 h-px bg-border" />

            {showPortalLink && (
              <DropdownMenu.Item className={ITEM_CLASS} onSelect={onEnterPortal}>
                <LayoutDashboard className="h-4 w-4 text-muted-foreground" />
                Vào Cổng Học Tập
              </DropdownMenu.Item>
            )}
            <DropdownMenu.Item className={ITEM_CLASS} onSelect={() => setIsChangingPassword(true)}>
              <KeyRound className="h-4 w-4 text-muted-foreground" />
              Đổi mật khẩu
            </DropdownMenu.Item>

            <DropdownMenu.Separator className="my-1 h-px bg-border" />
            <DropdownMenu.Item
              className={`${ITEM_CLASS} text-destructive data-[highlighted]:bg-destructive/10`}
              onSelect={handleLogout}
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      {/* Header có backdrop-blur nên hộp thoại phải render ra ngoài */}
      {isChangingPassword &&
        createPortal(<ChangePasswordModal onClose={() => setIsChangingPassword(false)} />, document.body)}
    </>
  )
}

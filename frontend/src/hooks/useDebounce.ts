import { useEffect, useState } from 'react'

/**
 * Debounce giá trị tìm kiếm (tối thiểu 300ms theo Guardrail 6) trước khi truyền vào Query Key.
 */
export function useDebounce<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState<T>(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}

import { supabase } from './supabase'

export const MAX_ERRORS_PER_SESSION = 20

export function installErrorLogging(): () => void {
  let count = 0
  const log = (message: string, stack?: string) => {
    if (count >= MAX_ERRORS_PER_SESSION) return
    count++
    void Promise.resolve(
      supabase.from('error_log').insert({
        message: message.slice(0, 1000),
        stack: stack?.slice(0, 4000) ?? null,
        user_agent: navigator.userAgent,
        url: location.href,
      }),
    ).catch(() => {})
  }
  const onError = (e: ErrorEvent) => log(e.message, (e.error as Error | undefined)?.stack)
  const onRejection = (e: PromiseRejectionEvent) => {
    const r = e.reason as Error | undefined
    log(r?.message ?? String(e.reason), r?.stack)
  }
  window.addEventListener('error', onError)
  window.addEventListener('unhandledrejection', onRejection)
  return () => {
    window.removeEventListener('error', onError)
    window.removeEventListener('unhandledrejection', onRejection)
  }
}

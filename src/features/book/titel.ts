import type { Post } from '../../../shared/domain/types.ts'
import { de } from '../../i18n/de'

export function postTitle(p: Post, plans: { id: string; name: string }[]): string {
  return plans.find((s) => s.id === p.planSessionId)?.name ?? de.book.extra
}

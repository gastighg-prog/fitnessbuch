import type { Post } from '../../../shared/domain/types.ts'
import { de } from '../../i18n/de'
import { wort } from '../../i18n/sprache'

export function postTitle(p: Post, plans: { id: string; name: string }[]): string {
  const name = plans.find((s) => s.id === p.planSessionId)?.name
  return name ? wort(name) : de.book.extra
}

import { toLocalDate } from '../../shared/domain/week.ts'
export const today = () => toLocalDate(new Date())

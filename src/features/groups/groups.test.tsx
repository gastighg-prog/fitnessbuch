import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { de } from '../../i18n/de'

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }))
vi.mock('../../lib/supabase', () => ({ supabase: { rpc } }))

import { inviteUrl, shareLink } from '../../lib/queries/groups'
import { InvitePage } from './InvitePage'

test('invite url format', () => {
  expect(inviteUrl('https://fit.example', 'abc123')).toBe('https://fit.example/einladung/abc123')
})

test('shareLink uses navigator.share when available', async () => {
  const share = vi.fn().mockResolvedValue(undefined)
  const res = await shareLink('https://x/einladung/t', { share } as unknown as Navigator)
  expect(share).toHaveBeenCalledWith({ title: de.appName, text: de.invite.shareText, url: 'https://x/einladung/t' })
  expect(res).toBe('shared')
})

test('shareLink falls back to clipboard', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  const res = await shareLink('https://x/einladung/t', { clipboard: { writeText } } as unknown as Navigator)
  expect(writeText).toHaveBeenCalledWith('https://x/einladung/t')
  expect(res).toBe('copied')
})

test('expired invite shows message', async () => {
  rpc.mockResolvedValue({ data: null, error: { message: 'Einladung ungültig oder abgelaufen' } })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/einladung/old']}>
        <Routes><Route path="/einladung/:token" element={<InvitePage />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  expect(await screen.findByText(de.invite.expired)).toBeInTheDocument()
  expect(rpc).toHaveBeenCalledWith('join_group', { token: 'old' })
})

test('full group shows message', async () => {
  rpc.mockResolvedValue({ data: null, error: { message: 'Gruppe ist voll (max. 10)' } })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/einladung/x']}>
        <Routes><Route path="/einladung/:token" element={<InvitePage />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  expect(await screen.findByText(de.invite.full)).toBeInTheDocument()
})

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { de } from '../../i18n/de'

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }))
vi.mock('../../lib/supabase', () => ({ supabase: { rpc } }))

import { inviteUrl, shareLink } from '../../lib/queries/groups'
import { EinladungEinfuegen, einladungAus } from './EinladungEinfuegen'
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
  rpc.mockResolvedValue({ data: null, error: { code: 'P0001', message: 'Einladung ungültig oder abgelaufen' } })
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
  rpc.mockResolvedValue({ data: null, error: { code: 'P0001', message: 'Gruppe ist voll (max. 10)' } })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/einladung/x']}>
        <Routes><Route path="/einladung/:token" element={<InvitePage />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  expect(await screen.findByText(de.invite.full)).toBeInTheDocument()
})

test('finds the key in a pasted invite', () => {
  expect(einladungAus('Trainier mit mir auf Proof! https://x.app/einladung/ab12')).toBe('ab12')
  expect(einladungAus('https://x.app/')).toBeNull()
})

test('invite is taken from the clipboard, otherwise typed in', async () => {
  const user = userEvent.setup()
  const zeig = () => render(<MemoryRouter><Routes><Route path="/" element={<EinladungEinfuegen />} /><Route path="/einladung/:token" element={<p>beitreten</p>} /></Routes></MemoryRouter>)
  await navigator.clipboard.writeText('https://x.app/einladung/ab12')
  const erste = zeig()
  await user.click(screen.getByRole('button', { name: de.invite.habe }))
  expect(await screen.findByText('beitreten')).toBeInTheDocument()
  erste.unmount()
  await navigator.clipboard.writeText('etwas anderes')
  zeig()
  await user.click(screen.getByRole('button', { name: de.invite.habe }))
  await user.type(await screen.findByLabelText(de.invite.link), 'quatsch')
  await user.click(screen.getByRole('button', { name: de.invite.beitreten }))
  expect(await screen.findByRole('alert')).toHaveTextContent(de.invite.keinLink)
  await user.clear(screen.getByLabelText(de.invite.link))
  await user.type(screen.getByLabelText(de.invite.link), 'https://x.app/einladung/cd34')
  await user.click(screen.getByRole('button', { name: de.invite.beitreten }))
  expect(await screen.findByText('beitreten')).toBeInTheDocument()
})

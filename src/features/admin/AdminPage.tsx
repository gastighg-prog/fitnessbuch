import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { useSettings } from '../../lib/queries/settings'
import { SettingsPanel } from './SettingsPanel'
import { de } from '../../i18n/de'

function useAdminQuery<T>(key: string, fn: () => PromiseLike<{ data: T | null; error: unknown }>) {
  return useQuery({ queryKey: ['admin', key], queryFn: async () => { const r = await fn(); if (r.error) throw r.error; return r.data as T } })
}

function PeoplePanel() {
  const qc = useQueryClient()
  const groups = useAdminQuery('groups', () =>
    supabase.from('groups').select('id, name, group_members(user_id, joined_on, profiles(display_name))').order('created_at'))
  async function remove(groupId: string, userId: string) {
    if (!window.confirm(de.admin.confirmDelete)) return
    await supabase.from('group_members').delete().eq('group_id', groupId).eq('user_id', userId)
    await qc.invalidateQueries({ queryKey: ['admin'] })
  }
  return (
    <section className="card">
      <h2>{de.admin.people}</h2>
      {groups.data?.map((g) => (
        <div key={g.id}>
          <h3>{g.name}</h3>
          <table style={{ width: '100%' }}><tbody>
            {g.group_members.map((m) => (
              <tr key={m.user_id}>
                <td>{m.profiles?.display_name ?? m.user_id}</td>
                <td className="muted">seit {m.joined_on}</td>
                <td><button className="secondary" onClick={() => remove(g.id, m.user_id)}>{de.admin.removeMember}</button></td>
              </tr>
            ))}
          </tbody></table>
        </div>
      ))}
    </section>
  )
}

function PostsPanel() {
  const qc = useQueryClient()
  const posts = useAdminQuery('posts', () =>
    supabase.from('posts').select('id, taken_on, caption, back_path, front_path, created_at, profiles(display_name)').order('created_at', { ascending: false }).limit(50))
  async function del(p: { id: string; back_path: string; front_path: string | null }) {
    if (!window.confirm(de.admin.confirmDelete)) return
    await supabase.storage.from('photos').remove([p.back_path, ...(p.front_path ? [p.front_path] : [])])
    await supabase.from('posts').delete().eq('id', p.id)
    await qc.invalidateQueries()
  }
  return (
    <section className="card">
      <h2>{de.admin.posts}</h2>
      <table style={{ width: '100%' }}><tbody>
        {posts.data?.map((p) => (
          <tr key={p.id}>
            <td>{p.taken_on}</td><td>{p.profiles?.display_name}</td><td className="muted">{p.caption}</td>
            <td><button className="secondary" onClick={() => del(p)}>{de.admin.deletePost}</button></td>
          </tr>
        ))}
      </tbody></table>
    </section>
  )
}

function TemplatesPanel() {
  const qc = useQueryClient()
  const templates = useAdminQuery('templates', () => supabase.from('plan_templates').select('*').order('name'))
  const [name, setName] = useState('')
  const [json, setJson] = useState('')
  const [err, setErr] = useState(false)
  async function add() {
    try {
      const sessions = JSON.parse(json)
      if (!Array.isArray(sessions)) throw new Error()
      const { error } = await supabase.from('plan_templates').insert({ name, sessions })
      if (error) throw error
      setName(''); setJson(''); setErr(false)
      await qc.invalidateQueries()
    } catch { setErr(true) }
  }
  async function del(id: string) {
    if (!window.confirm(de.admin.confirmDelete)) return
    await supabase.from('plan_templates').delete().eq('id', id)
    await qc.invalidateQueries()
  }
  return (
    <section className="card">
      <h2>{de.admin.templates}</h2>
      <ul>{templates.data?.map((t) => (
        <li key={t.id}>{t.name} <button className="secondary" onClick={() => del(t.id)}>✕</button></li>
      ))}</ul>
      <input aria-label="Name" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
      <textarea aria-label={de.admin.templateJson} placeholder={de.admin.templateJson} rows={3} value={json} onChange={(e) => setJson(e.target.value)} />
      <p><button disabled={!name || !json} onClick={add}>{de.admin.addTemplate}</button> {err && <span className="error">{de.common.error}</span>}</p>
    </section>
  )
}

function ErrorsPanel() {
  const qc = useQueryClient()
  const errors = useAdminQuery('errors', () => supabase.from('error_log').select('*').order('created_at', { ascending: false }).limit(200))
  async function clear() {
    await supabase.from('error_log').delete().gte('id', 0)
    await qc.invalidateQueries({ queryKey: ['admin', 'errors'] })
  }
  return (
    <section className="card">
      <h2>{de.admin.errors}</h2>
      {errors.data?.length === 0 && <p className="muted">{de.admin.noErrors}</p>}
      {errors.data?.map((e) => (
        <details key={e.id} style={{ marginBottom: 6 }}>
          <summary>{new Date(e.created_at).toLocaleString('de-DE')} · {e.message}</summary>
          <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12 }}>{e.url}{'\n'}{e.user_agent}{'\n'}{e.stack}</pre>
        </details>
      ))}
      {!!errors.data?.length && <button className="secondary" onClick={clear}>{de.admin.clearErrors}</button>}
    </section>
  )
}

export function AdminPage() {
  const settings = useSettings()
  return (
    <main style={{ maxWidth: 1100, margin: '0 auto', padding: '1rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '1rem', alignItems: 'start' }}>
      <h1 style={{ gridColumn: '1 / -1' }}>{de.admin.title}</h1>
      {settings.data && <SettingsPanel settings={settings.data} />}
      <PeoplePanel />
      <PostsPanel />
      <TemplatesPanel />
      <ErrorsPanel />
    </main>
  )
}

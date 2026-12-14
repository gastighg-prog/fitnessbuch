import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { AppSettings } from '../../lib/queries/settings'
import { de } from '../../i18n/de'

export function SettingsPanel({ settings }: { settings: AppSettings }) {
  const qc = useQueryClient()
  async function set(key: string, value: boolean | number) {
    await supabase.from('app_settings').update({ value }).eq('key', key)
    await qc.invalidateQueries({ queryKey: ['settings'] })
  }
  return (
    <section className="card">
      <h2>{de.admin.settings}</h2>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="checkbox" style={{ width: 'auto' }} defaultChecked={settings.dualPhotoDefault}
          onChange={(e) => void set('dual_photo_default', e.target.checked)} />
        {de.admin.dualPhoto}
      </label>
      <label htmlFor="jl">{de.admin.jokerLimit}</label>
      <input id="jl" type="number" min={0} max={31} defaultValue={settings.jokerLimitPerMonth} style={{ width: 100 }}
        onBlur={(e) => void set('joker_limit_per_month', Math.max(0, Number(e.target.value) || 0))} />
    </section>
  )
}

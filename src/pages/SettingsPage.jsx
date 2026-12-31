import { useState } from 'react'
import { Check, ChevronRight, LockKeyhole, Settings2, ShieldCheck, UserRound } from 'lucide-react'
import { cx } from '../data.js'
import { PageHeading } from '../components/Shared.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const defaults = { email: true, reminders: true, tips: false }
function readPreferences() {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem('focusflow-preferences') || '{}') } }
  catch { return defaults }
}

export default function SettingsPage() {
  const { user } = useAuth()
  const [tab, setTab] = useState('Profile')
  const [saved, setSaved] = useState(false)
  const [toggles, setToggles] = useState(readPreferences)
  const tabs = [{ name: 'Profile', icon: UserRound }, { name: 'Preferences', icon: Settings2 }, { name: 'Security', icon: ShieldCheck }]
  const savePreferences = () => {
    localStorage.setItem('focusflow-preferences', JSON.stringify(toggles))
    setSaved(true)
  }
  const initials = (user?.name || 'U').split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()
  return <>
    <PageHeading eyebrow="Make it yours" title="Settings" description="View your account and manage local preferences." />
    <div className="grid gap-5 lg:grid-cols-[230px_1fr]">
      <aside className="h-fit rounded-2xl border border-slate-100 bg-white p-2">{tabs.map(({ name, icon: Icon }) => <button key={name} onClick={() => { setTab(name); setSaved(false) }} className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition', tab === name ? 'bg-violet-50 text-violet-700' : 'text-slate-500 hover:bg-slate-50')}><Icon size={17}/>{name}<ChevronRight size={15} className="ml-auto"/></button>)}</aside>
      <section className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-7">
        <div className="flex items-center justify-between border-b border-slate-100 pb-5"><div><h2 className="text-lg font-extrabold">{tab} details</h2><p className="mt-1 text-xs text-slate-400">{tab === 'Profile' ? 'Account information from your current session.' : tab === 'Preferences' ? 'These preferences are stored in this browser.' : 'Your session uses a secure, HTTP-only authentication cookie.'}</p></div>{saved && <span role="status" className="flex items-center gap-1 text-xs font-semibold text-emerald-600"><Check size={14}/>Saved on this device</span>}</div>
        {tab === 'Profile' && <div className="max-w-2xl"><div className="mt-6 flex items-center gap-4"><div className="grid h-16 w-16 place-items-center rounded-2xl bg-[#f6d6c9] text-lg font-extrabold text-[#8e5949]">{initials}</div><div><div className="text-sm font-bold">Account profile</div><p className="mt-1 text-xs text-slate-400">Profile changes are not available in this API yet.</p></div></div><div className="mt-7 grid gap-4 sm:grid-cols-2">{[['Full name', user?.name || ''], ['Email address', user?.email || '']].map(([label, value]) => <label key={label} className="text-xs font-bold text-slate-600">{label}<input readOnly value={value} className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-normal outline-none"/></label>)}</div></div>}
        {tab === 'Preferences' && <div className="mt-3 max-w-2xl">{[['email', 'Email summaries', 'Get a short weekly recap of your progress.'], ['reminders', 'Task reminders', 'A gentle reminder before a task is due.'], ['tips', 'Focus tips', 'Occasional ideas to help build your focus routine.']].map(([key, title, description]) => <div key={key} className="flex items-center justify-between gap-3 border-b border-slate-50 py-5"><div><div className="text-sm font-semibold text-slate-700">{title}</div><div className="mt-1 text-xs text-slate-400">{description}</div></div><button type="button" role="switch" aria-checked={toggles[key]} aria-label={title} onClick={() => { setToggles((old) => ({ ...old, [key]: !old[key] })); setSaved(false) }} className={cx('relative h-6 w-11 rounded-full transition', toggles[key] ? 'bg-violet-600' : 'bg-slate-200')}><span className={cx('absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition', toggles[key] ? 'left-6' : 'left-1')}/></button></div>)}</div>}
        {tab === 'Security' && <div className="mt-5 max-w-2xl"><div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4"><div className="grid h-9 w-9 place-items-center rounded-xl bg-white text-emerald-600"><LockKeyhole size={17}/></div><div><div className="text-sm font-bold text-slate-700">Session protection enabled</div><div className="mt-1 text-xs text-slate-500">Sign out from the sidebar to end this session.</div></div></div></div>}
        {tab === 'Preferences' && <div className="mt-8 flex justify-end border-t border-slate-100 pt-5"><button onClick={savePreferences} className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700">Save preferences</button></div>}
      </section>
    </div>
  </>
}

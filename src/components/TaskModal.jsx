import { useState } from 'react'
import { X } from 'lucide-react'
import { getApiErrorMessage } from '../services/apiClient.js'
export default function TaskModal({ open, task, onClose, onSave }) {
  const [title, setTitle] = useState(task?.title || '')
  const [description, setDescription] = useState(task?.description || '')
  const [priority, setPriority] = useState(task?.priority || 'Medium')
  const [status, setStatus] = useState(task?.status || 'Pending')
  const [category, setCategory] = useState(task?.category || 'General')
  const [dueDate, setDueDate] = useState(task?.dueDate ? task.dueDate.slice(0, 10) : '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!open) return null
  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await onSave({ title: title.trim(), description: description.trim(), priority, status, category: category.trim() || 'General', dueDate: dueDate || null })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not save this task. Please try again.'))
    } finally { setBusy(false) }
  }
  return <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-[2px]" onMouseDown={event => event.target === event.currentTarget && onClose()}><div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8"><div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-violet-600">Task details</p><h2 className="mt-2 text-2xl font-extrabold">{task ? 'Edit task' : 'Create a task'}</h2></div><button type="button" onClick={onClose} aria-label="Close task dialog" className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"><X size={19}/></button></div><form className="mt-7 space-y-4" onSubmit={submit}>
    <label className="block text-sm font-semibold text-slate-600">Task name<input required maxLength={160} autoFocus value={title} onChange={e=>setTitle(e.target.value)} placeholder="What needs to get done?" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50"/></label>
    <label className="block text-sm font-semibold text-slate-600">Description<textarea maxLength={5000} value={description} onChange={e=>setDescription(e.target.value)} rows="3" placeholder="Add a few details..." className="mt-2 w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50"/></label>
    <div className="grid grid-cols-2 gap-3"><label className="text-sm font-semibold text-slate-600">Priority<select value={priority} onChange={e=>setPriority(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"><option>Low</option><option>Medium</option><option>High</option></select></label><label className="text-sm font-semibold text-slate-600">Status<select value={status} onChange={e=>setStatus(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"><option>Pending</option><option>In Progress</option><option>Completed</option></select></label></div>
    <div className="grid grid-cols-2 gap-3"><label className="text-sm font-semibold text-slate-600">Category<input maxLength={60} value={category} onChange={e=>setCategory(e.target.value)} placeholder="General" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-violet-400"/></label><label className="text-sm font-semibold text-slate-600">Deadline<input type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"/></label></div>
    {error&&<p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}<div className="flex justify-end gap-3 pt-3"><button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-50">Cancel</button><button disabled={busy} className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60">{busy?'Saving...':'Save task'}</button></div>
   </form></div></div>
}

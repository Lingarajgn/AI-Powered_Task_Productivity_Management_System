import { useState } from 'react'
import { Compass, Lightbulb, ListChecks, LoaderCircle, Save, Sparkles, WandSparkles } from 'lucide-react'
import { cx } from '../data.js'
import { EmptyState, PageHeading } from '../components/Shared.jsx'
import { createTask } from '../services/taskService.js'
import { breakDownTask, generateTaskDescription, getDailyPlan, getPrioritySuggestion } from '../services/aiService.js'
import { getApiErrorMessage } from '../services/apiClient.js'

const inputClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-50'
const buttonClass = 'inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-wait disabled:opacity-60'

export function AIAssistantPage({ onTasksChanged }) {
  const [tab, setTab] = useState('Description')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [deadline, setDeadline] = useState('')
  const [taskPrompt, setTaskPrompt] = useState('')
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [generatedDescription, setGeneratedDescription] = useState('')
  const [steps, setSteps] = useState([])
  const [priority, setPriority] = useState(null)
  const [plan, setPlan] = useState(null)
  const [category, setCategory] = useState('Work')
  const [taskPriority, setTaskPriority] = useState('Medium')
  const [taskDueDate, setTaskDueDate] = useState('')
  const tabs = ['Description', 'Breakdown', 'Priority', 'Daily plan']
  const run = async (action) => {
    setBusy(true); setError(''); setNotice('')
    try { await action() } catch (requestError) { setError(getApiErrorMessage(requestError, 'The AI request failed. Please try again.')) }
    finally { setBusy(false) }
  }
  const saveTask = async () => {
    if (!title.trim() || !generatedDescription.trim()) { setError('Add a title and description before saving this task.'); return }
    setSaving(true); setError(''); setNotice('')
    try {
      await createTask({ title: title.trim(), description: generatedDescription.trim(), priority: taskPriority, status: 'Pending', category: category.trim() || 'General', dueDate: taskDueDate ? new Date(`${taskDueDate}T23:59:00`).toISOString() : null })
      setNotice('Task saved.'); setGeneratedDescription(''); onTasksChanged?.()
    } catch (requestError) { setError(getApiErrorMessage(requestError, 'Could not save the task.')) }
    finally { setSaving(false) }
  }
  const saveStep = async (step) => {
    setSaving(true); setError(''); setNotice('')
    try { await createTask({ title: step.trim(), description: `Next step for: ${taskPrompt.trim()}`, priority: 'Medium', status: 'Pending', category: category.trim() || 'General' }); setNotice('Step saved as a task.'); onTasksChanged?.() }
    catch (requestError) { setError(getApiErrorMessage(requestError, 'Could not save this step.')) }
    finally { setSaving(false) }
  }
  return <>
    <PageHeading eyebrow="Your thoughtful co-pilot" title="AI Assistant" description="Generate useful task details, break down big work, set a priority, or plan your day." />
    <div className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
      <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white">
        <header className="flex items-center gap-3 border-b border-slate-100 px-5 py-4"><div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white"><Sparkles size={17}/></div><div><div className="text-sm font-bold">Productivity tools</div><div className="mt-0.5 text-xs text-slate-400">Suggestions are yours to review and edit.</div></div></header>
        <nav className="flex gap-1 overflow-x-auto border-b border-slate-100 p-3">{tabs.map((item) => <button key={item} onClick={() => { setTab(item); setError(''); setNotice('') }} className={cx('shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition', tab === item ? 'bg-violet-50 text-violet-700' : 'text-slate-500 hover:bg-slate-50')}>{item}</button>)}</nav>
        <div className="space-y-4 p-5 sm:p-7">
          {error && <div role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
          {notice && <div role="status" className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}
          {tab === 'Description' && <>
            <label className="block text-sm font-semibold text-slate-700">Task title<input maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass} placeholder="e.g. Prepare the quarterly project review"/></label>
            <button className={buttonClass} disabled={busy || !title.trim()} onClick={() => run(async () => { const result = await generateTaskDescription(title); setGeneratedDescription(result.description) })}>{busy ? <LoaderCircle size={16} className="animate-spin"/> : <Sparkles size={16}/>}Generate description</button>
            {generatedDescription && <div className="border-t border-slate-100 pt-5"><label className="block text-sm font-semibold text-slate-700">Review and edit description<textarea rows={6} maxLength={5000} value={generatedDescription} onChange={(event) => setGeneratedDescription(event.target.value)} className={inputClass}/></label><div className="mt-4 grid gap-3 sm:grid-cols-3"><label className="text-xs font-semibold text-slate-600">Priority<select className={inputClass} value={taskPriority} onChange={(event) => setTaskPriority(event.target.value)}><option>Low</option><option>Medium</option><option>High</option></select></label><label className="text-xs font-semibold text-slate-600">Category<input className={inputClass} value={category} onChange={(event) => setCategory(event.target.value)} maxLength={60}/></label><label className="text-xs font-semibold text-slate-600">Deadline<input type="date" className={inputClass} value={taskDueDate} onChange={(event) => setTaskDueDate(event.target.value)}/></label></div><button className={`${buttonClass} mt-4`} disabled={saving} onClick={saveTask}>{saving ? <LoaderCircle size={16} className="animate-spin"/> : <Save size={16}/>}Save as task</button></div>}
          </>}
          {tab === 'Breakdown' && <>
            <label className="block text-sm font-semibold text-slate-700">What large task do you want to break down?<textarea rows={4} maxLength={3000} value={taskPrompt} onChange={(event) => setTaskPrompt(event.target.value)} className={inputClass} placeholder="Describe the project or outcome..."/></label>
            <button className={buttonClass} disabled={busy || !taskPrompt.trim()} onClick={() => run(async () => { const result = await breakDownTask(taskPrompt); setSteps(result.steps) })}>{busy ? <LoaderCircle size={16} className="animate-spin"/> : <ListChecks size={16}/>}Create actionable steps</button>
            {steps.length > 0 && <div className="space-y-3 border-t border-slate-100 pt-5"><h3 className="text-sm font-bold text-slate-800">Review and edit the steps</h3>{steps.map((step, index) => <div key={index} className="flex gap-2"><span className="mt-4 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-violet-50 text-xs font-bold text-violet-700">{index + 1}</span><textarea aria-label={`Step ${index + 1}`} value={step} onChange={(event) => setSteps((old) => old.map((value, i) => i === index ? event.target.value : value))} rows={2} className={inputClass}/><button aria-label={`Save step ${index + 1}`} disabled={saving || !step.trim()} onClick={() => saveStep(step)} className="mt-2 h-10 shrink-0 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:border-violet-200 hover:text-violet-700">Save</button></div>)}</div>}
          </>}
          {tab === 'Priority' && <>
            <label className="block text-sm font-semibold text-slate-700">Task title<input maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass} placeholder="Task title"/></label>
            <label className="block text-sm font-semibold text-slate-700">Description<textarea rows={4} maxLength={2000} value={description} onChange={(event) => setDescription(event.target.value)} className={inputClass} placeholder="Context, impact, or dependencies"/></label>
            <label className="block text-sm font-semibold text-slate-700">Deadline<input type="date" value={deadline} onChange={(event) => setDeadline(event.target.value)} className={inputClass}/></label>
            <button className={buttonClass} disabled={busy || !title.trim()} onClick={() => run(async () => { const result = await getPrioritySuggestion({ title, description, deadline: deadline ? new Date(`${deadline}T23:59:00`).toISOString() : null }); setPriority(result) })}>{busy ? <LoaderCircle size={16} className="animate-spin"/> : <Lightbulb size={16}/>}Suggest priority</button>
            {priority && <div className="rounded-2xl border border-violet-100 bg-violet-50/60 p-5"><div className="text-xs font-bold uppercase tracking-wider text-violet-600">Suggested priority</div><div className="mt-2 text-2xl font-extrabold text-slate-800">{priority.priority}</div><p className="mt-2 text-sm leading-6 text-slate-600">{priority.explanation}</p><p className="mt-3 text-xs text-slate-500">Review this suggestion, then choose the priority when saving your task.</p></div>}
          </>}
          {tab === 'Daily plan' && <>
            <p className="text-sm leading-6 text-slate-500">Build a schedule from your pending and in-progress tasks. The assistant considers task priority and deadlines.</p>
            <button className={buttonClass} disabled={busy} onClick={() => run(async () => setPlan(await getDailyPlan()))}>{busy ? <LoaderCircle size={16} className="animate-spin"/> : <Sparkles size={16}/>}Generate today’s plan</button>
            {plan && (plan.items.length === 0 ? <EmptyState title="No active tasks to plan" description="Add a pending task and come back to build a plan."/> : <div className="space-y-3 border-t border-slate-100 pt-5">{plan.items.map((item) => <article key={item.taskId} className="flex gap-3 rounded-xl border border-slate-100 p-4"><div className="grid h-9 w-16 shrink-0 place-items-center rounded-lg bg-violet-50 text-[11px] font-bold text-violet-700">{item.suggestedTime}</div><div className="min-w-0"><div className="text-sm font-bold text-slate-800">{item.task.title}</div><div className="mt-1 text-xs leading-5 text-slate-500">{item.reason}</div><div className="mt-2 flex gap-2 text-[10px] font-semibold text-slate-400"><span>{item.task.priority} priority</span>{item.task.dueDate && <span>· Due {new Date(item.task.dueDate).toLocaleDateString()}</span>}</div></div></article>)}</div>)}
          </>}
        </div>
      </section>
      <aside className="space-y-5"><section className="rounded-2xl border border-slate-100 bg-white p-5"><div className="flex items-center gap-2"><WandSparkles size={17} className="text-violet-600"/><h2 className="text-sm font-extrabold">Ways to get started</h2></div><div className="mt-4 space-y-2">{[{ icon: Compass, title: 'Create a clear task', text: 'Turn a short title into a useful brief.' }, { icon: ListChecks, title: 'Break down big work', text: 'Get smaller steps you can review and save.' }, { icon: Lightbulb, title: 'Choose a priority', text: 'Consider impact, urgency, and deadline.' }].map(({ icon: Icon, title: cardTitle, text }) => <div key={cardTitle} className="flex gap-3 rounded-xl p-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-600"><Icon size={16}/></div><div><div className="text-xs font-bold text-slate-700">{cardTitle}</div><div className="mt-1 text-[11px] leading-5 text-slate-400">{text}</div></div></div>)}</div></section><section className="rounded-2xl bg-gradient-to-br from-[#eeeaff] to-[#f4f1ff] p-5"><div className="text-xs font-bold uppercase tracking-[.13em] text-violet-600">Keep control</div><p className="mt-3 text-sm font-semibold leading-6 text-slate-700">AI suggestions are drafts. Review details before adding them to your task list.</p></section></aside>
    </div>
  </>
}

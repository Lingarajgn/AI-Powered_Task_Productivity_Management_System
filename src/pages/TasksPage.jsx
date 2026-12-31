import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowDownUp, ListFilter, Search, Trash2 } from 'lucide-react'
import { EmptyState, PageHeading, SelectField, TaskCard, LoadingSpinner } from '../components/Shared.jsx'
import { getApiErrorMessage } from '../services/apiClient.js'

export default function TasksPage({ tasks, taskPagination, loading, error, onAdd, onEdit, onToggle, onDelete, onFilterChange, onPageChange }) {
  const [searchParams] = useSearchParams()
  const [search, setSearch] = useState(() => searchParams.get('search') || '')
  const [status, setStatus] = useState('All')
  const [priority, setPriority] = useState('All')
  const [category, setCategory] = useState('')
  const [sortBy, setSortBy] = useState('createdAt')
  const [sortOrder, setSortOrder] = useState('desc')
  const [actionError, setActionError] = useState('')
  useEffect(() => { setSearch(searchParams.get('search') || '') }, [searchParams])
  useEffect(() => {
    const timer = setTimeout(() => onFilterChange({ search, status, priority, category: category.trim(), sortBy, sortOrder }), 250)
    return () => clearTimeout(timer)
  }, [search, status, priority, category, sortBy, sortOrder, onFilterChange])
  const remove = async (task) => {
    if (!window.confirm('Delete "' + task.title + '"? This action cannot be undone.')) return
    setActionError('')
    try { await onDelete(task.id) } catch (e) { setActionError(getApiErrorMessage(e, 'Could not delete this task.')) }
  }
  const groups = [{ title: 'Due today', items: tasks.filter(task => task.due === 'Today') }, { title: 'Other tasks', items: tasks.filter(task => task.due !== 'Today') }]
  return <><PageHeading eyebrow="Your workspace" title="My tasks" description="Search, organize, and update the work you want to move forward." action="Add task" onAction={onAdd}/>
    <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="flex h-10 min-w-48 flex-1 items-center gap-2 rounded-xl border border-slate-200 px-3 text-slate-400 focus-within:border-violet-300"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search task titles..." className="min-w-0 flex-1 text-xs outline-none"/></label>
        <div className="flex flex-wrap gap-2"><SelectField value={status} options={['All','Pending','In Progress','Completed']} onChange={setStatus}/><SelectField value={priority} options={['All','High','Medium','Low']} onChange={setPriority}/><label className="flex h-[38px] items-center gap-2 rounded-xl border border-slate-200 px-3 text-slate-400"><ListFilter size={14}/><input value={category} onChange={e=>setCategory(e.target.value)} placeholder="Category" className="w-20 text-xs text-slate-600 outline-none placeholder:text-slate-400"/></label></div>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500"><span className="mr-1 font-semibold">Sort</span><SelectField value={sortBy} options={['createdAt','dueDate']} onChange={setSortBy}/><button onClick={()=>setSortOrder(value=>value==='asc'?'desc':'asc')} className="inline-flex h-[38px] items-center gap-2 rounded-xl border border-slate-200 px-3 font-medium hover:bg-slate-50"><ArrowDownUp size={14}/>{sortOrder==='asc'?'Oldest first':'Newest first'}</button><span className="ml-auto">{taskPagination?.total ?? tasks.length} result{(taskPagination?.total ?? tasks.length)===1?'':'s'}</span></div>
    </div>
    {actionError&&<p role="alert" className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{actionError}</p>}
    {error&&<p role="alert" className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
    {loading?<LoadingSpinner label="Loading your tasks..."/>:tasks.length===0?<EmptyState title="No tasks found" description={search||status!=='All'||priority!=='All'||category?'Try changing your filters, or add a new task.':'Create a task to get started.'} action="Create task" onAction={onAdd}/>:<div className="grid gap-5 xl:grid-cols-[1.5fr_.7fr]"><div className="space-y-5">{groups.map(group=><section key={group.title} className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6"><div className="mb-4 flex items-center gap-2"><h2 className="text-sm font-extrabold">{group.title}</h2><span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">{group.items.length}</span></div>{group.items.length?<div className="space-y-3">{group.items.map(task=><div key={task.id} className="relative"><TaskCard task={task} onToggle={()=>onToggle(task)} onEdit={onEdit}/><button onClick={()=>remove(task)} aria-label={'Delete '+task.title} title="Delete task" className="absolute right-11 top-3 rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"><Trash2 size={16}/></button></div>)}</div>:<div className="py-5 text-center text-xs text-slate-400">No tasks in this group.</div>}</section>)}</div><aside className="h-fit rounded-2xl border border-slate-100 bg-white p-5"><h2 className="text-sm font-extrabold">Task overview</h2><p className="mt-1 text-xs text-slate-400">Your current list</p><div className="mt-5 space-y-4">{[['Pending',tasks.filter(task=>task.status==='Pending').length,'bg-slate-300'],['In progress',tasks.filter(task=>task.status==='In Progress').length,'bg-blue-400'],['Completed',tasks.filter(task=>task.status==='Completed').length,'bg-violet-500']].map(([label,count,tone])=><div key={label} className="flex items-center gap-2 text-xs"><span className={'h-2 w-2 rounded-full '+tone}/><span className="flex-1 text-slate-500">{label}</span><span className="font-bold text-slate-700">{count}</span></div>)}</div><div className="mt-5 border-t border-slate-100 pt-4"><p className="text-xs leading-5 text-slate-500">Mark a task complete with the circle beside its title. Use the edit button to change its details.</p></div></aside></div>}
    {!loading && (taskPagination?.pages || 0) > 1 && <nav aria-label="Task pages" className="mt-5 flex items-center justify-center gap-3"><button disabled={taskPagination.page <= 1} onClick={() => onPageChange(taskPagination.page - 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40">Previous</button><span className="text-xs text-slate-500">Page {taskPagination.page} of {taskPagination.pages}</span><button disabled={taskPagination.page >= taskPagination.pages} onClick={() => onPageChange(taskPagination.page + 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40">Next</button></nav>}
  </>
}

import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Navigate, Outlet, Route, Routes, useOutletContext } from 'react-router-dom'
import { AppShell } from './components/Layout.jsx'
import { GuestRoute, ProtectedRoute } from './components/ProtectedRoute.jsx'
import { LoadingSpinner } from './components/Shared.jsx'
import TaskModal from './components/TaskModal.jsx'
import AuthPage from './pages/AuthPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import TasksPage from './pages/TasksPage.jsx'
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage.jsx'))
import { AIAssistantPage } from './pages/AIAssistantPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import { createTask, deleteTask, getTasks, updateTask } from './services/taskService.js'
import { getAnalytics } from './services/analyticsService.js'
import { getApiErrorMessage } from './services/apiClient.js'

function TaskWorkspace() {
  const [tasks, setTasks] = useState([])
  const [taskPagination, setTaskPagination] = useState({ total: 0, page: 1, limit: 100, pages: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState({ sortBy: 'createdAt', sortOrder: 'desc', page: 1, limit: 100 })
  const [reloadKey, setReloadKey] = useState(0)
  const [analytics, setAnalytics] = useState(null)
  const [analyticsLoading, setAnalyticsLoading] = useState(true)
  const [analyticsError, setAnalyticsError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedTask, setSelectedTask] = useState(null)
  const [modalKey, setModalKey] = useState(0)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    getTasks(query).then((result) => { if (active) { setTasks(result.tasks); setTaskPagination({ total: result.total, page: result.page, limit: result.limit, pages: result.pages }); setError('') } }).catch((requestError) => {
      if (active) setError(getApiErrorMessage(requestError, 'Could not load tasks. Please try again.'))
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [query, reloadKey])

  useEffect(() => {
    let active = true
    setAnalyticsLoading(true)
    getAnalytics().then((result) => { if (active) { setAnalytics(result); setAnalyticsError('') } }).catch((requestError) => {
      if (active) setAnalyticsError(getApiErrorMessage(requestError, 'Could not load productivity analytics.'))
    }).finally(() => { if (active) setAnalyticsLoading(false) })
    return () => { active = false }
  }, [reloadKey])

  useEffect(() => {
    if (!notice) return undefined
    const timer = setTimeout(() => setNotice(''), 3000)
    return () => clearTimeout(timer)
  }, [notice])

  const onFilterChange = useCallback((next) => {
    setQuery((previous) => {
      const updated = { ...next, page: 1, limit: previous.limit }
      return JSON.stringify(previous) === JSON.stringify(updated) ? previous : updated
    })
  }, [])
  const onPageChange = (page) => setQuery((previous) => ({ ...previous, page }))
  const openCreate = () => { setSelectedTask(null); setModalKey((value) => value + 1); setModalOpen(true) }
  const closeModal = () => { setModalOpen(false); setSelectedTask(null); setModalKey((value) => value + 1) }
  const onEdit = (task) => { setSelectedTask(task); setModalOpen(true) }
  const onSave = async (values) => {
    try {
      if (selectedTask) await updateTask(selectedTask.id, values)
      else await createTask(values)
      closeModal()
      setError('')
      setNotice(selectedTask ? 'Task updated.' : 'Task created.')
      setReloadKey((value) => value + 1)
    } catch (requestError) { setError(getApiErrorMessage(requestError, 'Could not save task.')); throw requestError }
  }
  const onToggle = async (task) => {
    const status = task.status === 'Completed' ? 'Pending' : 'Completed'
    try {
      await updateTask(task.id, { title: task.title, description: task.description, priority: task.priority, status, category: task.category, dueDate: task.dueDate })
      setError('')
      setNotice(status === 'Completed' ? 'Task completed.' : 'Task reopened.')
      setReloadKey((value) => value + 1)
    } catch (requestError) { setError(getApiErrorMessage(requestError, 'Could not update task status.')) }
  }
  const onDelete = async (id) => {
    await deleteTask(id)
    setError('')
    setNotice('Task deleted.')
    setReloadKey((value) => value + 1)
  }

  return <><Outlet context={{ tasks, taskPagination, loading, error, analytics, analyticsLoading, analyticsError, onTasksChanged: () => setReloadKey((value) => value + 1), onAdd: openCreate, onEdit, onToggle, onDelete, onFilterChange, onPageChange }} /><TaskModal key={modalKey + ':' + (selectedTask?.id || 'new')} open={modalOpen} task={selectedTask} onClose={closeModal} onSave={onSave}/>{notice&&<div role="status" className="fixed bottom-5 right-5 z-[90] rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-xl">{notice}</div>}</>
}
function DashboardRoute() { const context = useOutletContext(); return <AppShell><DashboardPage {...context}/></AppShell> }
function TasksRoute() { const context = useOutletContext(); return <AppShell><TasksPage {...context}/></AppShell> }
function AnalyticsRoute() { const context = useOutletContext(); return <AppShell><Suspense fallback={<div className='py-16'><LoadingSpinner label='Loading analytics charts...'/></div>}><AnalyticsPage {...context}/></Suspense></AppShell> }
function ARoute() { const context = useOutletContext(); return <AppShell><AIAssistantPage onTasksChanged={context.onTasksChanged}/></AppShell> }
function SettingsRoute() { return <AppShell><SettingsPage/></AppShell> }
export default function App() {
  return <Routes>
    <Route element={<GuestRoute/>}><Route path="/login" element={<AuthPage mode="login"/>}/><Route path="/register" element={<AuthPage mode="register"/>}/></Route>
    <Route element={<ProtectedRoute/>}><Route element={<TaskWorkspace/>}><Route path="/" element={<DashboardRoute/>}/><Route path="/tasks" element={<TasksRoute/>}/><Route path="/ai" element={<ARoute/>}/><Route path="/analytics" element={<AnalyticsRoute/>}/><Route path="/settings" element={<SettingsRoute/>}/></Route></Route>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes>
}

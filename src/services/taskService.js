import apiClient from './apiClient.js'

function displayDueDate(value) {
  if (!value) return 'No deadline'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'No deadline'
  const today = new Date()
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const due = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  if (due.getTime() === start.getTime()) return 'Today'
  const tomorrow = new Date(start)
  tomorrow.setDate(tomorrow.getDate() + 1)
  if (due.getTime() === tomorrow.getTime()) return 'Tomorrow'
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric' }).format(date)
}
export function mapTask(task) { return { ...task, due: displayDueDate(task.dueDate) } }
export async function getTasks(filters = {}) {
  const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '' && value !== null && value !== undefined))
  const { data } = await apiClient.get('/tasks', { params })
  return { ...data.data, tasks: data.data.tasks.map(mapTask) }
}
export async function createTask(task) {
  const { data } = await apiClient.post('/tasks', task)
  return mapTask(data.data.task)
}
export async function updateTask(id, task) {
  const { data } = await apiClient.put('/tasks/' + encodeURIComponent(id), task)
  return mapTask(data.data.task)
}
export async function deleteTask(id) {
  await apiClient.delete('/tasks/' + encodeURIComponent(id))
}

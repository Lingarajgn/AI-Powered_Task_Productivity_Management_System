import mongoose from 'mongoose'
import { Task } from '../models/Task.js'
const priorities = ['Low', 'Medium', 'High']
const statuses = ['Pending', 'In Progress', 'Completed']
const allowedFields = new Set(['title', 'description', 'priority', 'status', 'category', 'dueDate'])
function badRequest(message) { const error = new Error(message); error.statusCode = 400; return error }
function escapeRegex(value) { return value.split('').map((char) => '\\^$.*+?()[]{}|'.includes(char) ? String.fromCharCode(92) + char : char).join('') }
function normalizeTaskInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw badRequest('A JSON object is required.')
  for (const field of Object.keys(body)) if (!allowedFields.has(field)) throw badRequest('Field "' + field + '" is not allowed.')
  const result = {}
  if (typeof body.title !== 'string' || !body.title.trim()) throw badRequest('Task title is required.')
  if (body.title.trim().length > 160) throw badRequest('Task title cannot exceed 160 characters.')
  result.title = body.title.trim()
  if (Object.hasOwn(body, 'description')) {
    if (typeof body.description !== 'string') throw badRequest('Description must be text.')
    if (body.description.length > 5000) throw badRequest('Description cannot exceed 5000 characters.')
    result.description = body.description.trim()
  }
  if (Object.hasOwn(body, 'priority')) { if (!priorities.includes(body.priority)) throw badRequest('Priority must be Low, Medium, or High.'); result.priority = body.priority }
  if (Object.hasOwn(body, 'status')) { if (!statuses.includes(body.status)) throw badRequest('Status must be Pending, In Progress, or Completed.'); result.status = body.status }
  if (Object.hasOwn(body, 'category')) {
    if (typeof body.category !== 'string' || body.category.trim().length > 60) throw badRequest('Category must be text of at most 60 characters.')
    result.category = body.category.trim() || 'General'
  }
  if (Object.hasOwn(body, 'dueDate')) {
    if (body.dueDate === null || body.dueDate === '') result.dueDate = null
    else if (typeof body.dueDate !== 'string' || Number.isNaN(Date.parse(body.dueDate))) throw badRequest('Due date must be a valid date string.')
    else result.dueDate = new Date(body.dueDate)
  }
  return result
}
function serialize(task) {
  return { id: String(task.id || task._id), title: task.title, description: task.description || '', priority: task.priority, status: task.status, category: task.category, dueDate: task.dueDate ? new Date(task.dueDate).toISOString() : null, completedAt: task.completedAt ? new Date(task.completedAt).toISOString() : null, createdAt: new Date(task.createdAt).toISOString(), updatedAt: new Date(task.updatedAt).toISOString() }
}
export async function createTask(userId, body) {
  const values = normalizeTaskInput(body)
  const task = await Task.create({ ...values, completedAt: values.status === 'Completed' ? new Date() : null, user: userId })
  return serialize(task)
}
export async function listTasks(userId, query) {
  const filter = { user: userId }
  if (query.search !== undefined) {
    if (typeof query.search !== 'string' || query.search.length > 120) throw badRequest('Search must be text of at most 120 characters.')
    const search = escapeRegex(query.search.trim())
    if (search) filter.title = { $regex: search, $options: 'i' }
  }
  if (query.priority && query.priority !== 'All') { if (!priorities.includes(query.priority)) throw badRequest('Priority filter is invalid.'); filter.priority = query.priority }
  if (query.status && query.status !== 'All') { if (!statuses.includes(query.status)) throw badRequest('Status filter is invalid.'); filter.status = query.status }
  if (query.category && query.category !== 'All') {
    if (typeof query.category !== 'string' || query.category.length > 60) throw badRequest('Category filter is invalid.')
    filter.category = query.category.trim()
  }
  const sortBy = query.sortBy || 'createdAt'
  const sortOrder = query.sortOrder || 'desc'
  if (!['createdAt', 'dueDate'].includes(sortBy)) throw badRequest('sortBy must be createdAt or dueDate.')
  if (!['asc', 'desc'].includes(sortOrder)) throw badRequest('sortOrder must be asc or desc.')
  const page = query.page === undefined ? 1 : Number(query.page)
  const limit = query.limit === undefined ? 100 : Number(query.limit)
  if (!Number.isSafeInteger(page) || page < 1) throw badRequest('page must be a positive integer.')
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw badRequest('limit must be an integer between 1 and 100.')
  const direction = sortOrder === 'asc' ? 1 : -1
  const sort = sortBy === 'dueDate' ? { dueDate: direction, createdAt: -1 } : { createdAt: direction, _id: direction }
  const [tasks, total] = await Promise.all([
    Task.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    Task.countDocuments(filter),
  ])
  return { tasks: tasks.map(serialize), total, page, limit, pages: Math.ceil(total / limit) }
}
async function findOwnedTask(userId, id) {
  if (!/^[a-f\d]{24}$/i.test(id) || !mongoose.isValidObjectId(id)) throw badRequest('Task ID is invalid.')
  const task = await Task.findOne({ _id: id, user: userId })
  if (!task) { const error = new Error('Task not found.'); error.statusCode = 404; throw error }
  return task
}
export async function getTask(userId, id) { return serialize(await findOwnedTask(userId, id)) }
export async function replaceTask(userId, id, body) {
  const task = await findOwnedTask(userId, id)
  const values = normalizeTaskInput(body)
  const wasCompleted = task.status === 'Completed'
  task.set({ title: values.title, description: values.description ?? '', priority: values.priority ?? 'Medium', status: values.status ?? 'Pending', category: values.category ?? 'General', dueDate: values.dueDate ?? null })
  if (task.status === 'Completed') {
    if (!wasCompleted || !task.completedAt) task.completedAt = new Date()
  } else task.completedAt = null
  await task.save()
  return serialize(task)
}
export async function removeTask(userId, id) { const task = await findOwnedTask(userId, id); await task.deleteOne() }

import { env } from '../config/env.js'
import { Task } from '../models/Task.js'

const priorities = ['Low', 'Medium', 'High']
const MAX_TEXT = 3000
function badRequest(message) { const error = new Error(message); error.statusCode = 400; return error }
function validateText(value, label, { optional = false, max = MAX_TEXT } = {}) {
  if (optional && (value === undefined || value === null || value === '')) return ''
  if (typeof value !== 'string' || !value.trim()) throw badRequest(`${label} is required.`)
  if (value.trim().length > max) throw badRequest(`${label} cannot exceed ${max} characters.`)
  return value.trim()
}
function validateDate(value) {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) throw badRequest('Deadline must be a valid date.')
  return new Date(value).toISOString()
}
function extractJson(text) {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  try { return JSON.parse(cleaned) } catch { throw providerError('The AI provider returned an invalid response. Please try again.') }
}
function providerError(message, statusCode = 502) { const error = new Error(message); error.statusCode = statusCode; return error }
function validateResult(type, result) {
  if (!result || typeof result !== 'object' || Array.isArray(result)) throw providerError('The AI provider returned an invalid response. Please try again.')
  if (type === 'description' && (typeof result.description !== 'string' || !result.description.trim() || result.description.length > 5000)) throw providerError('The AI provider returned an invalid description.')
  if (type === 'breakdown' && (!Array.isArray(result.steps) || result.steps.length < 2 || result.steps.length > 12 || result.steps.some((step) => typeof step !== 'string' || !step.trim() || step.length > 300))) throw providerError('The AI provider returned invalid task steps.')
  if (type === 'priority' && (!priorities.includes(result.priority) || typeof result.explanation !== 'string' || !result.explanation.trim() || result.explanation.length > 500)) throw providerError('The AI provider returned an invalid priority suggestion.')
  if (type === 'plan' && (!Array.isArray(result.items) || result.items.length > 20 || result.items.some((item) => !item || typeof item.taskId !== 'string' || typeof item.reason !== 'string' || typeof item.suggestedTime !== 'string'))) throw providerError('The AI provider returned an invalid daily plan.')
  return result
}
function mockResult(type, input) {
  if (type === 'description') return { description: `${input.title.trim()}\n\nDefine the desired outcome, gather the information or materials you need, complete the work in focused steps, and review the result against your goal.` }
  if (type === 'breakdown') return { steps: [`Clarify the outcome and success criteria for “${input.task.trim()}”.`, 'Gather required information, tools, and people.', 'Complete the first focused work session and note any blockers.', 'Finish the remaining work, review the result, and share or record it.'] }
  if (type === 'priority') {
    const due = input.deadline ? new Date(input.deadline) : null
    const hours = due ? (due.getTime() - Date.now()) / 3600000 : Infinity
    const urgent = hours < 48 || /urgent|blocker|critical|launch|deadline/i.test(`${input.title} ${input.description}`)
    const priority = urgent ? 'High' : hours < 168 ? 'Medium' : 'Low'
    return { priority, explanation: urgent ? 'The deadline is near or the task text signals urgency.' : priority === 'Medium' ? 'The deadline is within the next week, so scheduling it soon is sensible.' : 'No near deadline or urgency signal was found. Recheck this if circumstances change.' }
  }
  const now = new Date()
  const time = (offset) => new Date(now.getTime() + offset * 3600000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  const ordered = [...input.tasks].sort((a, b) => {
    const priority = { High: 0, Medium: 1, Low: 2 }
    return priority[a.priority] - priority[b.priority] || (a.dueDate ? new Date(a.dueDate).getTime() : Infinity) - (b.dueDate ? new Date(b.dueDate).getTime() : Infinity)
  })
  return { items: ordered.slice(0, 8).map((task, index) => ({ taskId: task.id, suggestedTime: time(index * 1.5), reason: task.dueDate && new Date(task.dueDate) < new Date(Date.now() + 86400000) ? 'Deadline is due soon.' : `${task.priority} priority; use a focused block to make progress.` })) }
}
async function geminiGenerate(type, input) {
  if (!env.geminiApiKey) throw providerError('Gemini is selected but GEMINI_API_KEY is not configured.', 503)
  const schema = type === 'description'
    ? { type: 'OBJECT', properties: { description: { type: 'STRING' } }, required: ['description'] }
    : type === 'breakdown'
      ? { type: 'OBJECT', properties: { steps: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['steps'] }
      : type === 'priority'
        ? { type: 'OBJECT', properties: { priority: { type: 'STRING', enum: priorities }, explanation: { type: 'STRING' } }, required: ['priority', 'explanation'] }
        : { type: 'OBJECT', properties: { items: { type: 'ARRAY', items: { type: 'OBJECT', properties: { taskId: { type: 'STRING' }, suggestedTime: { type: 'STRING' }, reason: { type: 'STRING' } }, required: ['taskId', 'suggestedTime', 'reason'] } } }, required: ['items'] }
  const prompt = type === 'plan'
    ? `Create a practical ordered daily plan using only these tasks. Include at most 8 tasks. Preserve each task id exactly. Suggested times should be local clock labels. Return JSON only. Tasks: ${JSON.stringify(input.tasks)}`
    : `You are a concise productivity assistant. Return JSON only matching the schema. Input: ${JSON.stringify(input)}`
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), env.aiTimeoutMs)
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.geminiModel)}:generateContent`, {
      method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.geminiApiKey },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: 0.35 } }),
    })
    if (response.status === 429) throw providerError('The AI service is rate limited. Wait a moment and try again.', 429)
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw providerError('The AI service rejected its server configuration.', 502)
      throw providerError('The AI service is temporarily unavailable. Please try again.', 502)
    }
    const payload = await response.json()
    const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('')
    if (!text) throw providerError('The AI provider returned an empty response. Please try again.')
    return validateResult(type, extractJson(text))
  } catch (error) {
    if (error.name === 'AbortError') throw providerError('The AI request timed out. Please try again.', 504)
    if (error.statusCode) throw error
    throw providerError('Could not reach the AI service. Please try again.', 502)
  } finally { clearTimeout(timeout) }
}
async function generate(type, input) {
  if (env.aiProvider === 'mock') return validateResult(type, mockResult(type, input))
  if (env.aiProvider !== 'gemini') throw providerError('AI_PROVIDER must be gemini or mock.', 503)
  return geminiGenerate(type, input)
}
export async function generateDescription(body) { const title = validateText(body?.title, 'Title', { max: 160 }); return generate('description', { title }) }
export async function breakdownTask(body) { const task = validateText(body?.task, 'Task'); return generate('breakdown', { task }) }
export async function suggestPriority(body) {
  const title = validateText(body?.title, 'Title', { max: 160 })
  const description = validateText(body?.description, 'Description', { optional: true, max: 2000 })
  const deadline = validateDate(body?.deadline)
  return generate('priority', { title, description, deadline })
}
export async function planDay(userId) {
  const tasks = await Task.find({ user: userId, status: { $in: ['Pending', 'In Progress'] } }).sort({ dueDate: 1, createdAt: 1 }).limit(100).lean()
  const input = tasks.map((task) => ({ id: String(task._id), title: task.title, description: (task.description || '').slice(0, 300), priority: task.priority, status: task.status, dueDate: task.dueDate ? task.dueDate.toISOString() : null }))
  const result = await generate('plan', { tasks: input })
  const byId = new Map(input.map((task) => [task.id, task]))
  return { items: result.items.map((item) => ({ ...item, task: byId.get(item.taskId) })).filter((item) => item.task) }
}

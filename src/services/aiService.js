import apiClient from './apiClient.js'

export async function generateTaskDescription(title) {
  const { data } = await apiClient.post('/ai/description', { title })
  return data.data.suggestion
}
export async function breakDownTask(task) {
  const { data } = await apiClient.post('/ai/breakdown', { task })
  return data.data.suggestion
}
export async function getPrioritySuggestion(task) {
  const { data } = await apiClient.post('/ai/priority', task)
  return data.data.suggestion
}
export async function getDailyPlan() {
  const { data } = await apiClient.post('/ai/daily-plan')
  return data.data.plan
}

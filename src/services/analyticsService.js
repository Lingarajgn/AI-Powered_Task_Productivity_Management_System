import apiClient from './apiClient.js'
import { mapTask } from './taskService.js'
export async function getAnalytics() {
  const { data } = await apiClient.get('/analytics')
  return { ...data.data, recentTasks: data.data.recentTasks.map(mapTask), upcomingDeadlines: data.data.upcomingDeadlines.map(mapTask) }
}

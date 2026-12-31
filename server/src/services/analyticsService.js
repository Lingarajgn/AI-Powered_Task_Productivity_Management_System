import mongoose from 'mongoose'
import { Task } from '../models/Task.js'

const dayMs = 24 * 60 * 60 * 1000
const effectiveCompletion = { $ifNull: ['$completedAt', '$updatedAt'] }
const isoDate = (date) => date.toISOString().slice(0, 10)
const isoWeekKey = (date) => {
  const thursday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  thursday.setUTCDate(thursday.getUTCDate() + 4 - (thursday.getUTCDay() || 7))
  const year = thursday.getUTCFullYear()
  const firstThursday = new Date(Date.UTC(year, 0, 4))
  firstThursday.setUTCDate(firstThursday.getUTCDate() + 4 - (firstThursday.getUTCDay() || 7))
  const week = 1 + Math.round((thursday - firstThursday) / (7 * dayMs))
  return year + '-' + String(week).padStart(2, '0')
}
const safeTask = (task) => ({
  id: String(task._id),
  title: task.title,
  description: task.description || '',
  priority: task.priority,
  status: task.status,
  category: task.category || 'General',
  dueDate: task.dueDate ? new Date(task.dueDate).toISOString() : null,
  createdAt: new Date(task.createdAt).toISOString(),
  updatedAt: new Date(task.updatedAt).toISOString(),
})

export async function getUserAnalytics(userId) {
  const owner = new mongoose.Types.ObjectId(userId)
  const now = new Date()
  const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const firstDay = new Date(todayStart.getTime() - 6 * dayMs)
  const mondayOffset = (todayStart.getUTCDay() + 6) % 7
  const currentWeekStart = new Date(todayStart.getTime() - mondayOffset * dayMs)
  const firstWeek = new Date(currentWeekStart.getTime() - 7 * 7 * dayMs)

  const [summaryRows, dailyRows, createdWeekRows, completedWeekRows, categories, recentRows, upcomingRows] = await Promise.all([
    Task.aggregate([
      { $match: { user: owner } },
      { $group: {
        _id: null,
        totalTasks: { $sum: 1 },
        completedTasks: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
        pendingTasks: { $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] } },
        inProgressTasks: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
        overdueTasks: { $sum: { $cond: [{ $and: [{ $ne: [{ $ifNull: ['$dueDate', null] }, null] }, { $lt: ['$dueDate', now] }, { $ne: ['$status', 'Completed'] }] }, 1, 0] } },
      } },
    ]),
    Task.aggregate([
      { $match: { user: owner, status: 'Completed', $expr: { $gte: [effectiveCompletion, firstDay] } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: effectiveCompletion, timezone: 'UTC' } }, completedTasks: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Task.aggregate([
      { $match: { user: owner, createdAt: { $gte: firstWeek } } },
      { $group: { _id: { year: { $isoWeekYear: '$createdAt' }, week: { $isoWeek: '$createdAt' } }, createdTasks: { $sum: 1 } } },
    ]),
    Task.aggregate([
      { $match: { user: owner, status: 'Completed', $expr: { $gte: [effectiveCompletion, firstWeek] } } },
      { $group: { _id: { year: { $isoWeekYear: effectiveCompletion }, week: { $isoWeek: effectiveCompletion } }, completedTasks: { $sum: 1 } } },
    ]),
    Task.aggregate([
      { $match: { user: owner } },
      { $group: {
        _id: { $ifNull: ['$category', 'General'] },
        totalTasks: { $sum: 1 },
        completedTasks: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
        pendingTasks: { $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] } },
        inProgressTasks: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
      } },
      { $sort: { totalTasks: -1, _id: 1 } },
    ]),
    Task.find({ user: owner }).sort({ createdAt: -1 }).limit(5).select('title description priority status category dueDate createdAt updatedAt').lean(),
    Task.find({ user: owner, status: { $ne: 'Completed' }, dueDate: { $gte: todayStart } }).sort({ dueDate: 1 }).limit(6).select('title description priority status category dueDate createdAt updatedAt').lean(),
  ])

  const totals = summaryRows[0] || { totalTasks: 0, completedTasks: 0, pendingTasks: 0, inProgressTasks: 0, overdueTasks: 0 }
  const dailyMap = new Map(dailyRows.map((row) => [row._id, row.completedTasks]))
  const dailyCompletedTasks = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(firstDay.getTime() + index * dayMs)
    const key = isoDate(date)
    return { date: key, completedTasks: dailyMap.get(key) || 0 }
  })

  const createdMap = new Map(createdWeekRows.map((row) => [row._id.year + '-' + String(row._id.week).padStart(2, '0'), row.createdTasks]))
  const completedMap = new Map(completedWeekRows.map((row) => [row._id.year + '-' + String(row._id.week).padStart(2, '0'), row.completedTasks]))
  const weeklyProductivity = Array.from({ length: 8 }, (_, index) => {
    const start = new Date(firstWeek.getTime() + index * 7 * dayMs)
    const key = isoWeekKey(start)
    return {
      weekStart: isoDate(start),
      label: new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(start),
      createdTasks: createdMap.get(key) || 0,
      completedTasks: completedMap.get(key) || 0,
    }
  })

  const statusDistribution = [
    { status: 'Completed', count: totals.completedTasks },
    { status: 'In Progress', count: totals.inProgressTasks },
    { status: 'Pending', count: totals.pendingTasks },
  ]
  const completionPercentage = totals.totalTasks ? Math.round((totals.completedTasks / totals.totalTasks) * 1000) / 10 : 0
  return {
    summary: { ...totals, completionPercentage },
    dailyCompletedTasks,
    weeklyProductivity,
    statusDistribution,
    categoryDistribution: categories.map((row) => ({
      category: row._id || 'General',
      totalTasks: row.totalTasks,
      completedTasks: row.completedTasks,
      pendingTasks: row.pendingTasks,
      inProgressTasks: row.inProgressTasks,
    })),
    recentTasks: recentRows.map(safeTask),
    upcomingDeadlines: upcomingRows.map(safeTask),
  }
}

import mongoose from 'mongoose'

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    status: { type: String, enum: ['Pending', 'In Progress', 'Completed'], default: 'Pending' },
    category: { type: String, trim: true, maxlength: 60, default: 'General' },
    dueDate: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, versionKey: false },
)

taskSchema.index({ user: 1, status: 1, dueDate: 1 })
taskSchema.index({ user: 1, status: 1, completedAt: 1 })
taskSchema.index({ user: 1, createdAt: -1 })

export const Task = mongoose.model('Task', taskSchema)

import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { createTask, deleteTask, getTask, listTasks, replaceTask } from '../controllers/taskController.js'
const router = Router()
router.use(authenticate)
router.route('/').post(createTask).get(listTasks)
router.route('/:id').get(getTask).put(replaceTask).delete(deleteTask)
export default router

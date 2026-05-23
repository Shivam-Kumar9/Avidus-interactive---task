import Task from '../models/Task.js';
import { logActivity } from '../utils/logger.js';

// @desc    Create a task
// @route   POST /api/tasks
// @access  Private
export const createTask = async (req, res) => {
  try {
    const { title, description, priority, status } = req.body;

    const task = await Task.create({
      title,
      description,
      priority,
      status,
      user: req.user._id,
    });

    // Log activity
    await logActivity(
      req.user._id,
      'Task Creation',
      `User ${req.user.username} created task: "${title}"`
    );

    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};  

// @desc    Get user's own tasks
// @route   GET /api/tasks
// @access  Private
export const getMyTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a task (Only own tasks)
// @route   PUT /api/tasks/:id
// @access  Private
export const updateTask = async (req, res) => {
  try {
    const { title, description, priority, status } = req.body;
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Verify task ownership
    if (task.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this task' });
    }

    task.title = title || task.title;
    task.description = description !== undefined ? description : task.description;
    task.priority = priority || task.priority;
    task.status = status || task.status;

    const updatedTask = await task.save();

    // Log activity
    await logActivity(
      req.user._id,
      'Task Update',
      `User ${req.user.username} updated task: "${task.title}" (Status: ${task.status})`
    );

    res.json(updatedTask);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a task (Own tasks, or Admins can delete ANY task)
// @route   DELETE /api/tasks/:id
// @access  Private
export const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const isOwner = task.user.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'Admin';

    // Verify ownership or admin privileges
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to delete this task' });
    }

    await Task.findByIdAndDelete(req.params.id);

    // Log activity
    await logActivity(
      req.user._id,
      'Task Deletion',
      `User (${req.user.username}) deleted task: "${task.title}" (Owner: ${isOwner ? 'Self' : 'Other'})`
    );

    res.json({ message: 'Task successfully deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

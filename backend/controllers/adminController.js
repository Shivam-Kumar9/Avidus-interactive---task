import User from '../models/User.js';
import Task from '../models/Task.js';
import ActivityLog from '../models/ActivityLog.js';
import { logActivity } from '../utils/logger.js';

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private/Admin
export const getUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update user status
// @route   PUT /api/admin/users/:id/status
// @access  Private/Admin
export const updateUserStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const targetUserId = req.params.id;

    // Prevent deactivating oneself
    if (req.user._id.toString() === targetUserId) {
      return res.status(400).json({ message: 'You cannot deactivate your own admin account.' });
    }

    const user = await User.findById(targetUserId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.status = status;
    await user.save();

    // Log this status change
    await logActivity(
      req.user._id,
      'User Status Update',
      `Admin (${req.user.username}) updated status of ${user.username} to ${status}`
    );

    res.json({ message: `User status successfully updated to ${status}`, user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
export const deleteUser = async (req, res) => {
  try {
    const targetUserId = req.params.id;

    // Prevent deleting oneself
    if (req.user._id.toString() === targetUserId) {
      return res.status(400).json({ message: 'You cannot delete your own admin account.' });
    }

    const user = await User.findById(targetUserId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Delete all tasks associated with this user
    await Task.deleteMany({ user: targetUserId });
    
    // Delete user
    await User.findByIdAndDelete(targetUserId);

    // Log de-registration
    await logActivity(
      req.user._id,
      'User Deletion',
      `Admin (${req.user.username}) deleted user ${user.username} (and all their tasks)`
    );

    res.json({ message: `User ${user.username} and their tasks have been permanently deleted` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all tasks created by all users
// @route   GET /api/admin/tasks
// @access  Private/Admin
export const getAllTasks = async (req, res) => {
  try {
    const tasks = await Task.find({})
      .populate('user', 'username email')
      .sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all activity logs
// @route   GET /api/admin/logs
// @access  Private/Admin
export const getActivityLogs = async (req, res) => {
  try {
    const logs = await ActivityLog.find({})
      .populate('user', 'username email role')
      .sort({ timestamp: -1 });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

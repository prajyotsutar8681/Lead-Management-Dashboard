const mongoose = require('mongoose');
const Task = require('../models/Task');
const User = require('../models/User');
const Lead = require('../models/Lead');
const { normalizeRole } = require('../middleware/authMiddleware');

/**
 * @desc    Get tasks (all tasks for Owner; assignedTo or assignedBy for Employee/Manager)
 * @route   GET /api/tasks
 */
const getTasks = async (req, res, next) => {
  try {
    const role = normalizeRole(req.user?.role);
    const filter =
      role === 'Owner'
        ? {}
        : {
            $or: [{ assignedTo: req.user._id }, { assignedBy: req.user._id }],
          };

    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name email employeeId designation department role')
      .populate('assignedBy', 'name email role')
      .sort({ createdAt: -1 });

    res.status(200).json(tasks);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get existing employees available for task assignment
 * @route   GET /api/tasks/employees
 */
const getAssignableEmployees = async (req, res, next) => {
  try {
    const users = await User.find({ status: { $ne: 'Inactive' } })
      .select('name email employeeId designation department role')
      .sort({ name: 1 });

    const employees = users.filter((u) => normalizeRole(u.role) !== 'Owner');
    res.status(200).json(employees);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Assign a new project-related task to an existing employee
 * @route   POST /api/tasks
 */
const createTask = async (req, res, next) => {
  try {
    const {
      title,
      projectName,
      clientLead,
      assignedTo,
      givenDate,
      deadline,
      adminNote,
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: 'Task title is required' });
    }

    if (!assignedTo || !mongoose.Types.ObjectId.isValid(assignedTo)) {
      return res.status(400).json({ message: 'Please select an existing employee' });
    }

    const employee = await User.findById(assignedTo);
    if (!employee) {
      return res.status(404).json({ message: 'Selected employee not found' });
    }

    if (!givenDate || !deadline) {
      return res
        .status(400)
        .json({ message: 'Given date and task deadline are required' });
    }

    const parsedGiven = new Date(givenDate);
    const parsedDeadline = new Date(deadline);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    parsedGiven.setHours(0, 0, 0, 0);
    parsedDeadline.setHours(0, 0, 0, 0);

    if (
      Number.isNaN(parsedGiven.getTime()) ||
      Number.isNaN(parsedDeadline.getTime())
    ) {
      return res.status(400).json({ message: 'Invalid date format' });
    }

    if (parsedDeadline < today) {
      return res
        .status(400)
        .json({ message: 'Task deadline cannot be in the past' });
    }

    if (parsedDeadline < parsedGiven) {
      return res.status(400).json({
        message: 'Task deadline cannot be earlier than the given date',
      });
    }

    const task = await Task.create({
      title: String(title).trim(),
      projectName: String(projectName || '').trim(),
      clientLead:
        clientLead && mongoose.Types.ObjectId.isValid(clientLead)
          ? clientLead
          : null,
      assignedTo: employee._id,
      assignedBy: req.user._id,
      givenDate: new Date(givenDate),
      deadline: new Date(deadline),
      adminNote: String(adminNote || '').trim(),
    });

    if (clientLead && mongoose.Types.ObjectId.isValid(clientLead)) {
      await Lead.findByIdAndUpdate(clientLead, { assignedTo: employee._id });
    }

    const populated = await Task.findById(task._id)
      .populate('assignedTo', 'name email employeeId designation department role')
      .populate('assignedBy', 'name email role');

    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Employee submits progress percentage and note for a task
 * @route   PUT /api/tasks/:id/progress
 */
const submitTaskProgress = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid task ID' });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const role = normalizeRole(req.user?.role);
    const isAssignee = String(task.assignedTo) === String(req.user._id);
    if (!isAssignee && role !== 'Owner') {
      return res.status(403).json({
        message: 'You can only update progress on tasks assigned to you',
      });
    }

    const rawProgress = Number(req.body.progress);
    if (Number.isNaN(rawProgress) || rawProgress < 0 || rawProgress > 100) {
      return res
        .status(400)
        .json({ message: 'Progress must be between 0 and 100' });
    }

    const progress = Math.round(rawProgress);
    task.progress = progress;
    task.status =
      progress === 100
        ? 'Completed'
        : progress > 0
          ? 'In Progress'
          : 'Pending';

    if (req.body.employeeNote !== undefined) {
      task.employeeNote = String(req.body.employeeNote).trim();
    }
    task.submittedAt = new Date();

    await task.save();

    const populated = await Task.findById(task._id)
      .populate('assignedTo', 'name email employeeId designation department role')
      .populate('assignedBy', 'name email role');

    res.status(200).json(populated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a task (Owner or task creator)
 * @route   DELETE /api/tasks/:id
 */
const deleteTask = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid task ID' });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const role = normalizeRole(req.user?.role);
    const isCreator = String(task.assignedBy) === String(req.user._id);
    if (role !== 'Owner' && !isCreator) {
      return res.status(403).json({
        message: 'Only Admin or the task creator can delete this task',
      });
    }

    await Task.findByIdAndDelete(req.params.id);

    res.status(200).json({ message: 'Task deleted', id: req.params.id });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTasks,
  getAssignableEmployees,
  createTask,
  submitTaskProgress,
  deleteTask,
};

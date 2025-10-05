const Task = require('../models/Task');

const getTasks = async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { assignedTo: req.user._id };
    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createTask = async (req, res) => {
  try {
    const { title, description, status, priority, dueDate, assignedTo } = req.body;
    
    // Check for duplicate task with same title and assignee
    const existingTask = await Task.findOne({
      title: title,
      assignedTo: assignedTo || req.user._id,
      status: { $ne: 'completed' } // Only check non-completed tasks
    });

    if (existingTask) {
      return res.status(400).json({
        message: 'A task with this title already exists for the assigned user'
      });
    }

    const task = await Task.create({
      title,
      description,
      status,
      priority,
      dueDate,
      assignedTo: assignedTo || req.user._id,
      createdBy: req.user._id
    });
    
    const populatedTask = await Task.findById(task._id)
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email');
    
    res.status(201).json(populatedTask);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const task = await Task.findById(id);
    
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Check if user can update this task
    if (req.user.role !== 'admin' && task.assignedTo.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const updatedTask = await Task.findByIdAndUpdate(id, req.body, { new: true })
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email');
    
    res.json(updatedTask);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    const task = await Task.findById(id);
    
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Only admin or task creator can delete
    if (req.user.role !== 'admin' && task.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await Task.findByIdAndDelete(id);
    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const generateReport = async (req, res) => {
  try {
    // Double check authorization header
    const authHeader = req.header('Authorization');
    if (!authHeader) {
      return res.status(401).json({ 
        message: 'No token provided',
        detail: 'Please ensure you are logged in and try again'
      });
    }

    // Verify user exists and is admin
    if (!req.user) {
      return res.status(401).json({ 
        message: 'Authentication failed',
        detail: 'User session not found'
      });
    }

    if (req.user.role !== 'admin') {
      return res.status(403).json({ 
        message: 'Not authorized',
        detail: 'Admin privileges required for this operation'
      });
    }

    const { format = 'json', status, startDate, endDate } = req.query;
    
    // Build query
    let query = {};
    if (status) query.status = status;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    // Get tasks with populated fields
    const tasks = await Task.find(query)
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    if (format === 'csv') {
      // Generate CSV
      const csvRows = [];
      // Add headers
      csvRows.push(['Title', 'Description', 'Status', 'Priority', 'Due Date', 'Assigned To', 'Created By', 'Created At']);
      
      // Add data rows
      tasks.forEach(task => {
        csvRows.push([
          task.title,
          task.description,
          task.status,
          task.priority,
          task.dueDate ? new Date(task.dueDate).toISOString() : '',
          task.assignedTo ? task.assignedTo.name : '',
          task.createdBy ? task.createdBy.name : '',
          new Date(task.createdAt).toISOString()
        ]);
      });

      // Convert to CSV string
      const csv = csvRows.map(row => row.join(',')).join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=tasks-report.csv');
      return res.send(csv);
    }

    res.json({
      total: tasks.length,
      tasks,
      summary: {
        totalTasks: tasks.length,
        byStatus: {
          completed: tasks.filter(t => t.status === 'completed').length,
          'in-progress': tasks.filter(t => t.status === 'in-progress').length,
          pending: tasks.filter(t => t.status === 'pending').length
        }
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getTasks, createTask, updateTask, deleteTask, generateReport };
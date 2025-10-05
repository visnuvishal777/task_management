import React, { useState, useEffect } from 'react';
import API from '../utils/api';

const TaskForm = ({ task, onSave, onCancel, users = [] }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'pending',
    priority: 'medium',
    dueDate: '',
    dueTime: '12:00',
    assignedTo: ''
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (task) {
      const dueDateTime = task.dueDate ? new Date(task.dueDate) : null;
      setFormData({
        title: task.title || '',
        description: task.description || '',
        status: task.status || 'pending',
        priority: task.priority || 'medium',
        dueDate: dueDateTime ? dueDateTime.toISOString().split('T')[0] : '',
        dueTime: dueDateTime ? dueDateTime.toTimeString().slice(0, 5) : '12:00',
        assignedTo: task.assignedTo?._id || ''
      });
    }
  }, [task]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }
    
    if (formData.dueDate) {
      const dueDateTime = new Date(formData.dueDate + 'T' + formData.dueTime);
      if (isNaN(dueDateTime.getTime())) {
        newErrors.dueDate = 'Invalid date/time';
      } else if (dueDateTime < new Date()) {
        newErrors.dueDate = 'Due date cannot be in the past';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    
    if (!validateForm()) {
      return;
    }
    
    setIsSubmitting(true);
    try {
      const taskData = { ...formData };
      if (taskData.dueDate) {
        // Combine date and time
        const dateTime = new Date(taskData.dueDate + 'T' + taskData.dueTime);
        taskData.dueDate = dateTime.toISOString();
      }
      // Remove dueTime as it's now combined with dueDate
      delete taskData.dueTime;

      if (task) {
        await API.put(`/tasks/${task._id}`, taskData);
        setSuccessMessage('Task updated successfully!');
      } else {
        await API.post('/tasks', taskData);
        setSuccessMessage('Task created successfully!');
      }
      
      // Show success message for 2 seconds before closing
      setTimeout(() => {
        setSuccessMessage('');
        onSave();
      }, 2000);
    } catch (error) {
      console.error('Error saving task:', error);
      if (error.response?.status === 400 && error.response?.data?.message?.includes('already exists')) {
        setSubmitError('A task with this title already exists. Please use a different title or complete the existing task first.');
      } else {
        setSubmitError(error.response?.data?.message || 'Failed to save task. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="task-form">
      <h3>{task ? 'Edit Task' : 'Add New Task'}</h3>
      {submitError && (
        <div className="alert alert-error">
          {submitError}
        </div>
      )}
      {successMessage && (
        <div className="alert alert-success">
          {successMessage}
        </div>
      )}
      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label>Title</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              className={errors.title ? 'error' : ''}
            />
            {errors.title && <span className="error-message">{errors.title}</span>}
          </div>
          <div className="form-group">
            <label>Status</label>
            <select name="status" value={formData.status} onChange={handleChange}>
              <option value="pending">Pending</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div className="form-group">
            <label>Priority</label>
            <select name="priority" value={formData.priority} onChange={handleChange}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div className="form-group">
            <label>Due Date and Time</label>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input
                type="date"
                name="dueDate"
                value={formData.dueDate}
                onChange={handleChange}
                className={errors.dueDate ? 'error' : ''}
                style={{ flex: '1' }}
              />
              <input
                type="time"
                name="dueTime"
                value={formData.dueTime}
                onChange={handleChange}
                className={errors.dueDate ? 'error' : ''}
                style={{ flex: '1' }}
              />
              {errors.dueDate && <span className="error-message">{errors.dueDate}</span>}
            </div>
          </div>
        </div>

        {users.length > 0 && (
          <div className="form-group">
            <label>Assign To</label>
            <select name="assignedTo" value={formData.assignedTo} onChange={handleChange}>
              <option value="">Select User</option>
              {users.map(user => (
                <option key={user._id} value={user._id}>
                  {user.name} ({user.email})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="form-group">
          <label>Description</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows="3"
          />
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-success" disabled={isSubmitting}>
            {isSubmitting ? (
              <span>
                <i className="loading-spinner"></i>
                {task ? 'Updating...' : 'Creating...'}
              </span>
            ) : (
              task ? 'Update Task' : 'Create Task'
            )}
          </button>
          <button type="button" className="btn" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default TaskForm;
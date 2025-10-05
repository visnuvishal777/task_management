import React from 'react';

const TaskList = ({ tasks, onEdit, onDelete, showAssignedTo = false }) => {
  const formatDate = (dateString) => {
    if (!dateString) return 'No due date';
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusClass = (status) => {
    return `task-status status-${status}`;
  };

  const getPriorityClass = (priority) => {
    return `priority-${priority}`;
  };

  if (tasks.length === 0) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>
        No tasks found
      </div>
    );
  }

  return (
    <div className="tasks-list">
      {tasks.map(task => (
        <div key={task._id} className="task-item">
          <div className="task-info">
            <h4>{task.title}</h4>
            {task.description && <p>{task.description}</p>}
            <p>
              <span className={getStatusClass(task.status)}>
                {task.status}
              </span>
              {' | '}
              <span className={getPriorityClass(task.priority)}>
                Priority: {task.priority}
              </span>
            </p>
            <p>Due: {formatDate(task.dueDate)}</p>
            {showAssignedTo && task.assignedTo && (
              <p>Assigned to: {task.assignedTo.name}</p>
            )}
            {task.createdBy && (
              <p>Created by: {task.createdBy.name}</p>
            )}
            <p style={{ fontSize: '12px', color: '#999' }}>
              Created: {new Date(task.createdAt).toLocaleString()}
            </p>
          </div>
          <div className="task-actions">
            <button className="edit-btn" onClick={() => onEdit(task)}>
              Edit
            </button>
            <button className="delete-btn" onClick={() => onDelete(task._id)}>
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default TaskList;
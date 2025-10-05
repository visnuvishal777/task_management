import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import TaskForm from './TaskForm';
import TaskList from './TaskList';
import API from '../utils/api';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('tasks');
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reportParams, setReportParams] = useState({
    format: 'json',
    status: '',
    startDate: '',
    endDate: ''
  });

  useEffect(() => {
    fetchTasks();
    fetchUsers();
  }, []);

  const fetchTasks = async () => {
    try {
      const response = await API.get('/tasks');
      setTasks(response.data);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await API.get('/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const handleTaskSave = () => {
    setShowTaskForm(false);
    setEditingTask(null);
    fetchTasks();
  };

  const handleTaskEdit = (task) => {
    setEditingTask(task);
    setShowTaskForm(true);
  };

  const handleTaskDelete = async (taskId) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        await API.delete(`/tasks/${taskId}`);
        fetchTasks();
      } catch (error) {
        console.error('Error deleting task:', error);
      }
    }
  };

  const handleUserDelete = async (userId) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        await API.delete(`/users/${userId}`);
        fetchUsers();
      } catch (error) {
        console.error('Error deleting user:', error);
      }
    }
  };

  const getTaskStats = () => {
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'completed').length;
    const inProgress = tasks.filter(t => t.status === 'in-progress').length;
    const pending = tasks.filter(t => t.status === 'pending').length;

    return { total, completed, inProgress, pending };
  };

  const getUserStats = () => {
    const total = users.length;
    const admins = users.filter(u => u.role === 'admin').length;
    const regularUsers = total - admins;

    return { total, admins, regularUsers };
  };

  const stats = getTaskStats();
  const userStats = getUserStats();

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Admin Dashboard - Welcome, {user.name}</h1>
        <button className="logout-btn" onClick={logout}>
          Logout
        </button>
      </div>

      <div className="stats">
        <div className="stat-card">
          <h3>{stats.total}</h3>
          <p>Total Tasks</p>
        </div>
        <div className="stat-card">
          <h3>{stats.pending}</h3>
          <p>Pending Tasks</p>
        </div>
        <div className="stat-card">
          <h3>{stats.inProgress}</h3>
          <p>In Progress</p>
        </div>
        <div className="stat-card">
          <h3>{stats.completed}</h3>
          <p>Completed</p>
        </div>
        <div className="stat-card">
          <h3>{userStats.total}</h3>
          <p>Total Users</p>
        </div>
        <div className="stat-card">
          <h3>{userStats.admins}</h3>
          <p>Admins</p>
        </div>
      </div>

      <div className="admin-tabs">
        <button 
          className={`tab-btn ${activeTab === 'tasks' ? 'active' : ''}`}
          onClick={() => setActiveTab('tasks')}
        >
          Tasks Management
        </button>
        <button 
          className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          Users Management
        </button>
      </div>

      {activeTab === 'tasks' && (
        <div className="tasks-section">
          <div className="tasks-header">
            <h2>All Tasks</h2>
            <div className="task-actions">
              <div className="report-controls">
                <select 
                  value={reportParams.format}
                  onChange={(e) => setReportParams({...reportParams, format: e.target.value})}
                >
                  <option value="json">JSON</option>
                  <option value="csv">CSV</option>
                </select>
                <select
                  value={reportParams.status}
                  onChange={(e) => setReportParams({...reportParams, status: e.target.value})}
                >
                  <option value="">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
                <input
                  type="date"
                  value={reportParams.startDate}
                  onChange={(e) => setReportParams({...reportParams, startDate: e.target.value})}
                  placeholder="Start Date"
                />
                <input
                  type="date"
                  value={reportParams.endDate}
                  onChange={(e) => setReportParams({...reportParams, endDate: e.target.value})}
                  placeholder="End Date"
                />
                <button 
                  className="download-report-btn"
                  onClick={async () => {
                    try {
                      const token = localStorage.getItem('token');
                      if (!token) {
                        alert('Please log in again to download the report');
                        logout();
                        return;
                      }

                      const queryString = new URLSearchParams(reportParams).toString();
                      const response = await fetch(`${API.defaults.baseURL}/tasks/report?${queryString}`, {
                        headers: {
                          'Authorization': `Bearer ${token}`
                        }
                      });

                      if (!response.ok) {
                        const error = await response.json();
                        throw new Error(error.message || 'Failed to download report');
                      }

                      // Handle different formats
                      if (reportParams.format === 'csv') {
                        const blob = await response.blob();
                        const url = window.URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = 'tasks-report.csv';
                        document.body.appendChild(a);
                        a.click();
                        window.URL.revokeObjectURL(url);
                        document.body.removeChild(a);
                      } else {
                        const data = await response.json();
                        // For JSON format, open in new tab
                        const jsonStr = JSON.stringify(data, null, 2);
                        const blob = new Blob([jsonStr], { type: 'application/json' });
                        const url = window.URL.createObjectURL(blob);
                        window.open(url, '_blank');
                        window.URL.revokeObjectURL(url);
                      }
                    } catch (error) {
                      console.error('Report download error:', error);
                      alert(error.message || 'Failed to download report. Please try logging in again.');
                      if (error.message.includes('token')) {
                        logout();
                      }
                    }
                  }}
                >
                  Download Report
                </button>
              </div>
              <button 
                className="add-task-btn"
                onClick={() => {
                  setEditingTask(null);
                  setShowTaskForm(true);
                }}
              >
                Add Task
              </button>
            </div>
          </div>

          {showTaskForm && (
            <TaskForm
              task={editingTask}
              users={users}
              onSave={handleTaskSave}
              onCancel={() => {
                setShowTaskForm(false);
                setEditingTask(null);
              }}
            />
          )}

          <TaskList
            tasks={tasks}
            onEdit={handleTaskEdit}
            onDelete={handleTaskDelete}
            showAssignedTo={true}
          />
        </div>
      )}

      {activeTab === 'users' && (
        <div className="tasks-section">
          <div className="tasks-header">
            <h2>Users Management</h2>
          </div>

          <div className="users-grid">
            {users.map(u => (
              <div key={u._id} className="user-card">
                <h4>{u.name}</h4>
                <p>{u.email}</p>
                <span className={`user-role role-${u.role}`}>
                  {u.role}
                </span>
                <p style={{ fontSize: '12px', color: '#999' }}>
                  Joined: {new Date(u.createdAt).toLocaleDateString()}
                </p>
                <div className="user-actions">
                  <button 
                    className="delete-btn"
                    onClick={() => handleUserDelete(u._id)}
                    disabled={u._id === user._id}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
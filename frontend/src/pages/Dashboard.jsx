import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Plus, CheckCircle, Clock, Circle, LayoutDashboard, Trash2, Edit, Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import api from '../api';
import './Dashboard.css';

export default function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [formData, setFormData] = useState({ title: '', description: '', status: 'todo', priority: 'medium', dueDate: '' });
  
  // Admin State
  const [currentTab, setCurrentTab] = useState('tasks');
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminStats, setAdminStats] = useState(null);

  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const fetchData = async () => {
    try {
      const [userRes, tasksRes] = await Promise.all([
        api.get('/auth/me'),
        api.get('/tasks?limit=50')
      ]);
      setUser(userRes.data.data.user);
      setTasks(tasksRes.data.data);
    } catch (err) {
      if (err.response?.status === 401) {
        navigate('/login');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [navigate]);

  useEffect(() => {
    if (currentTab === 'admin' && user?.role === 'admin') {
      fetchAdminData();
    }
  }, [currentTab, user]);

  const fetchAdminData = async () => {
    try {
      const [statsRes, usersRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users')
      ]);
      setAdminStats(statsRes.data.data);
      setAdminUsers(usersRes.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user and all their tasks?')) return;
    try {
      await api.delete(`/admin/users/${userId}`);
      fetchAdminData();
    } catch(err) {
      alert('Failed to delete user');
    }
  };

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      console.error(e);
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      navigate('/login');
    }
  };

  const openModal = (task = null) => {
    if (task) {
      setEditingTask(task);
      setFormData({
        title: task.title,
        description: task.description || '',
        status: task.status,
        priority: task.priority,
        dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : ''
      });
    } else {
      setEditingTask(null);
      setFormData({ title: '', description: '', status: 'todo', priority: 'medium', dueDate: '' });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingTask(null);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...formData };
      if (!payload.dueDate) {
        delete payload.dueDate; // Don't send empty string
      } else {
        // Set the due date to the end of the selected day so it passes backend future validation
        payload.dueDate = payload.dueDate + 'T23:59:59.999Z';
      }
      
      if (editingTask) {
        await api.put(`/tasks/${editingTask._id}`, payload);
      } else {
        await api.post('/tasks', payload);
      }
      closeModal();
      fetchData();
    } catch (err) {
      const apiError = err.response?.data;
      if (apiError?.errors && apiError.errors.length > 0) {
        alert('Validation Error: ' + apiError.errors.map(e => e.message).join('\n'));
      } else {
        alert(apiError?.message || 'Failed to save task');
      }
    }
  };

  const handleDeleteTask = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      fetchData();
    } catch (err) {
      alert('Failed to delete task');
    }
  };

  const handleStatusToggle = async (e, task) => {
    e.stopPropagation();
    const newStatus = task.status === 'done' ? 'todo' : 'done';
    try {
      await api.patch(`/tasks/${task._id}`, { status: newStatus });
      fetchData();
    } catch (err) {
      alert('Failed to update status');
    }
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'done': return <CheckCircle size={18} className="status-icon done" />;
      case 'in_progress': return <Clock size={18} className="status-icon progress" />;
      default: return <Circle size={18} className="status-icon todo" />;
    }
  };

  if (isLoading) {
    return <div className="loading-screen">Loading your workspace...</div>;
  }

  return (
    <div className="dashboard-container">
      <aside className="sidebar glass-panel">
        <div className="sidebar-header">
          <LayoutDashboard size={24} color="var(--primary)" />
          <h2>PrimeTrade</h2>
        </div>
        
        <div className="user-profile">
          <div className="avatar">{user?.name?.charAt(0)}</div>
          <div className="user-info">
            <span className="user-name">{user?.name}</span>
            <span className="user-role">{user?.role}</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <button className={`nav-item ${currentTab === 'tasks' ? 'active' : ''}`} onClick={() => setCurrentTab('tasks')}>My Tasks</button>
          {user?.role === 'admin' && (
            <button className={`nav-item ${currentTab === 'admin' ? 'active' : ''}`} onClick={() => setCurrentTab('admin')}>Admin Panel</button>
          )}
        </nav>

        <div className="sidebar-footer">
          <button className="btn btn-secondary logout-btn" onClick={handleLogout}>
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="content-header">
          <div>
            <h1>{currentTab === 'tasks' ? 'Task Dashboard' : 'Admin Control Panel'}</h1>
            <p>{currentTab === 'tasks' ? 'Manage and track your daily activities' : 'Manage platform users and view statistics'}</p>
          </div>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <button className="theme-toggle-btn" onClick={toggleTheme}>
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            {currentTab === 'tasks' && (
              <button className="btn btn-primary" onClick={() => openModal()}>
                <Plus size={20} />
                New Task
              </button>
            )}
          </div>
        </header>

        {currentTab === 'tasks' ? (
          <div className="tasks-grid">
            {tasks.length === 0 ? (
              <div className="empty-state glass-panel">
                <p>You don't have any tasks yet. Create one to get started!</p>
              </div>
            ) : (
              tasks.map(task => (
                <div key={task._id} className="task-card glass-panel" onClick={() => openModal(task)}>
                  <div className="task-header">
                    <span className={`priority-badge ${task.priority}`}>{task.priority}</span>
                    <div className="task-actions">
                      <button className="icon-btn" onClick={(e) => handleStatusToggle(e, task)}>
                        {getStatusIcon(task.status)}
                      </button>
                      <button className="icon-btn delete" onClick={(e) => handleDeleteTask(e, task._id)}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <h3 style={{ textDecoration: task.status === 'done' ? 'line-through' : 'none', color: task.status === 'done' ? 'var(--text-muted)' : 'inherit' }}>
                    {task.title}
                  </h3>
                  {task.description && <p className="task-desc">{task.description}</p>}
                  <div className="task-footer">
                    <span className="task-date">
                      {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'}
                    </span>
                    <span className="task-status">{task.status.replace('_', ' ')}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="admin-view">
            {adminStats && (
              <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
                <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center' }}>
                  <h3 style={{ fontSize: '2rem', color: 'var(--primary)' }}>{adminStats.users?.total || 0}</h3>
                  <p style={{ color: 'var(--text-muted)' }}>Total Users</p>
                </div>
                <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center' }}>
                  <h3 style={{ fontSize: '2rem', color: 'var(--primary)' }}>{adminStats.users?.active || 0}</h3>
                  <p style={{ color: 'var(--text-muted)' }}>Active Users</p>
                </div>
                <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center' }}>
                  <h3 style={{ fontSize: '2rem', color: 'var(--primary)' }}>{adminStats.tasks?.total || 0}</h3>
                  <p style={{ color: 'var(--text-muted)' }}>Total Tasks</p>
                </div>
                <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center' }}>
                  <h3 style={{ fontSize: '2rem', color: 'var(--primary)' }}>{adminStats.tasks?.byStatus?.done || 0}</h3>
                  <p style={{ color: 'var(--text-muted)' }}>Tasks Completed</p>
                </div>
              </div>
            )}

            <div className="glass-panel" style={{ padding: '1.5rem', overflowX: 'auto' }}>
              <h2 style={{ marginBottom: '1rem' }}>User Management</h2>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <th style={{ padding: '1rem' }}>Name</th>
                    <th style={{ padding: '1rem' }}>Email</th>
                    <th style={{ padding: '1rem' }}>Role</th>
                    <th style={{ padding: '1rem' }}>Status</th>
                    <th style={{ padding: '1rem' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(adminUsers || []).map(u => (
                    <tr key={u._id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                      <td style={{ padding: '1rem' }}>{u.name}</td>
                      <td style={{ padding: '1rem' }}>{u.email}</td>
                      <td style={{ padding: '1rem' }}><span className="priority-badge medium">{u.role}</span></td>
                      <td style={{ padding: '1rem' }}><span style={{ color: u.isActive ? 'var(--success)' : 'var(--danger)' }}>{u.isActive ? 'Active' : 'Inactive'}</span></td>
                      <td style={{ padding: '1rem' }}>
                        {u._id !== user._id && (
                          <button className="icon-btn delete" onClick={() => handleDeleteUser(u._id)}>
                            <Trash2 size={16} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Task Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content glass-panel" onClick={(e) => e.stopPropagation()}>
            <h2>{editingTask ? 'Edit Task' : 'Create New Task'}</h2>
            <form onSubmit={handleSaveTask}>
              <div className="input-group">
                <label>Title</label>
                <input 
                  type="text" 
                  className="input-control" 
                  value={formData.title} 
                  onChange={(e) => setFormData({...formData, title: e.target.value})} 
                  required 
                  maxLength={200}
                />
              </div>
              
              <div className="input-group">
                <label>Description</label>
                <textarea 
                  className="input-control" 
                  value={formData.description} 
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  rows={3}
                  maxLength={2000}
                />
              </div>

              <div className="form-row">
                <div className="input-group">
                  <label>Status</label>
                  <select className="input-control" value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})}>
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                </div>
                
                <div className="input-group">
                  <label>Priority</label>
                  <select className="input-control" value={formData.priority} onChange={(e) => setFormData({...formData, priority: e.target.value})}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div className="input-group">
                <label>Due Date</label>
                <input 
                  type="date" 
                  className="input-control" 
                  value={formData.dueDate} 
                  onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  {editingTask ? 'Update Task' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

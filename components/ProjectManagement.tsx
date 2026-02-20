import React, { useState } from 'react';
import { Project, Employee, ProjectStatus, ProjectTask, ProjectMember, TimeLog, Language } from '../types';
import { getTodayYYYYMMDD } from '../utils/helpers';

interface ProjectManagementProps {
  projects: Project[];
  employees: Employee[];
  onUpdateProjects: (projects: Project[]) => void;
  timeLogs: TimeLog[];
  onUpdateTimeLogs: (logs: TimeLog[]) => void;
  language: Language;
  isAdmin: boolean;
  currentUserId: string | null;
}

const ProjectManagement: React.FC<ProjectManagementProps> = ({
  projects,
  employees,
  onUpdateProjects,
  timeLogs,
  onUpdateTimeLogs,
  language,
  isAdmin,
  currentUserId
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showLogModal, setShowLogModal] = useState(false);

  // Form states
  const [newProject, setNewProject] = useState<Partial<Project>>({
    name: '',
    description: '',
    status: 'Planning',
    startDate: getTodayYYYYMMDD(),
    members: [],
    tasks: []
  });

  const [newTask, setNewTask] = useState<Partial<ProjectTask>>({
    title: '',
    description: '',
    status: 'To Do',
    assignedTo: '',
    dueDate: getTodayYYYYMMDD()
  });

  const [newLog, setNewLog] = useState<Partial<TimeLog>>({
    hours: 0,
    description: '',
    date: getTodayYYYYMMDD()
  });

  const handleAddProject = () => {
    if (!newProject.name || !newProject.managerId) return;
    const project: Project = {
      id: `PRJ-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
      name: newProject.name!,
      description: newProject.description || '',
      status: (newProject.status as ProjectStatus) || 'Planning',
      startDate: newProject.startDate || getTodayYYYYMMDD(),
      managerId: newProject.managerId!,
      members: [{ employeeId: newProject.managerId!, role: 'Manager', joinedDate: getTodayYYYYMMDD() }],
      tasks: []
    };
    onUpdateProjects([...projects, project]);
    setShowAddModal(false);
    setNewProject({ name: '', description: '', status: 'Planning', startDate: getTodayYYYYMMDD() });
  };

  const handleAddTask = () => {
    if (!selectedProject || !newTask.title) return;
    const task: ProjectTask = {
      id: `TASK-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
      title: newTask.title!,
      description: newTask.description || '',
      status: 'To Do',
      assignedTo: newTask.assignedTo || '',
      dueDate: newTask.dueDate || getTodayYYYYMMDD()
    };
    const updatedProjects = projects.map(p => 
      p.id === selectedProject.id ? { ...p, tasks: [...p.tasks, task] } : p
    );
    onUpdateProjects(updatedProjects);
    setSelectedProject({ ...selectedProject, tasks: [...selectedProject.tasks, task] });
    setShowTaskModal(false);
    setNewTask({ title: '', description: '', status: 'To Do', assignedTo: '', dueDate: getTodayYYYYMMDD() });
  };

  const handleLogTime = () => {
    if (!selectedProject || !currentUserId || !newLog.hours) return;
    const log: TimeLog = {
      id: `LOG-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
      projectId: selectedProject.id,
      employeeId: currentUserId,
      date: newLog.date || getTodayYYYYMMDD(),
      hours: Number(newLog.hours),
      description: newLog.description || ''
    };
    onUpdateTimeLogs([...timeLogs, log]);
    setShowLogModal(false);
    setNewLog({ hours: 0, description: '', date: getTodayYYYYMMDD() });
  };

  const getStatusColor = (status: ProjectStatus) => {
    switch (status) {
      case 'Planning': return 'bg-slate-100 text-slate-600';
      case 'In Progress': return 'bg-blue-100 text-blue-600';
      case 'Completed': return 'bg-emerald-100 text-emerald-600';
      case 'On Hold': return 'bg-amber-100 text-amber-600';
      default: return 'bg-slate-100 text-slate-600';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quản lý Dự án</h1>
          <p className="text-slate-500">Theo dõi tiến độ và nguồn lực dự án</p>
        </div>
        {isAdmin && (
          <button 
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            Tạo dự án mới
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Project List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-bottom border-slate-100 bg-slate-50/50 flex justify-between items-center">
              <h2 className="font-semibold text-slate-700">Danh sách dự án</h2>
              <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">{projects.length} Projects</span>
            </div>
            <div className="divide-y divide-slate-100">
              {projects.map(project => (
                <div 
                  key={project.id}
                  onClick={() => setSelectedProject(project)}
                  className={`p-4 hover:bg-slate-50 cursor-pointer transition-colors flex items-center justify-between ${selectedProject?.id === project.id ? 'bg-slate-50 border-l-4 border-slate-900' : ''}`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-slate-400">#{project.id}</span>
                      <h3 className="font-bold text-slate-900">{project.name}</h3>
                    </div>
                    <p className="text-sm text-slate-500 line-clamp-1">{project.description}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${getStatusColor(project.status)}`}>
                      {project.status}
                    </span>
                    <svg className="w-5 h-5 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Project Details Sidebar */}
        <div className="space-y-6">
          {selectedProject ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6 sticky top-6">
              <div className="space-y-2">
                <div className="flex justify-between items-start">
                  <h2 className="text-xl font-bold text-slate-900">{selectedProject.name}</h2>
                  <button onClick={() => setSelectedProject(null)} className="text-slate-400 hover:text-slate-600">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
                <p className="text-sm text-slate-500">{selectedProject.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Bắt đầu</p>
                  <p className="font-mono text-sm text-slate-700">{selectedProject.startDate}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Thành viên</p>
                  <p className="font-mono text-sm text-slate-700">{selectedProject.members.length}</p>
                </div>
              </div>

              {/* Tasks Section */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wider">Công việc</h3>
                  {(isAdmin || selectedProject.managerId === currentUserId) && (
                    <button 
                      onClick={() => setShowTaskModal(true)}
                      className="text-xs text-blue-600 hover:underline font-bold"
                    >
                      + Thêm việc
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  {selectedProject.tasks.length > 0 ? (
                    selectedProject.tasks.map(task => (
                      <div key={task.id} className="p-3 border border-slate-100 rounded-lg flex items-center justify-between group">
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-slate-800">{task.title}</p>
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded ${task.status === 'Done' ? 'bg-emerald-100 text-emerald-600' : 'bg-blue-100 text-blue-600'}`}>
                              {task.status}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">Hạn: {task.dueDate}</span>
                          </div>
                        </div>
                        <div className="flex -space-x-2">
                          <div className="w-6 h-6 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-[8px] font-bold">
                            {employees.find(e => String(e.ID_NhanVien) === task.assignedTo)?.hoTen.substring(0, 1) || '?'}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 italic text-center py-4">Chưa có công việc nào</p>
                  )}
                </div>
              </div>

              {/* Time Logs Section */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wider">Ghi nhận thời gian</h3>
                  <button 
                    onClick={() => setShowLogModal(true)}
                    className="text-xs text-blue-600 hover:underline font-bold"
                  >
                    + Ghi nhận
                  </button>
                </div>
                <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2">
                  {timeLogs.filter(l => l.projectId === selectedProject.id).length > 0 ? (
                    timeLogs.filter(l => l.projectId === selectedProject.id).map(log => (
                      <div key={log.id} className="text-xs p-2 bg-slate-50 rounded border-l-2 border-slate-300">
                        <div className="flex justify-between font-bold text-slate-600 mb-1">
                          <span>{employees.find(e => String(e.ID_NhanVien) === log.employeeId)?.hoTen}</span>
                          <span className="font-mono">{log.hours}h</span>
                        </div>
                        <p className="text-slate-500 italic">{log.description}</p>
                        <p className="text-[9px] text-slate-400 mt-1">{log.date}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 italic text-center py-4">Chưa có ghi nhận nào</p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4 text-slate-300">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
              </div>
              <h3 className="font-bold text-slate-400">Chọn một dự án</h3>
              <p className="text-sm text-slate-400">Xem chi tiết công việc và thành viên</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Project Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <h2 className="text-xl font-bold mb-4">Tạo dự án mới</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Tên dự án</label>
                <input 
                  type="text" 
                  className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900 outline-none"
                  value={newProject.name}
                  onChange={e => setNewProject({...newProject, name: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Mô tả</label>
                <textarea 
                  className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900 outline-none h-24"
                  value={newProject.description}
                  onChange={e => setNewProject({...newProject, description: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Quản lý dự án</label>
                <select 
                  className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900 outline-none"
                  value={newProject.managerId}
                  onChange={e => setNewProject({...newProject, managerId: e.target.value})}
                >
                  <option value="">Chọn quản lý</option>
                  {employees.map(e => (
                    <option key={e.ID_NhanVien} value={e.ID_NhanVien}>{e.hoTen} ({e.ID_NhanVien})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Ngày bắt đầu</label>
                  <input 
                    type="date" 
                    className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900 outline-none"
                    value={newProject.startDate}
                    onChange={e => setNewProject({...newProject, startDate: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Trạng thái</label>
                  <select 
                    className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900 outline-none"
                    value={newProject.status}
                    onChange={e => setNewProject({...newProject, status: e.target.value as ProjectStatus})}
                  >
                    <option value="Planning">Planning</option>
                    <option value="In Progress">In Progress</option>
                    <option value="On Hold">On Hold</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-8">
              <button 
                onClick={() => setShowAddModal(false)}
                className="flex-1 py-2 border border-slate-200 rounded-lg font-bold text-slate-500 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button 
                onClick={handleAddProject}
                className="flex-1 py-2 bg-slate-900 text-white rounded-lg font-bold hover:bg-slate-800"
              >
                Tạo dự án
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Task Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <h2 className="text-xl font-bold mb-4">Thêm công việc mới</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Tiêu đề</label>
                <input 
                  type="text" 
                  className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900 outline-none"
                  value={newTask.title}
                  onChange={e => setNewTask({...newTask, title: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Giao cho</label>
                <select 
                  className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900 outline-none"
                  value={newTask.assignedTo}
                  onChange={e => setNewTask({...newTask, assignedTo: e.target.value})}
                >
                  <option value="">Chọn nhân viên</option>
                  {employees.map(e => (
                    <option key={e.ID_NhanVien} value={e.ID_NhanVien}>{e.hoTen}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Hạn hoàn thành</label>
                <input 
                  type="date" 
                  className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900 outline-none"
                  value={newTask.dueDate}
                  onChange={e => setNewTask({...newTask, dueDate: e.target.value})}
                />
              </div>
            </div>
            <div className="flex gap-3 mt-8">
              <button 
                onClick={() => setShowTaskModal(false)}
                className="flex-1 py-2 border border-slate-200 rounded-lg font-bold text-slate-500 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button 
                onClick={handleAddTask}
                className="flex-1 py-2 bg-slate-900 text-white rounded-lg font-bold hover:bg-slate-800"
              >
                Thêm việc
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Log Time Modal */}
      {showLogModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <h2 className="text-xl font-bold mb-4">Ghi nhận thời gian làm việc</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Dự án</label>
                <input 
                  type="text" 
                  disabled
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-500"
                  value={selectedProject?.name}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Số giờ</label>
                  <input 
                    type="number" 
                    className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900 outline-none"
                    value={newLog.hours}
                    onChange={e => setNewLog({...newLog, hours: Number(e.target.value)})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Ngày</label>
                  <input 
                    type="date" 
                    className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900 outline-none"
                    value={newLog.date}
                    onChange={e => setNewLog({...newLog, date: e.target.value})}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Nội dung công việc</label>
                <textarea 
                  className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900 outline-none h-24"
                  value={newLog.description}
                  onChange={e => setNewLog({...newLog, description: e.target.value})}
                  placeholder="Mô tả ngắn gọn công việc đã thực hiện..."
                />
              </div>
            </div>
            <div className="flex gap-3 mt-8">
              <button 
                onClick={() => setShowLogModal(false)}
                className="flex-1 py-2 border border-slate-200 rounded-lg font-bold text-slate-500 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button 
                onClick={handleLogTime}
                className="flex-1 py-2 bg-slate-900 text-white rounded-lg font-bold hover:bg-slate-800"
              >
                Ghi nhận
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectManagement;

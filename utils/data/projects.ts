import { Project, TimeLog } from '../../types';

export const initialProjects: Project[] = [
  {
    id: 'PRJ-001',
    name: 'Tối ưu hóa quy trình EQM',
    description: 'Dự án cải tiến quy trình kiểm soát thiết bị tại xưởng Sub EQM nhằm giảm thiểu thời gian chết.',
    status: 'In Progress',
    startDate: '2024-01-15',
    managerId: '3140108',
    members: [
      { employeeId: '3140108', role: 'Project Manager', joinedDate: '2024-01-15' }
    ],
    tasks: [
      {
        id: 'TASK-001',
        title: 'Khảo sát hiện trạng',
        description: 'Thu thập dữ liệu về thời gian vận hành và bảo trì thiết bị.',
        status: 'Done',
        assignedTo: '3140108',
        dueDate: '2024-01-30'
      },
      {
        id: 'TASK-002',
        title: 'Phân tích nguyên nhân',
        description: 'Sử dụng biểu đồ Pareto để xác định các lỗi phổ biến nhất.',
        status: 'In Progress',
        assignedTo: '3140108',
        dueDate: '2024-02-15'
      }
    ]
  },
  {
    id: 'PRJ-002',
    name: 'Số hóa hồ sơ nhân sự',
    description: 'Chuyển đổi toàn bộ hồ sơ giấy sang hệ thống quản lý điện tử.',
    status: 'Planning',
    startDate: '2024-03-01',
    managerId: '3140108',
    members: [
      { employeeId: '3140108', role: 'Lead', joinedDate: '2024-03-01' }
    ],
    tasks: []
  }
];

export const initialTimeLogs: TimeLog[] = [
  {
    id: 'LOG-001',
    projectId: 'PRJ-001',
    employeeId: '3140108',
    date: '2024-02-10',
    hours: 4,
    description: 'Thực hiện khảo sát tại xưởng A.'
  }
];

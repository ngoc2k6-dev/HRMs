
export type Language = 'vi' | 'ko';

export interface Address {
  thonXom: string;
  xa: string;
  tinh: string;
}

export interface EmergencyContact {
  hoTen: string;
  quanHe: string;
  soDienThoai: string;
}

export interface Commute {
  diemDonXe: string;
  tuyenXe: string;
}

export interface EmploymentStatus {
  tinhTrang: 'Đang làm việc' | 'Đã nghỉ việc' | 'Nghỉ phép' | 'Nghỉ sinh' | 'Chờ nghỉ việc' | 'Tạm hoãn hợp đồng';
  ngayBatDauNghi?: string;
  duKienDiLam?: string;
  ngayNghiViec?: string;
  lyDoNghiViec?: string;
}

export interface Level {
  level1Date?: string;
  level2Date?: string;
  level3Date?: string;
  level4Date?: string;
  level5Date?: string;
  currentLevel: number | string;
}

export interface MBO {
  q1?: string;
  q2?: string;
  q3?: string;
  q4?: string;
}

export interface Employee {
  ID_NhanVien: string | number;
  hoTen: string;
  boPhan: string;
  avatarBase64?: string;
  gioiTinh: 'Nam' | 'Nữ' | 'Khác';
  capBac: string;
  bac?: string | number | null; 
  chucDanh: string;
  khuVuc: string;
  chiTiet?: string;
  caLamViec: string;
  ngayBatDau: string;
  ngaySinh: string;
  soDienThoai: string;
  soCCCD: string;
  trinhDoHocVan: string;
  truong: string;
  quocTich?: string;
  loaiHopDong?: string;
  ngayHetHanHopDong?: string;
  chungChi?: string;
  moTaCongViec?: string;
  gioDaoTaoNoiBo?: number;
  nguoiThan: EmergencyContact;
  queQuan: Address; // Hiển thị nhãn "Quê quán"
  diaChiThuongTru: Address; // Hiển thị nhãn "Địa chỉ thường trú"
  phuongTienDiLam: Commute;
  tinhTrangLamViec: EmploymentStatus;
  level: Level;
  mbo: MBO;
  annualLeaveBalance: number;
  keHoachThangTien?: string;
  shoeSize?: string;
  uniformSize?: string;
  maritalStatus?: string;
}

export type LeaveType = 'Phép năm' | 'Nghỉ ốm' | 'Nghỉ việc riêng' | 'Nghỉ không lương';
export type LeaveStatus = 'Đang chờ duyệt' | 'Đã duyệt' | 'Đã từ chối';

export interface LeaveRequest {
    id: string;
    employeeId: string;
    employeeName: string;
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    totalDays: number;
    reason: string;
    status: LeaveStatus;
    managerNotes?: string;
    requestDate: string;
}

export type AbsenceType = 'Nghỉ phép' | 'Nghỉ không lương' | 'Nghỉ không lý do' | 'Nghỉ BHXH';

export interface DailyAbsenceLog {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string;
  absenceType: AbsenceType;
  notes?: string;
}

export interface DailyOTLog {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string;
  hours: number;
  notes?: string;
}

export interface ShiftSchedule {
  id: string;
  year: number;
  weekNumber: number;
  shiftA: 'Ngày' | 'Đêm';
  shiftB: 'Ngày' | 'Đêm';
  isManualOverride?: boolean;
}

export enum Page {
  DASHBOARD = 'DASHBOARD',
  EMPLOYEE_LIST = 'EMPLOYEE_LIST',
  REPORTS = 'REPORTS',
  SETTINGS = 'SETTINGS',
  ADD_EMPLOYEE = 'ADD_EMPLOYEE',
  LEAVE_MANAGEMENT = 'LEAVE_MANAGEMENT',
  LOG_ABSENCE = 'LOG_ABSENCE',
  SHIFT_MANAGEMENT = 'SHIFT_MANAGEMENT',
  MASTER_STORAGE = 'MASTER_STORAGE',
  CREATE_EMPLOYEE_LIST = 'CREATE_EMPLOYEE_LIST',
  ORG_CHART = 'ORG_CHART',
  PROJECT_MANAGEMENT = 'PROJECT_MANAGEMENT',
}

export type ProjectStatus = 'Planning' | 'In Progress' | 'Completed' | 'On Hold';

export interface ProjectTask {
  id: string;
  title: string;
  description: string;
  status: 'To Do' | 'In Progress' | 'Done';
  assignedTo: string; // employeeId
  dueDate: string;
}

export interface ProjectMember {
  employeeId: string;
  role: string;
  joinedDate: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  startDate: string;
  endDate?: string;
  managerId: string; // employeeId
  members: ProjectMember[];
  tasks: ProjectTask[];
}

export interface TimeLog {
  id: string;
  projectId: string;
  employeeId: string;
  date: string;
  hours: number;
  description: string;
}

export type UserRole = 'admin' | 'user';

export type OrgRole = 'Korean Manager' | 'Part Leader' | 'Sub Part Leader' | 'Leader' | 'Sub Leader' | 'Team Member' | 'Group';

export interface OrgNode {
  id: string;
  role: OrgRole;
  employeeId?: string;
  groupName?: string;
  memberCount?: number;
  children: OrgNode[];
}

export interface OrgChart {
  root: OrgNode;
}

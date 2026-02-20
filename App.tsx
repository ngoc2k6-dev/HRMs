
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Page, Employee, UserRole, Language, LeaveRequest, DailyAbsenceLog, DailyOTLog, ShiftSchedule, AbsenceType } from './types';
import * as XLSX from 'xlsx';
import { toPng } from 'html-to-image';

// Import components
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import EmployeeList from './components/EmployeeList';
import AddEmployee from './components/AddEmployee';
import LeaveManagement from './components/LeaveManagement';
import LogAbsencePage from './components/LogAbsencePage';
import ShiftScheduleManagement from './components/ShiftScheduleManagement';
import MasterStorage from './components/MasterStorage';
import CreateEmployeeList from './components/CreateEmployeeList';
import LoginScreen from './components/LoginScreen';
import NotificationModal from './components/NotificationModal';
import GreetingCard from './components/GreetingCard';
import ProjectManagement from './components/ProjectManagement';
import EmployeeDetailHUD from './components/EmployeeDetailHUD';

// Import data
import { INITIAL_DATA, DEPARTMENT_SHEET_URLS, ABSENT_SHEET_URL, OT_SHEET_URL, initialEmployeeState } from './utils/data/employees';
import { DEFAULT_SHIFTS } from './utils/data/shifts';
import { leaveRequests as initialLeaveRequests } from './utils/data/leaveRequests';
import { dailyAbsences as initialAbsences } from './utils/data/dailyAbsences';
import { initialProjects, initialTimeLogs } from './utils/data/projects';
import { formatToYYYYMMDD, getTodayYYYYMMDD, universalDateParser, calculateTenure, formatPhoneNumber, formatDate } from './utils/helpers';

// URL Script mặc định (Hãy đảm bảo URL này kết thúc bằng /exec)
export const DEFAULT_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbydJAxgKZsE-tR-r10ZebaVwL4eWqqFfuQGMGwziglzCSrpWywwpTCPdgQpVPJE1qk/exec';
const AUTH_KEY = 'HRM_AUTH_SESSION';
const GS_SCRIPT_URL_KEY = 'HRM_GS_SCRIPT_URL';

const App: React.FC = () => {
  const [userRole, setUserRole] = useState<UserRole | null>(() => {
    const savedAuth = localStorage.getItem(AUTH_KEY);
    if (savedAuth) { try { const parsed = JSON.parse(savedAuth); return parsed.role as UserRole; } catch (e) { return null; } }
    return null;
  });
  const [userDept, setUserDept] = useState<string>(() => {
    const savedAuth = localStorage.getItem(AUTH_KEY);
    if (savedAuth) { try { const parsed = JSON.parse(savedAuth); return parsed.dept || 'All'; } catch (e) { return 'All'; } }
    return 'All';
  });
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    const savedAuth = localStorage.getItem(AUTH_KEY);
    if (savedAuth) { try { const parsed = JSON.parse(savedAuth); return parsed.userId || null; } catch (e) { return null; } }
    return null;
  });

  const [language, setLanguage] = useState<Language>('vi');
  const [currentPage, setCurrentPage] = useState<Page>(Page.DASHBOARD);
  const [employees, setEmployees] = useState<Employee[]>(INITIAL_DATA);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [selectedEmployeeHUD, setSelectedEmployeeHUD] = useState<Employee | null>(null);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(initialLeaveRequests);
  const [dailyAbsences, setDailyAbsences] = useState<DailyAbsenceLog[]>([]);
  const [dailyOTLogs, setDailyOTLogs] = useState<DailyOTLog[]>([]);
  const [shiftSchedules, setShiftSchedules] = useState<ShiftSchedule[]>(DEFAULT_SHIFTS);
  const [projects, setProjects] = useState(initialProjects);
  const [timeLogs, setTimeLogs] = useState(initialTimeLogs);
  const [notification, setNotification] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<Record<string, any> | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [greetingInfo, setGreetingInfo] = useState<{ emp: Employee, type: 'birthday' | 'anniversary' } | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'saving' | 'refreshing'>('idle');

  const scriptUrl = useMemo(() => localStorage.getItem(GS_SCRIPT_URL_KEY) || DEFAULT_SCRIPT_URL, []);

  const refreshDataFromSheets = useCallback(async () => {
    setIsSyncing(true); setSyncStatus('refreshing');
    try {
      const allDepts = Object.keys(DEPARTMENT_SHEET_URLS);
      const employeeMap = new Map<string, Employee>();
      
      // 1. Load Employee Data
      for (const dept of allDepts) {
        const url = DEPARTMENT_SHEET_URLS[dept]; if (!url) continue;
        try {
            const response = await fetch(url);
            const csvText = await response.text();
            const workbook = XLSX.read(csvText, { type: 'string' });
            const sheet = workbook.Sheets[workbook.SheetNames[0]];
            const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" }) as any[][];
            
            let headerRowIndex = -1;
            for (let i = 0; i < Math.min(rawRows.length, 20); i++) {
                if (rawRows[i].some(cell => {
                    const s = String(cell || "").toLowerCase().trim();
                    return s === 'id' || s === 'mã nv' || s === 'msnv';
                })) {
                    headerRowIndex = i;
                    break;
                }
            }
            
            if (headerRowIndex === -1) continue;
            const headers = rawRows[headerRowIndex].map(h => String(h || "").trim());
            const dataRows = rawRows.slice(headerRowIndex + 1);
            
            dataRows.forEach(rowArr => {
              const row: any = {};
              headers.forEach((h, idx) => { if (h) row[h] = rowArr[idx]; });
              const getValue = (keys: string[]) => {
                  for (const k of keys) {
                      if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== "") return row[k];
                      const normK = k.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
                      for(const rowKey in row) {
                          const normRowKey = rowKey.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
                          if(normRowKey === normK) return row[rowKey];
                      }
                  }
                  return "";
              };
              const idRaw = String(getValue(['ID', 'Mã NV', 'MSNV', 'Mã số', 'MaNhanVien']) || '').replace(/\.0$/, '').trim();
              const hoTenRaw = String(getValue(['hoTen', 'Họ tên', 'Họ và tên', 'Name']) || '').trim();
              if (!idRaw || !hoTenRaw || idRaw === "0") return;
              const rawLeave = String(getValue(['Phép tồn', 'Ngày phép', 'annualLeaveBalance', 'Phep ton', 'Ngay phep', 'Phep con lai']) || '0');
              const cleanLeave = parseFloat(rawLeave.replace(',', '.').trim()) || 0;
              const employeeData: Employee = {
                ...initialEmployeeState,
                ID_NhanVien: idRaw, hoTen: hoTenRaw.toUpperCase(),
                boPhan: (String(getValue(['boPhan', 'Bộ phận', 'Bophan'])) || dept).trim(),
                chucDanh: String(getValue(['chucDanh', 'Chức danh', 'Job Title', 'Position']) || '').trim(),
                capBac: String(getValue(['capBac', 'Cấp bậc', 'Rank']) || '').trim(),
                bac: String(getValue(['bac', 'Bậc', 'Tier']) || '').trim(),
                khuVuc: String(getValue(['khuVuc', 'Khu vực', 'Area', 'Line']) || '').trim(),
                chiTiet: String(getValue(['chiTiet', 'Công đoạn', 'Line Detail']) || '').trim(),
                caLamViec: String(getValue(['caLamViec', 'Ca làm việc', 'Shift']) || 'Hành chính').trim(),
                ngayBatDau: formatToYYYYMMDD(getValue(['ngayBatDau', 'Ngày vào', 'Join Date'])),
                ngaySinh: formatToYYYYMMDD(getValue(['ngaySinh', 'Ngày sinh', 'Birthday'])),
                soDienThoai: String(getValue(['soDienThoai', 'SĐT', 'Số điện thoại', 'Phone']) || '').replace(/\D/g, ''),
                soCCCD: String(getValue(['soCCCD', 'Số CCCD', 'ID Number']) || '').trim(),
                trinhDoHocVan: String(getValue(['trinhDoHocVan', 'Trình độ', 'Học vấn']) || '').trim(),
                truong: String(getValue(['truong', 'Trường', 'School']) || '').trim(),
                quocTich: String(getValue(['quocTich', 'Quốc tịch']) || 'Việt Nam').trim(),
                gioiTinh: (String(getValue(['gioiTinh', 'Giới tính', 'Gender'])).toLowerCase().startsWith('nữ') ? 'Nữ' : 'Nam'),
                loaiHopDong: String(getValue(['loaiHopDong', 'Hợp đồng', 'Loại hợp đồng', 'HĐ', 'Contract Type']) || 'Dài hạn').trim(),
                ngayHetHanHopDong: String(getValue(['ngayHetHanHopDong', 'Hết hạn', 'Ngày hết hạn', 'Hết hạn HĐ', 'Expiry Date']) || 'Không thời hạn').trim(),
                level: { currentLevel: getValue(['level.currentLevel', 'Level']) || 1, level1Date: formatToYYYYMMDD(getValue(['level1Date', 'Ngày đạt L1'])), level2Date: formatToYYYYMMDD(getValue(['level2Date', 'Ngày đạt L2'])), level3Date: formatToYYYYMMDD(getValue(['level3Date', 'Ngày đạt L3'])), level4Date: formatToYYYYMMDD(getValue(['level4Date', 'Ngày đạt L4'])), level5Date: formatToYYYYMMDD(getValue(['level5Date', 'Ngày đạt L5'])) },
                queQuan: { thonXom: String(getValue(['queQuan.thonXom', 'Quê quán Thôn']) || '').trim(), xa: String(getValue(['queQuan.xa', 'Quê quán Xã']) || '').trim(), tinh: String(getValue(['queQuan.tinh', 'Quê quán Tỉnh']) || '').trim() },
                diaChiThuongTru: { thonXom: String(getValue(['diaChiThuongTru.thonXom', 'Địa chỉ thường trú Thôn']) || '').trim(), xa: String(getValue(['diaChiThuongTru.xa', 'Địa chỉ thường trú Xã']) || '').trim(), tinh: String(getValue(['diaChiThuongTru.tinh', 'Địa chỉ thường trú Tỉnh']) || '').trim() },
                phuongTienDiLam: { diemDonXe: String(getValue(['phuongTienDiLam.diemDonXe', 'Điểm đón']) || '').trim(), tuyenXe: String(getValue(['phuongTienDiLam.tuyenXe', 'Tuyến xe']) || '').trim() },
                nguoiThan: { hoTen: String(getValue(['nguoiThan.hoTen', 'Tên người thân']) || '').trim(), quanHe: String(getValue(['nguoiThan.quanHe', 'Quan hệ']) || '').trim(), soDienThoai: String(getValue(['nguoiThan.soDienThoai', 'SĐT người thân']) || '').replace(/\D/g, '') },
                mbo: { q1: String(getValue(['MBO.2025.Q1', 'Q1']) || '').trim(), q2: String(getValue(['MBO.2025.Q2', 'Q2']) || '').trim(), q3: String(getValue(['MBO.2025.Q3', 'Q3']) || '').trim(), q4: String(getValue(['MBO.2025.Q4', 'Q4']) || '').trim() },
                annualLeaveBalance: cleanLeave,
                tinhTrangLamViec: { tinhTrang: (getValue(['tinhTrangLamViec.tinhTrang', 'tinhTrang', 'Trạng thái']) || 'Đang làm việc') as any, ngayNghiViec: formatToYYYYMMDD(getValue(['nghiviec.ngay', 'ngayNghiViec'])), lyDoNghiViec: String(getValue(['nghiviec.lydo', 'lyDoNghiViec']) || '').trim() },
                shoeSize: String(getValue(['Shoe', 'Cỡ giày', 'Co giay']) || '').trim(),
                uniformSize: String(getValue(['Uniform', 'Cỡ áo', 'Co ao']) || '').trim(),
                maritalStatus: String(getValue(['tinhtranghonnhan', 'Tình trạng hôn nhân', 'Hon nhan']) || '').trim()
              };
              employeeMap.set(idRaw, employeeData);
            });
        } catch (err) { console.error(`Error loading dept ${dept}:`, err); }
      }
      const finalUniqueData = Array.from(employeeMap.values());
      if (finalUniqueData.length > 0) setEmployees(finalUniqueData);

      // 2. Load Absent Data
      if (ABSENT_SHEET_URL && !ABSENT_SHEET_URL.includes("YOUR_ABSENT_GID")) {
          try {
              const res = await fetch(ABSENT_SHEET_URL);
              const text = await res.text();
              const wb = XLSX.read(text, { type: 'string' });
              const jsonData = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]) as any[];
              const mappedAbsences: DailyAbsenceLog[] = jsonData.map((row, idx) => {
                  const empId = String(row['Absent_ID'] || '').trim();
                  const emp = finalUniqueData.find(e => String(e.ID_NhanVien).replace(/\.0$/, '').trim() === empId);
                  const reasonRaw = String(row['Reason'] || '');
                  let type: AbsenceType = 'Nghỉ không lý do';
                  if (reasonRaw.includes('Nghỉ phép')) type = 'Nghỉ phép';
                  else if (reasonRaw.includes('Nghỉ BHXH')) type = 'Nghỉ BHXH';
                  else if (reasonRaw.includes('Nghỉ không lương')) type = 'Nghỉ không lương';
                  
                  return {
                      id: `cloud-abs-${idx}`,
                      employeeId: empId,
                      employeeName: emp?.hoTen || 'Unknown',
                      date: getTodayYYYYMMDD(),
                      absenceType: type,
                      notes: reasonRaw.split(' - ')[1] || '-'
                  };
              }).filter(a => a.employeeId);
              setDailyAbsences(mappedAbsences);
          } catch (e) { console.error("Error loading Absences:", e); }
      } else { setDailyAbsences([]); }

      // 3. Load OT Data
      if (OT_SHEET_URL && !OT_SHEET_URL.includes("YOUR_OT_GID")) {
          try {
              const res = await fetch(OT_SHEET_URL);
              const text = await res.text();
              const wb = XLSX.read(text, { type: 'string' });
              const jsonData = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]) as any[];
              const mappedOT: DailyOTLog[] = jsonData.map((row, idx) => {
                  const empId = String(row['OT_ID'] || '').trim();
                  const emp = finalUniqueData.find(e => String(e.ID_NhanVien).replace(/\.0$/, '').trim() === empId);
                  return {
                      id: `cloud-ot-${idx}`,
                      employeeId: empId,
                      employeeName: emp?.hoTen || 'Unknown',
                      date: getTodayYYYYMMDD(),
                      hours: parseFloat(row['Hours']) || 0,
                      notes: String(row['Notes'] || '-')
                  };
              }).filter(o => o.employeeId);
              setDailyOTLogs(mappedOT);
          } catch (e) { console.error("Error loading OT:", e); }
      } else { setDailyOTLogs([]); }

    } catch (e) { console.error("Refresh Error:", e); } finally { setIsSyncing(false); setSyncStatus('idle'); }
  }, []);

  useEffect(() => { if (userRole) refreshDataFromSheets(); }, [userRole, refreshDataFromSheets]);

  const handleLogin = (u: string, p: string, remember: boolean) => {
    let role: UserRole | null = null; let dept = 'All'; let userId = null;
    const cu = u.trim().toLowerCase(); const cp = p.trim();
    if (cu === 'admin' && cp === 'admin123') { role = 'admin'; }
    else if (cu === '3140108' && cp === '3140108') { role = 'admin'; dept = 'Sub EQM'; userId = '3140108'; }
    else if (cu === '1140057' && cp === '1140057') { role = 'user'; dept = 'Sub Assy'; userId = '1140057'; }
    else if (cu === '1140112' && cp === 'qh1140112') { role = 'user'; dept = 'IQC'; userId = '1140112'; }
    else if (cu.startsWith('sub_') && cp === 'user123') {
      role = 'user'; 
      dept = cu.replace('sub_', 'Sub ').toUpperCase().replace('EQM', 'EQM').replace('ASSY', 'Assy').replace('PQC', 'IQC').replace('BVTHUCUC', 'BV Thu Cuc');
    } else if (/^\d+$/.test(cu) && cp === 'user123') {
      role = 'user'; userId = cu; const emp = employees.find(e => String(e.ID_NhanVien).replace(/\.0$/, '') === cu); if (emp) dept = emp.boPhan;
    }
    if (role) {
      setUserRole(role); setUserDept(dept); setCurrentUserId(userId);
      if (remember) localStorage.setItem(AUTH_KEY, JSON.stringify({ role, dept, userId }));
    } else alert("Sai tài khoản hoặc mật khẩu!");
  };

  const handleLogout = () => { setUserRole(null); setCurrentUserId(null); localStorage.removeItem(AUTH_KEY); setCurrentPage(Page.DASHBOARD); };

  const onAddAbsences = async (entries: { id: string, type: AbsenceType, notes: string }[]) => {
    if (!scriptUrl) { alert("Thiếu URL Script! Vui lòng cập nhật trong trang 'Cập nhật dữ liệu'."); return; }
    const newLogs = entries.map(entry => {
        const emp = employees.find(e => String(e.ID_NhanVien).replace(/\.0$/, '').trim() === entry.id.replace(/\.0$/, '').trim());
        return { id: `abs-${entry.id}-${Date.now()}`, employeeId: entry.id.replace(/\.0$/, '').trim(), employeeName: emp?.hoTen || 'Unknown', date: getTodayYYYYMMDD(), absenceType: entry.type, notes: entry.notes };
    });
    const updatedAbsences = [...dailyAbsences, ...newLogs];
    setDailyAbsences(updatedAbsences);
    setSyncStatus('saving');
    try {
        const mappedData = updatedAbsences.map(item => ({ 'Absent_ID': item.employeeId, 'Reason': `${item.absenceType}${item.notes && item.notes !== '-' ? ' - ' + item.notes : ''}` }));
        await fetch(scriptUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ targetSheet: 'Absent', data: mappedData }) });
        setNotification("Đã đồng bộ danh sách nghỉ lên Google Sheets!");
    } catch (e) { console.error("Lỗi gửi dữ liệu Absent:", e); alert("Lỗi kết nối khi gửi dữ liệu nghỉ."); } finally { setSyncStatus('idle'); }
  };

  const onAddOT = async (entries: { id: string, hours: number, notes: string }[]) => {
    if (!scriptUrl) { alert("Thiếu URL Script! Vui lòng cập nhật trong trang 'Cập nhật dữ liệu'."); return; }
    const newLogs = entries.map(entry => {
        const emp = employees.find(e => String(e.ID_NhanVien).replace(/\.0$/, '').trim() === entry.id.replace(/\.0$/, '').trim());
        return { id: `ot-${entry.id}-${Date.now()}`, employeeId: entry.id.replace(/\.0$/, '').trim(), employeeName: emp?.hoTen || 'Unknown', date: getTodayYYYYMMDD(), hours: entry.hours, notes: entry.notes };
    });
    const updatedOT = [...dailyOTLogs, ...newLogs];
    setDailyOTLogs(updatedOT);
    setSyncStatus('saving');
    try {
        const mappedData = updatedOT.map(item => ({ 'OT_ID': item.employeeId, 'Hours': item.hours, 'Notes': item.notes || '-' }));
        await fetch(scriptUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ targetSheet: 'OT', data: mappedData }) });
        setNotification("Đã đồng bộ danh sách làm thêm lên Google Sheets!");
    } catch (e) { console.error("Lỗi gửi dữ liệu OT:", e); alert("Lỗi kết nối khi gửi dữ liệu làm thêm."); } finally { setSyncStatus('idle'); }
  };

  const onClearAbsenceList = async () => {
    if (!scriptUrl) return;
    setSyncStatus('saving');
    try {
      await fetch(scriptUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ targetSheet: 'Absent', data: [], clearAll: true }) });
      await refreshDataFromSheets();
      setNotification("Đã xóa sạch danh sách người nghỉ trên Cloud.");
    } catch (e) { console.error(e); alert("Lỗi khi xóa danh sách nghỉ."); } finally { setSyncStatus('idle'); }
  };

  const onClearOTList = async () => {
    if (!scriptUrl) return;
    setSyncStatus('saving');
    try {
      await fetch(scriptUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ targetSheet: 'OT', data: [], clearAll: true }) });
      await refreshDataFromSheets();
      setNotification("Đã xóa sạch danh sách làm thêm trên Cloud.");
    } catch (e) { console.error(e); alert("Lỗi khi xóa danh sách làm thêm."); } finally { setSyncStatus('idle'); }
  };

  return (
    <div className="app-container">
      {!userRole ? (
        <LoginScreen onLogin={handleLogin} error={null} language={language} setLanguage={setLanguage} />
      ) : (
        <>
          <div className={`sidebar-backdrop ${isSidebarOpen ? 'active' : ''}`} onClick={() => setIsSidebarOpen(false)}></div>
          <Sidebar currentPage={currentPage} setCurrentPage={setCurrentPage} userRole={userRole} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} language={language} userDept={userDept} onLogout={handleLogout} currentUserId={currentUserId} employees={employees} />
          <div className="main-content">
            <Header title="SmartStaff ERP" onLogout={handleLogout} userRole={userRole} onMenuClick={() => setIsSidebarOpen(true)} language={language} setLanguage={setLanguage} isSyncing={isSyncing} currentUserId={currentUserId} employees={employees} />
            <main className="page-content custom-scrollbar">
              {currentPage === Page.DASHBOARD && <Dashboard employees={employees} onNavigateWithFilter={(p, f) => { setCurrentPage(p); setActiveFilter(f); }} onNavigate={setCurrentPage} language={language} onOpenGreeting={(emp, type) => setGreetingInfo({ emp, type })} userDept={userDept} onShowHUD={setSelectedEmployeeHUD} />}
              {currentPage === Page.EMPLOYEE_LIST && <EmployeeList employees={employees} leaveRequests={leaveRequests} onSelectEmployee={id => { 
                const emp = employees.find(e => String(e.ID_NhanVien).replace(/\.0$/, '') === String(id).replace(/\.0$/, ''));
                if (emp) setSelectedEmployeeHUD(emp);
              }} onDeleteEmployee={id => setEmployees(prev => prev.filter(e => String(e.ID_NhanVien) !== id))} onUpdateEmployee={emp => setEmployees(prev => prev.map(e => e.ID_NhanVien === emp.ID_NhanVien ? emp : e))} onRequestLeave={() => {}} activeFilter={activeFilter} onClearFilter={() => setActiveFilter(null)} userRole={userRole} language={language} onOpenGreeting={(emp, type) => setGreetingInfo({ emp, type })} userDept={userDept} currentUserId={currentUserId} onShowHUD={setSelectedEmployeeHUD} />}
              {currentPage === Page.ADD_EMPLOYEE && <AddEmployee onAddEmployee={e => setEmployees(prev => [...prev, e])} onAddMultiple={l => setEmployees(prev => [...prev, ...l])} userRole={userRole} language={language} />}
              {currentPage === Page.LEAVE_MANAGEMENT && <LeaveManagement allRequests={leaveRequests} onUpdateStatus={(id, s, n) => setLeaveRequests(prev => prev.map(r => r.id === id ? { ...r, status: s, managerNotes: n } : r))} activeFilter={activeFilter} onClearFilter={() => setActiveFilter(null)} language={language} />}
              {currentPage === Page.LOG_ABSENCE && <LogAbsencePage employees={employees} dailyAbsences={dailyAbsences} dailyOTLogs={dailyOTLogs} onAddAbsences={onAddAbsences} onRemoveAbsence={id => setDailyAbsences(prev => prev.filter(l => l.id !== id))} onAddOT={onAddOT} onRemoveOT={id => setDailyOTLogs(prev => prev.filter(l => l.id !== id))} userRole={userRole} language={language} userDept={userDept} isSyncing={isSyncing} syncStatus={syncStatus} onRefresh={refreshDataFromSheets} onClearAbsenceList={onClearAbsenceList} onClearOTList={onClearOTList} onShowHUD={setSelectedEmployeeHUD} />}
              {currentPage === Page.SHIFT_MANAGEMENT && <ShiftScheduleManagement schedules={shiftSchedules} onAddSchedule={s => setShiftSchedules(prev => [...prev, { ...s, id: `${s.year}-W${s.weekNumber}` }])} onUpdateSingleSchedule={s => setShiftSchedules(prev => prev.map(x => x.id === s.id ? s : x))} onResetSchedules={() => setShiftSchedules(DEFAULT_SHIFTS)} userRole={userRole} language={language} />}
              {currentPage === Page.MASTER_STORAGE && <MasterStorage backupEmployees={employees} onUpdateBackup={() => {}} onSyncToApp={data => setEmployees(data)} language={language} userRole={userRole} />}
              {currentPage === Page.CREATE_EMPLOYEE_LIST && <CreateEmployeeList employees={employees} language={language} userRole={userRole} userDept={userDept} />}
              {currentPage === Page.PROJECT_MANAGEMENT && (
                <ProjectManagement 
                  projects={projects} 
                  employees={employees} 
                  onUpdateProjects={setProjects} 
                  timeLogs={timeLogs} 
                  onUpdateTimeLogs={setTimeLogs} 
                  language={language} 
                  isAdmin={userRole === 'admin'} 
                  currentUserId={currentUserId} 
                />
              )}
            </main>
          </div>
          {notification && <NotificationModal message={notification} onClose={() => setNotification(null)} />}
          {greetingInfo && <GreetingCard isOpen={true} onClose={() => setGreetingInfo(null)} employee={greetingInfo.emp} type={greetingInfo.type} language={language} />}
          {selectedEmployeeHUD && <EmployeeDetailHUD employee={selectedEmployeeHUD} onClose={() => setSelectedEmployeeHUD(null)} language={language} />}
        </>
      )}
    </div>
  );
};
export default App;

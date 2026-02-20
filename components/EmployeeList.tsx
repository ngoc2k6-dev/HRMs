import React, { useState, useMemo, useEffect } from 'react';
import { Employee, LeaveRequest, UserRole, Language } from '../types';
import { formatDate, isCurrentlyOnLeave } from '../utils/helpers';
import { translations } from '../utils/translations';

interface EmployeeListProps {
  employees: Employee[];
  leaveRequests: LeaveRequest[];
  onSelectEmployee: (employeeId: string) => void;
  onDeleteEmployee: (employeeId: string) => void;
  onUpdateEmployee: (employee: Employee) => void;
  onRequestLeave: (request: Omit<LeaveRequest, 'id' | 'status' | 'requestDate' | 'employeeName'>) => void;
  activeFilter: Record<string, any> | null;
  onClearFilter: () => void;
  userRole: UserRole;
  language: Language;
  onOpenGreeting: (emp: Employee, type: 'birthday' | 'anniversary') => void;
  userDept: string;
  currentUserId?: string | null;
  onShowHUD?: (emp: Employee) => void;
}

const EmployeeList: React.FC<EmployeeListProps> = ({ 
  employees, 
  leaveRequests,
  onSelectEmployee, 
  onDeleteEmployee,
  onUpdateEmployee,
  onRequestLeave,
  activeFilter,
  onClearFilter,
  userRole, 
  language, 
  onOpenGreeting, 
  userDept, 
  currentUserId, 
  onShowHUD 
}) => {
  const t = translations[language];
  const [searchTerm, setSearchTerm] = useState('');
  const [showResigned, setShowResigned] = useState(true);

  const filtered = useMemo(() => {
    return employees.filter(e => {
      // 1. Lọc theo quyền truy cập bộ phận
      if (userDept !== 'All') {
          const isDeptMatch = e.boPhan === userDept || 
                             (userDept === 'IQC' && (e.boPhan === 'PQC' || e.boPhan === 'IQC')) ||
                             (userDept === 'Sub EQM' && (e.boPhan === 'EQM' || e.boPhan === 'Sub EQM'));
          if (!isDeptMatch) return false;
      }
      
      // 2. Lọc trạng thái nghỉ việc
      if (!showResigned && e.tinhTrangLamViec?.tinhTrang === 'Đã nghỉ việc') return false;

      // 3. SIÊU TÌM KIẾM (Super Search)
      if (searchTerm) {
          const query = searchTerm.trim();
          if (!query) return true;

          // Mapping các nhãn tìm kiếm sang trường dữ liệu
          const fieldMap: Record<string, string> = {
            'id': 'ID_NhanVien', 'mã': 'ID_NhanVien', 'mã nv': 'ID_NhanVien', 'code': 'ID_NhanVien',
            'tên': 'hoTen', 'họ tên': 'hoTen',
            'bộ phận': 'boPhan', 'phòng ban': 'boPhan', 'nhóm': 'boPhan',
            'giới tính': 'gioiTinh',
            'chức danh': 'chucDanh',
            'cấp bậc': 'capBac',
            'khu vực': 'khuVuc',
            'ca': 'caLamViec', 'ca làm việc': 'caLamViec',
            'sđt': 'soDienThoai', 'số điện thoại': 'soDienThoai',
            'cccd': 'soCCCD',
            'quê quán': 'queQuan.tinh', 'tỉnh quê quán': 'queQuan.tinh', 'xã quê quán': 'queQuan.xa', 'huyện quê quán': 'queQuan.thonXom',
            'thường trú': 'diaChiThuongTru.tinh', 'tỉnh thường trú': 'diaChiThuongTru.tinh', 'xã thường trú': 'diaChiThuongTru.xa',
            'tuyến': 'phuongTienDiLam.tuyenXe', 'tuyến xe': 'phuongTienDiLam.tuyenXe', 'xe': 'phuongTienDiLam.tuyenXe',
            'điểm đón': 'phuongTienDiLam.diemDonXe',
            'trạng thái': 'tinhTrangLamViec.tinhTrang',
            'học vấn': 'trinhDoHocVan', 'trình độ': 'trinhDoHocVan',
            'trường': 'truong'
          };

          const globalFields = [
            'ID_NhanVien', 'hoTen', 'boPhan', 'chucDanh', 'khuVuc', 'caLamViec', 
            'soDienThoai', 'soCCCD', 'queQuan.tinh', 'queQuan.xa', 'queQuan.thonXom',
            'diaChiThuongTru.tinh', 'diaChiThuongTru.xa', 'diaChiThuongTru.thonXom',
            'phuongTienDiLam.tuyenXe', 'phuongTienDiLam.diemDonXe', 'trinhDoHocVan', 'truong'
          ];

          const getNestedValue = (obj: any, path: string) => {
            return path.split('.').reduce((acc, part) => acc && acc[part], obj);
          };

          const matches = (actual: any, search: string) => {
            if (actual === undefined || actual === null) return false;
            const a = String(actual).toLowerCase().trim();
            const s = search.toLowerCase().trim();
            return a.includes(s);
          };

          // Tách các điều kiện AND bằng dấu : hoặc , hoặc ;
          const rawParts = query.split(/[:|,|;]/).map(p => p.trim()).filter(Boolean);
          const conditions: { field: string | 'global', value: string }[] = [];

          for (let i = 0; i < rawParts.length; i++) {
            const part = rawParts[i].toLowerCase();
            if (fieldMap[part] && i + 1 < rawParts.length) {
              // Nếu phần hiện tại là một nhãn trường, phần tiếp theo là giá trị
              conditions.push({ field: fieldMap[part], value: rawParts[i + 1] });
              i++; // Bỏ qua phần tiếp theo vì nó là giá trị
            } else {
              // Nếu không phải nhãn trường, đây là tìm kiếm global
              conditions.push({ field: 'global', value: rawParts[i] });
            }
          }

          // Kiểm tra tất cả các điều kiện AND
          return conditions.every(cond => {
            // Tách các giá trị OR bằng dấu +
            const orValues = cond.value.split('+').map(v => v.trim()).filter(Boolean);
            
            return orValues.some(val => {
              if (cond.field === 'global') {
                // Tìm kiếm trên tất cả các trường quan trọng
                return globalFields.some(f => matches(getNestedValue(e, f), val));
              } else {
                // Tìm kiếm trên trường cụ thể
                return matches(getNestedValue(e, cond.field), val);
              }
            });
          });
      }

      return true;
    });
  }, [employees, showResigned, userDept, searchTerm]);

  const departmentSummary = useMemo(() => {
    const summary: Record<string, { total: number, active: number, resigned: number }> = {};
    const baseList = employees.filter(e => {
        if (userDept !== 'All') {
            const isDeptMatch = e.boPhan === userDept || 
                               (userDept === 'IQC' && (e.boPhan === 'PQC' || e.boPhan === 'IQC')) ||
                               (userDept === 'Sub EQM' && (e.boPhan === 'EQM' || e.boPhan === 'Sub EQM'));
            if (!isDeptMatch) return false;
        }
        return true;
    });
    baseList.forEach(emp => {
      const dept = emp.boPhan || 'Khác';
      if (!summary[dept]) summary[dept] = { total: 0, active: 0, resigned: 0 };
      summary[dept].total++;
      const status = emp.tinhTrangLamViec?.tinhTrang;
      if (status === 'Đã nghỉ việc') summary[dept].resigned++;
      else summary[dept].active++;
    });
    return Object.entries(summary).sort((a, b) => b[1].total - a[1].total);
  }, [employees, userDept]);

  return (
    <div className="space-y-6">
      {/* Header & Smart Search */}
      <div className="flex flex-col gap-4 no-print">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <h2 className="text-xl md:text-2xl font-black text-slate-800 uppercase tracking-tight">
                {t.employee_list} <span className="text-slate-300 text-lg font-normal">({filtered.length})</span>
              </h2>
              <div className="flex flex-wrap gap-2">
                  {departmentSummary.map(([dept, data]) => (
                      <span key={dept} className="text-[10px] font-black uppercase text-slate-400 bg-slate-50 px-2 py-1 rounded-lg border border-slate-100">
                          {dept}: <b className="text-slate-700">{data.total}</b>
                      </span>
                  ))}
              </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            {/* Smart Search Bar */}
            <div className="relative flex-grow">
                <input 
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={language === 'vi' ? "Siêu tìm kiếm: Tên, ID, Chức danh: Leader, Ca: A + B..." : "Super Search: Name, ID, Title: Leader, Shift: A + B..."}
                    className="w-full px-12 py-3.5 bg-white border-2 border-slate-100 rounded-[20px] text-sm font-bold focus:border-indigo-500 focus:outline-none transition-all shadow-sm"
                />
                <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                {searchTerm && (
                    <button onClick={() => setSearchTerm('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeWidth="3"/></svg>
                    </button>
                )}
            </div>
            
            <div className="flex gap-2">
                <label className="flex flex-1 items-center justify-center gap-2 px-4 py-3 bg-slate-100 rounded-[20px] cursor-pointer hover:bg-slate-200 transition-all border border-slate-200/50">
                    <input 
                      type="checkbox" 
                      checked={showResigned} 
                      onChange={(e) => setShowResigned(e.target.checked)} 
                      className="accent-indigo-600 w-4 h-4"
                    />
                    <span className="text-[10px] font-black uppercase tracking-tight text-slate-600 whitespace-nowrap">{t.show_resigned}</span>
                </label>
                <button onClick={() => { setSearchTerm(''); onClearFilter(); }} className="px-5 py-3 bg-slate-900 text-white rounded-[20px] text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all shadow-lg">{t.clear_filter}</button>
            </div>
          </div>
      </div>

      {/* Main Table - Optimized for Mobile */}
      <div className="bg-white rounded-[32px] border border-slate-100 shadow-xl overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse">
                  <thead>
                      <tr className="bg-slate-50/50 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100">
                          <th className="px-4 md:px-6 py-5 whitespace-nowrap">ID</th>
                          <th className="px-4 md:px-6 py-5 whitespace-nowrap">{t.full_name}</th>
                          <th className="px-4 md:px-6 py-5 whitespace-nowrap">{t.department}</th>
                          <th className="hidden md:table-cell px-6 py-5 whitespace-nowrap">{t.title_stats}</th>
                          <th className="hidden lg:table-cell px-6 py-5 whitespace-nowrap">{t.area_stats}</th>
                          <th className="px-4 md:px-6 py-5 whitespace-nowrap">{t.status}</th>
                          <th className="px-4 md:px-6 py-5 text-right whitespace-nowrap">{language === 'vi' ? 'Tiện ích' : 'Utils'}</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                      {filtered.map(emp => {
                          const onLeave = isCurrentlyOnLeave(String(emp.ID_NhanVien), leaveRequests);
                          return (
                            <tr key={emp.ID_NhanVien} className="hover:bg-indigo-50/30 transition-colors group cursor-pointer" onClick={() => onShowHUD?.(emp)}>
                                <td className="px-4 md:px-6 py-4 whitespace-nowrap">
                                    <span className="text-[11px] font-mono font-black text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg border border-indigo-100">{emp.ID_NhanVien}</span>
                                </td>
                                <td className="px-4 md:px-6 py-4 whitespace-nowrap">
                                    <div className="flex items-center gap-2">
                                        <p className="text-sm font-black text-slate-800 uppercase tracking-tight">{emp.hoTen}</p>
                                        {onLeave && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" title="Đang nghỉ phép"></span>}
                                    </div>
                                </td>
                                <td className="px-4 md:px-6 py-4 whitespace-nowrap">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase">{emp.boPhan}</span>
                                </td>
                                <td className="hidden md:table-cell px-6 py-4 whitespace-nowrap">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase truncate max-w-[120px] block">{emp.chucDanh}</span>
                                </td>
                                <td className="hidden lg:table-cell px-6 py-4 whitespace-nowrap">
                                    <span className="text-[10px] font-medium text-slate-400 uppercase truncate max-w-[150px] block">{emp.khuVuc}</span>
                                </td>
                                <td className="px-4 md:px-6 py-4 whitespace-nowrap">
                                    <span className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase border ${
                                        emp.tinhTrangLamViec.tinhTrang === 'Đang làm việc' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 
                                        emp.tinhTrangLamViec.tinhTrang === 'Đã nghỉ việc' ? 'bg-rose-50 text-rose-600 border-rose-100' :
                                        'bg-slate-50 text-slate-500 border-slate-100'
                                    }`}>{emp.tinhTrangLamViec.tinhTrang}</span>
                                </td>
                                <td className="px-4 md:px-6 py-4 text-right whitespace-nowrap">
                                    <div className="flex justify-end gap-1">
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); onShowHUD?.(emp); }} 
                                            className="p-2.5 bg-slate-50 text-slate-400 rounded-xl hover:bg-slate-900 hover:text-white transition-all shadow-sm border border-slate-100"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeWidth="2.5"/>
                                                <path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" strokeWidth="2.5"/>
                                            </svg>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                          );
                      })}
                  </tbody>
              </table>
              {filtered.length === 0 && (
                  <div className="py-24 text-center flex flex-col items-center gap-4">
                      <div className="text-5xl opacity-20">🔎</div>
                      <p className="text-xs font-black uppercase tracking-widest text-slate-300">{t.no_matching_data}</p>
                  </div>
              )}
          </div>
      </div>

      <style>{`
          .custom-scrollbar::-webkit-scrollbar { height: 4px; }
          .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default EmployeeList;

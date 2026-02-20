import React, { useState, useMemo } from 'react';
import { Employee, Language, UserRole } from '../types';
import { translations } from '../utils/translations';
import * as XLSX from 'xlsx';
import { formatToYYYYMMDD } from '../utils/helpers';
import { initialEmployeeState } from '../utils/data/employees';
import ConfirmationModal from './ConfirmationModal';
import { DEFAULT_SCRIPT_URL } from '../App';

interface MasterStorageProps {
  backupEmployees: Employee[];
  onUpdateBackup: (employees: Employee[]) => void;
  onSyncToApp: (employees: Employee[]) => void;
  language: Language;
  userRole: UserRole;
}

interface SelectedFile {
    dept: string;
    fileName: string;
    fileDate: string;
    version: number;
    file: File;
    recordCount: number;
    data: Employee[];
}

interface ProcessStatus {
    id: string;
    state: 'idle' | 'processing' | 'success' | 'error';
    count: number;
    time: string;
    errorMsg?: string;
}

const GS_SCRIPT_URL_KEY = 'HRM_GS_SCRIPT_URL';

const MasterStorage: React.FC<MasterStorageProps> = ({ onSyncToApp, language, userRole }) => {
  const t = translations[language];
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDeptFiles, setSelectedDeptFiles] = useState<Record<string, SelectedFile>>({});
  const [enabledDepts, setEnabledDepts] = useState<Record<string, boolean>>({
      "Sub EQM": true, "Sub Assy": true, "IQC": true, "BV Thu Cuc": true
  });
  const [isConfirming, setIsConfirming] = useState(false);
  const [processStats, setProcessStats] = useState<Record<string, ProcessStatus>>({});
  
  const [scriptUrl, setScriptUrl] = useState(localStorage.getItem(GS_SCRIPT_URL_KEY) || DEFAULT_SCRIPT_URL);

  if (userRole !== 'admin') {
    return <div className="p-8 text-center text-rose-500 font-bold uppercase tracking-widest bg-rose-50 rounded-3xl border border-rose-100">Bạn không có quyền truy cập chức năng này.</div>;
  }

  const parseRawData = (sheetData: any[][], defaultDept: string): Employee[] => {
    if (sheetData.length === 0) return [];
    
    let headerRowIndex = -1;
    for (let i = 0; i < Math.min(sheetData.length, 50); i++) {
        const row = sheetData[i];
        if (row && row.some(cell => {
            const s = String(cell || "").toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            return s === 'id' || s === 'hoten' || s === 'msnv' || s === 'ma nv' || s === 'ma so' || s === 'ho ten' || s === 'manhanvien';
        })) {
            headerRowIndex = i;
            break;
        }
    }
    
    if (headerRowIndex === -1) return [];

    const headers = sheetData[headerRowIndex].map(h => String(h || "").trim());
    const contentRows = sheetData.slice(headerRowIndex + 1);

    return contentRows.map((rowArr): Employee | null => {
      const row: any = {};
      headers.forEach((h, idx) => { if (h) row[h] = rowArr[idx]; });
      
      const getValue = (keys: string[]) => {
        // 1. Tìm chính xác hoặc case-insensitive
        for (const k of keys) {
            if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== "") return row[k];
            
            // 2. Tìm kiếm thông minh (không dấu, không viết hoa, không ký tự đặc biệt)
            const normK = k.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
            for(const rowKey in row) {
                const normRowKey = rowKey.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
                if(normRowKey === normK && row[rowKey] !== undefined && row[rowKey] !== null && String(row[rowKey]).trim() !== "") {
                    return row[rowKey];
                }
            }
        }
        return "";
      };

      const hoTenRaw = String(getValue(['hoTen', 'Họ tên', 'Họ và tên', 'Name', 'Full Name']) || '').trim();
      const idRaw = String(getValue(['ID', 'Mã NV', 'MSNV', 'Mã số', 'Employee ID', 'MaNhanVien']) || '').replace(/\.0$/, '').trim();

      if (!hoTenRaw || !idRaw || idRaw === "0" || idRaw === "") return null;

      return {
        ...initialEmployeeState,
        ID_NhanVien: idRaw,
        hoTen: hoTenRaw.toUpperCase(),
        boPhan: (String(getValue(['boPhan', 'Bộ phận', 'Department', 'Bophan'])) || defaultDept).trim(),
        quocTich: (String(getValue(['quocTich', 'Quốc tịch', 'Nationality'])) || "Việt Nam").trim(),
        gioiTinh: (String(getValue(['gioiTinh', 'Giới tính', 'Gender'])).toLowerCase().startsWith('nữ') ? 'Nữ' : 'Nam') as any,
        capBac: String(getValue(['capBac', 'Cấp bậc', 'Job Rank', 'Rank']) || '').trim(),
        bac: String(getValue(['bac', 'Bậc', 'Tier', 'Step']) || '').trim(),
        chucDanh: String(getValue(['chucDanh', 'Chức danh', 'Job Title', 'Position']) || '').trim(),
        khuVuc: String(getValue(['khuVuc', 'Khu vực', 'Area', 'Section', 'Line']) || '').trim(),
        chiTiet: String(getValue(['chiTiet', 'Công đoạn', 'Line Detail', 'Detail']) || '').trim(),
        caLamViec: String(getValue(['caLamViec', 'Ca làm việc', 'Shift']) || 'Hành chính').trim(),
        ngayBatDau: formatToYYYYMMDD(getValue(['ngayBatDau', 'Ngày vào', 'Join Date'])),
        ngaySinh: formatToYYYYMMDD(getValue(['ngaySinh', 'Ngày sinh', 'Birthday'])),
        soDienThoai: String(getValue(['soDienThoai', 'SĐT', 'Số điện thoại', 'Phone']) || '').replace(/\D/g, ''),
        soCCCD: String(getValue(['soCCCD', 'Số CCCD', 'ID Number', 'Identity Card']) || '').trim(),
        trinhDoHocVan: String(getValue(['trinhDoHocVan', 'Trình độ', 'Học vấn', 'Education']) || '').trim(),
        truong: String(getValue(['truong', 'Trường', 'School', 'University']) || '').trim(),
        loaiHopDong: String(getValue(['loaiHopDong', 'Loại hợp đồng', 'Contract Type']) || 'Dài hạn').trim(),
        ngayHetHanHopDong: String(getValue(['ngayHetHanHopDong', 'Hết hạn HĐ', 'Expiry Date']) || 'Không thời hạn'),
        chungChi: String(getValue(['chungChi', 'Chứng chỉ', 'Certificate']) || '').trim(),
        moTaCongViec: String(getValue(['moTaCongViec', 'Mô tả công việc', 'Job Description']) || '').trim(),
        gioDaoTaoNoiBo: Number(getValue(['gioDaoTaoNoiBo', 'Giờ đào tạo', 'Training Hours'])) || 0,
        nguoiThan: {
          hoTen: String(getValue(['nguoiThan.hoTen', 'nguoithan.hoten', 'Tên người thân', 'Ten nguoi than', 'Emergency Contact Name']) || '').trim(),
          quanHe: String(getValue(['nguoiThan.quanHe', 'nguoithan.quanhe', 'Quan hệ', 'Quan he', 'Relationship']) || '').trim(),
          soDienThoai: String(getValue(['nguoiThan.soDienThoai', 'nguoithan.sodienthoai', 'SĐT người thân', 'SDT nguoi than', 'Emergency Phone']) || '').replace(/\D/g, '')
        },
        queQuan: {
          thonXom: String(getValue(['queQuan.thonXom', 'quequan.thonxom', 'queQuanThon', 'Quê quán Thôn']) || '').trim(),
          xa: String(getValue(['queQuan.xa', 'quequan.xa', 'queQuanXa', 'Quê quán Xã']) || '').trim(),
          tinh: String(getValue(['queQuan.tinh', 'quequan.tinh', 'queQuanTinh', 'Quê quán Tỉnh']) || '').trim()
        },
        diaChiThuongTru: {
          thonXom: String(getValue(['diaChiThuongTru.thonXom', 'diachithuongtru.thonxom', 'thuongTruThon', 'Địa chỉ thường trú Thôn']) || '').trim(),
          xa: String(getValue(['diaChiThuongTru.xa', 'diachithuongtru.xa', 'thuongTruXa', 'Địa chỉ thường trú Xã']) || '').trim(),
          tinh: String(getValue(['diaChiThuongTru.tinh', 'diachithuongtru.tinh', 'thuongTruTinh', 'Địa chỉ thường trú Tỉnh']) || '').trim()
        },
        phuongTienDiLam: {
          diemDonXe: String(getValue(['phuongTienDiLam.diemDonXe', 'phuongtiendilam.diemdon', 'diemdonxe', 'diemdon', 'Điểm đón', 'Diem don']) || '').trim(),
          tuyenXe: String(getValue(['phuongTienDiLam.tuyenXe', 'phuongtiendilam.tuyenxe', 'tuyenxe', 'Tuyến xe', 'Tuyen xe', 'Route']) || '').trim()
        },
        tinhTrangLamViec: {
            tinhTrang: (getValue(['tinhTrangLamViec.tinhTrang', 'tinhTrang', 'Trạng thái']) || 'Đang làm việc') as any,
            ngayNghiViec: formatToYYYYMMDD(getValue(['nghiviec.ngay', 'tinhTrangLamViec.ngayNghiViec', 'ngayNghiViec'])),
            lyDoNghiViec: String(getValue(['nghiviec.lydo', 'tinhTrangLamViec.lyDoNghiViec', 'lyDoNghiViec']) || '').trim(),
        },
        level: {
            currentLevel: getValue(['level.currentLevel', 'currentLevel', 'Level']) || 1,
            level1Date: formatToYYYYMMDD(getValue(['level1Date', 'level.level1Date', 'Ngày đạt L1'])),
            level2Date: formatToYYYYMMDD(getValue(['level2Date', 'level.level2Date', 'Ngày đạt L2'])),
            level3Date: formatToYYYYMMDD(getValue(['level3Date', 'level.level3Date', 'Ngày đạt L3'])),
            level4Date: formatToYYYYMMDD(getValue(['level4Date', 'level.level4Date', 'Ngày đạt L4'])),
            level5Date: formatToYYYYMMDD(getValue(['level5Date', 'level.level5Date', 'Ngày đạt L5'])),
        },
        mbo: {
          q1: String(getValue(['MBO.2025.Q1', 'mbo.q1', 'Q1']) || '').trim(),
          q2: String(getValue(['MBO.2025.Q2', 'mbo.q2', 'Q2']) || '').trim(),
          q3: String(getValue(['MBO.2025.Q3', 'mbo.q3', 'Q3']) || '').trim(),
          q4: String(getValue(['MBO.2025.Q4', 'mbo.q4', 'Q4']) || '').trim(),
        },
        annualLeaveBalance: Number(getValue(['annualLeaveBalance', 'Phép tồn', 'Ngày phép', 'Phep ton', 'Ngay phep', 'Phep con lai'])) || 0
      };
    }).filter((e): e is Employee => e !== null);
  };

  const handleFolderSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files) return;
      setIsProcessing(true);
      const fileList = Array.from(files) as File[];
      const depts = ["Sub EQM", "Sub Assy", "IQC", "BV Thu Cuc"];
      const newSelections: Record<string, SelectedFile> = {};
      setProcessStats({});
      for (const file of fileList) {
          const fileName = file.name;
          if (!fileName.match(/\.(xlsx|xls|csv)$/i)) continue;
          
          let matchedDept = depts.find(d => fileName.replace(/_/g, ' ').toLowerCase().includes(d.toLowerCase()));
          // Fallback for files named PQC to IQC
          if (!matchedDept && fileName.replace(/_/g, ' ').toLowerCase().includes('pqc')) {
              matchedDept = "IQC";
          }

          if (!matchedDept) continue;
          const dateMatch = fileName.match(/_(\d{6})/);
          const versionMatch = fileName.match(/\((\d+)\)/);
          const dateStr = dateMatch ? dateMatch[1] : "000000";
          const version = versionMatch ? parseInt(versionMatch[1]) : 1;
          const currentBest = newSelections[matchedDept];
          if (!currentBest || parseInt(dateStr) > parseInt(currentBest.fileDate) || (parseInt(dateStr) === parseInt(currentBest.fileDate) && version > currentBest.version)) {
              try {
                  const buffer = await file.arrayBuffer();
                  const workbook = XLSX.read(buffer, { type: 'array' });
                  const sheet = workbook.Sheets[workbook.SheetNames[0]];
                  const sheetData = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" }) as any[][];
                  const parsedData = parseRawData(sheetData, matchedDept);
                  newSelections[matchedDept] = { dept: matchedDept, fileName: fileName, fileDate: dateStr, version: version, file: file, recordCount: parsedData.length, data: parsedData };
              } catch (err) { console.error(err); }
          }
      }
      setSelectedDeptFiles(newSelections);
      setIsProcessing(false);
  };

  const handleUpdateExecution = async () => {
    setIsProcessing(true); setIsConfirming(false);
    try {
        const activeDepts = Object.keys(selectedDeptFiles).filter(d => enabledDepts[d]);
        let allCombinedEmps: Employee[] = [];
        for (const dept of activeDepts) {
            const results = selectedDeptFiles[dept].data;
            allCombinedEmps = [...allCombinedEmps, ...results];
            if (scriptUrl) {
                await fetch(scriptUrl, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ targetSheet: dept, data: results }) });
            }
            setProcessStats(prev => ({ ...prev, [dept]: { id: dept, state: 'success', count: results.length, time: new Date().toLocaleTimeString('vi-VN') } }));
        }
        onSyncToApp(allCombinedEmps);
        alert(`Đã hoàn tất đồng bộ ${allCombinedEmps.length} nhân sự.`);
    } catch (err) { setError("Lỗi đồng bộ dữ liệu."); } finally { setIsProcessing(false); }
  };

  const totalSelectedRecords = useMemo(() => {
      return (Object.entries(selectedDeptFiles) as [string, SelectedFile][]).filter(([dept]) => enabledDepts[dept]).reduce((sum, [_, file]) => sum + file.recordCount, 0);
  }, [selectedDeptFiles, enabledDepts]);

  return (
    <div className="max-w-6xl mx-auto py-10 px-4 space-y-8 animate-in fade-in duration-500">
      <div className="bg-slate-900 rounded-[32px] p-6 border border-slate-800 shadow-xl">
          <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="flex-shrink-0 w-12 h-12 bg-yellow-500 rounded-2xl flex items-center justify-center text-red-950 font-black">API</div>
              <div className="flex-grow space-y-1">
                  <p className="text-white font-black text-xs uppercase tracking-widest">Google Apps Script URL</p>
                  <input type="text" value={scriptUrl} onChange={(e) => setScriptUrl(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-yellow-500 font-mono text-[10px] focus:outline-none focus:border-yellow-500 transition-all" placeholder="https://script.google.com/macros/s/.../exec" />
              </div>
          </div>
      </div>
      <div className="bg-white rounded-[44px] p-8 md:p-12 border border-slate-100 shadow-2xl relative overflow-hidden">
        <div className="relative z-10 space-y-10">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <h2 className="text-4xl font-black text-slate-900 uppercase tracking-tighter">ĐỒNG BỘ THÔNG MINH</h2>
              <p className="text-slate-400 font-bold text-xs mt-2 uppercase tracking-[0.2em]">Khớp chính xác 47 trường dữ liệu từ file Excel (dot.notation support)</p>
            </div>
            <label className="group cursor-pointer">
                <div className="px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-xl shadow-indigo-100 transition-all active:scale-95 flex items-center gap-3">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2v2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 v2M7 7h10" /></svg>
                    QUÉT THƯ MỤC EXCEL
                </div>
                <input type="file" className="hidden" {...({ webkitdirectory: "", directory: "" } as any)} multiple onChange={handleFolderSelect} />
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {["Sub EQM", "Sub Assy", "IQC", "BV Thu Cuc"].map(dept => {
                  const fileData = selectedDeptFiles[dept];
                  const status = processStats[dept];
                  const isEnabled = enabledDepts[dept];
                  return (
                      <div key={dept} className={`p-6 rounded-[32px] border-2 transition-all flex flex-col h-full relative overflow-hidden ${!fileData ? 'bg-slate-50 border-dashed border-slate-200 opacity-60' : isEnabled ? 'bg-white border-slate-200 shadow-lg' : 'bg-slate-50 opacity-40 grayscale'}`}>
                          <div className="flex justify-between items-start mb-4">
                                <button disabled={!fileData || isProcessing} onClick={() => setEnabledDepts(prev => ({...prev, [dept]: !prev[dept]}))} className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full transition-all ${!fileData ? 'bg-slate-200 text-slate-500' : isEnabled ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400'}`}>{dept}</button>
                                {fileData && <span className="text-[12px] font-black text-indigo-600">{fileData.recordCount} NV</span>}
                          </div>
                          <div className="flex-grow space-y-3">
                              {fileData ? (
                                  <p className="text-[10px] font-bold line-clamp-2 leading-tight text-slate-800">{fileData.fileName}</p>
                              ) : (
                                  <p className="text-[10px] text-slate-300 italic uppercase">Chưa chọn tệp tin</p>
                              )}
                              {status && (
                                  <div className="pt-2 border-t border-slate-50 flex items-center gap-2">
                                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                                      <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">
                                          Đã đồng bộ {status.time}
                                      </p>
                                  </div>
                              )}
                          </div>
                      </div>
                  );
              })}
          </div>

          <div className="pt-10 flex flex-col md:flex-row justify-between items-center gap-8 border-t border-slate-50">
              <div className="text-center md:text-left">
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mb-1">Dữ liệu sẵn sàng nạp</p>
                  <p className="text-3xl font-black text-slate-900 tracking-tighter">
                      {totalSelectedRecords} <span className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Nhân sự</span>
                  </p>
              </div>
              <button 
                  disabled={totalSelectedRecords === 0 || isProcessing}
                  onClick={() => setIsConfirming(true)}
                  className="px-16 py-6 bg-slate-900 hover:bg-black text-white rounded-[32px] font-black uppercase tracking-[0.3em] text-sm shadow-2xl transition-all active:scale-95 disabled:opacity-30"
              >
                  {isProcessing ? 'ĐANG ĐỒNG BỘ...' : 'CẬP NHẬT LÊN CLOUD'}
              </button>
          </div>
        </div>
      </div>
      
      {isConfirming && (
          <ConfirmationModal 
            message={`Xác nhận ghi đè toàn bộ ${totalSelectedRecords} nhân sự lên Google Sheets? Dữ liệu cũ trên hệ thống sẽ bị thay thế bởi nội dung từ các file Excel này.`}
            onConfirm={handleUpdateExecution}
            onCancel={() => setIsConfirming(false)}
            requirePassword={true}
          />
      )}
    </div>
  );
};

export default MasterStorage;

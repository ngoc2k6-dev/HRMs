import React, { useState, useMemo } from 'react';
import { Employee, UserRole, Language } from '../types';
import { initialEmployeeState, INITIAL_DATA as existingEmployees } from '../utils/data/employees';
import * as XLSX from 'xlsx';
import { fileToBase64, formatToYYYYMMDD } from '../utils/helpers';

interface AddEmployeeProps {
  onAddEmployee: (employee: Employee) => void;
  onAddMultiple: (employees: Employee[]) => void;
  userRole: UserRole;
  language: Language;
}

const AddEmployee: React.FC<AddEmployeeProps> = ({ onAddEmployee, onAddMultiple, userRole, language }) => {
  const [employee, setEmployee] = useState<Employee>(initialEmployeeState);
  const [activeTab, setActiveTab] = useState<'single' | 'multiple'>('single');
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const uniqueChiTietOptions = useMemo(() => {
      const options = new Set<string>();
      existingEmployees.forEach(e => { if (e.chiTiet) options.add(e.chiTiet); });
      return Array.from(options).sort();
  }, []);

  if (userRole !== 'admin') {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="bg-white p-10 rounded-[40px] shadow-xl text-center max-w-sm border border-rose-100">
          <div className="text-5xl mb-4">🚫</div>
          <h3 className="text-xl font-black text-rose-600 uppercase">Truy cập bị chặn</h3>
          <p className="text-slate-500 mt-2 font-medium">Bạn không có quyền thực hiện chức năng thêm nhân viên.</p>
        </div>
      </div>
    );
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const isNumberInput = e.target.type === 'number';
    const keys = name.split('.');
    
    setEmployee(prev => {
        const newState = JSON.parse(JSON.stringify(prev));
        let current: any = newState;
        for (let i = 0; i < keys.length - 1; i++) {
            if (!current[keys[i]]) current[keys[i]] = {};
            current = current[keys[i]];
        }
        current[keys[keys.length - 1]] = isNumberInput ? (value ? Number(value) : 0) : value;
        return newState;
    });
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const base64 = await fileToBase64(file);
      setAvatarPreview(base64);
      setEmployee(prev => ({...prev, avatarBase64: base64 }));
    }
  };

  const handleSubmitSingle = (e: React.FormEvent) => {
    e.preventDefault();
    onAddEmployee(employee);
    setEmployee(initialEmployeeState);
    setAvatarPreview(null);
  };

  const colors = {
    cardBg: 'bg-white',
    cardBorder: 'border-slate-100',
    title: 'text-slate-900',
    label: 'text-slate-400',
    input: 'bg-slate-50 border-slate-200 text-slate-700 focus:ring-blue-500',
    btnPrimary: 'bg-blue-600 text-white shadow-blue-200'
  };

  const SectionTitle = ({ icon, title, subtitle }: { icon: string, title: string, subtitle: string }) => (
    <div className="flex items-center gap-4 mb-8 border-b border-slate-100/10 pb-4">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shadow-lg bg-blue-600 text-white`}>
            {icon}
        </div>
        <div>
            <h4 className={`text-sm font-black uppercase tracking-widest ${colors.title}`}>{title}</h4>
            <p className={`text-[9px] font-bold uppercase tracking-tighter opacity-50 ${colors.label}`}>{subtitle}</p>
        </div>
    </div>
  );

  return (
    <div className="max-w-[1400px] mx-auto space-y-8 animate-in fade-in duration-700 pb-24">
      
      <div className={`inline-flex p-1.5 rounded-[24px] border shadow-inner bg-slate-100 border-slate-200`}>
        <button 
            onClick={() => setActiveTab('single')}
            className={`px-8 py-3 rounded-[18px] text-[11px] font-black uppercase tracking-widest transition-all ${activeTab === 'single' ? 'bg-white text-blue-600 shadow-md' : 'text-slate-400'}`}
        >
            ✍️ Thêm thủ công
        </button>
        <button 
            onClick={() => setActiveTab('multiple')}
            className={`px-8 py-3 rounded-[18px] text-[11px] font-black uppercase tracking-widest transition-all ${activeTab === 'multiple' ? 'bg-white text-blue-600 shadow-md' : 'text-slate-400'}`}
        >
            📊 Nhập từ Excel (47 Cột)
        </button>
      </div>

      {activeTab === 'single' ? (
        <form onSubmit={handleSubmitSingle} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            <div className="lg:col-span-4 space-y-8">
                <div className={`${colors.cardBg} p-8 rounded-[40px] shadow-xl border ${colors.cardBorder} flex flex-col items-center text-center relative overflow-hidden`}>
                    <div className={`absolute top-0 left-0 w-full h-24 bg-blue-600/5`}></div>
                    <div className="relative z-10">
                        <div className={`w-40 h-40 rounded-[48px] mb-6 overflow-hidden border-4 border-white shadow-2xl flex items-center justify-center transition-transform hover:scale-105 bg-slate-100`}>
                            {avatarPreview ? (
                                <img src={avatarPreview} alt="Preview" className="w-full h-full object-cover" />
                            ) : (
                                <span className="text-6xl">👤</span>
                            )}
                        </div>
                        <label htmlFor="avatar-upload" className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest cursor-pointer transition-all border shadow-sm inline-block bg-slate-900 text-white border-slate-800`}>
                            Tải ảnh chân dung
                        </label>
                        <input id="avatar-upload" type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                        <p className={`text-[10px] font-bold mt-4 uppercase tracking-tighter ${colors.label}`}>Hệ thống tự động đồng bộ lên Cloud</p>
                    </div>
                </div>

                <div className={`${colors.cardBg} p-8 rounded-[40px] shadow-xl border ${colors.cardBorder}`}>
                    <SectionTitle icon="🪪" title="Định danh nhân sự" subtitle="Identity and Contact" />
                    <div className="space-y-5">
                        <div className="form-group">
                            <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Mã nhân viên (ID) *</label>
                            <input type="text" name="ID_NhanVien" value={employee.ID_NhanVien} onChange={handleInputChange} required className={`w-full p-4 rounded-2xl font-mono text-sm tracking-widest outline-none transition-all ${colors.input}`} placeholder="Vd: 1140068" />
                        </div>
                        <div className="form-group">
                            <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Họ và tên *</label>
                            <input type="text" name="hoTen" value={employee.hoTen} onChange={handleInputChange} required className={`w-full p-4 rounded-2xl font-black uppercase text-sm tracking-tight outline-none transition-all ${colors.input}`} placeholder="VD: NGUYỄN VĂN A" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="form-group">
                                <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Giới tính</label>
                                <select name="gioiTinh" value={employee.gioiTinh} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-black uppercase text-[11px] tracking-widest outline-none transition-all ${colors.input}`}>
                                    <option value="Nam">Nam</option>
                                    <option value="Nữ">Nữ</option>
                                    <option value="Khác">Khác</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Ngày sinh</label>
                                <input type="date" name="ngaySinh" value={employee.ngaySinh} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-bold text-sm outline-none transition-all ${colors.input}`} />
                            </div>
                        </div>
                        <div className="form-group">
                            <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Số điện thoại</label>
                            <input type="tel" name="soDienThoai" value={employee.soDienThoai} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-black text-sm tracking-widest outline-none transition-all ${colors.input}`} placeholder="098x xxx xxx" />
                        </div>
                        <div className="form-group">
                            <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Số CCCD / Passport</label>
                            <input type="text" name="soCCCD" value={employee.soCCCD} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-mono text-sm tracking-tighter outline-none transition-all ${colors.input}`} placeholder="001xxxxxxxxx" />
                        </div>
                        <div className="form-group">
                            <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Tình trạng hôn nhân</label>
                            <input type="text" name="maritalStatus" value={employee.maritalStatus || ''} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-bold text-sm outline-none transition-all ${colors.input}`} placeholder="Độc thân / Kết hôn" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="form-group">
                                <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Cỡ giày</label>
                                <input type="text" name="shoeSize" value={employee.shoeSize || ''} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-bold text-sm outline-none transition-all ${colors.input}`} placeholder="38, 39, 40..." />
                            </div>
                            <div className="form-group">
                                <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Cỡ áo đồng phục</label>
                                <input type="text" name="uniformSize" value={employee.uniformSize || ''} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-bold text-sm outline-none transition-all ${colors.input}`} placeholder="S, M, L, XL..." />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="lg:col-span-8 space-y-8">
                <div className={`${colors.cardBg} p-8 rounded-[40px] shadow-xl border ${colors.cardBorder}`}>
                    <SectionTitle icon="💼" title="Vị trí & Công việc" subtitle="Career and Position" />
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="form-group">
                            <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Bộ phận chính</label>
                            <select name="boPhan" value={employee.boPhan} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-black uppercase text-[11px] tracking-widest outline-none transition-all ${colors.input}`}>
                                <option value="Sub EQM">Sub EQM</option>
                                <option value="Sub Assy">Sub Assy</option>
                                <option value="IQC">IQC</option>
                                <option value="BV Thu Cuc">BV Thu Cuc</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Phòng ban / Tổ</label>
                            <input type="text" name="khuVuc" value={employee.khuVuc} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-bold text-sm outline-none transition-all ${colors.input}`} placeholder="Vd: Sub Assembly" />
                        </div>
                        <div className="form-group">
                            <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Công đoạn (Chi tiết)</label>
                            <select name="chiTiet" value={employee.chiTiet || ''} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-bold text-sm outline-none transition-all ${colors.input}`}>
                                <option value="">-- Chọn công đoạn --</option>
                                {uniqueChiTietOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                            </select>
                        </div>
                        <div className="form-group">
                            <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Chức danh</label>
                            <input type="text" name="chucDanh" value={employee.chucDanh} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-bold text-sm outline-none transition-all ${colors.input}`} placeholder="Vd: Leader" />
                        </div>
                        <div className="form-group">
                            <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Cấp bậc</label>
                            <input type="text" name="capBac" value={employee.capBac} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-bold text-sm outline-none transition-all ${colors.input}`} placeholder="Vd: Technician" />
                        </div>
                        <div className="form-group">
                            <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Bậc (Tier)</label>
                            <input type="text" name="bac" value={employee.bac || ''} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-bold text-sm outline-none transition-all ${colors.input}`} placeholder="Vd: 1" />
                        </div>
                        <div className="form-group">
                            <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Ca làm việc</label>
                            <select name="caLamViec" value={employee.caLamViec} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-black uppercase text-[11px] tracking-widest outline-none transition-all ${colors.input}`}>
                                <option value="Hành chính">Hành chính</option>
                                <option value="Ca A">Ca A</option>
                                <option value="Ca B">Ca B</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Ngày bắt đầu *</label>
                            <input type="date" name="ngayBatDau" value={employee.ngayBatDau} onChange={handleInputChange} required className={`w-full p-4 rounded-2xl font-bold text-sm outline-none transition-all ${colors.input}`} />
                        </div>
                        <div className="form-group">
                            <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Phép năm tồn</label>
                            <input type="number" step="0.5" name="annualLeaveBalance" value={employee.annualLeaveBalance} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-black text-sm outline-none transition-all ${colors.input}`} />
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className={`${colors.cardBg} p-8 rounded-[40px] shadow-xl border ${colors.cardBorder}`}>
                        <SectionTitle icon="🎓" title="Học vấn" subtitle="Education and Training" />
                        <div className="space-y-5">
                            <div className="form-group">
                                <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Trình độ học vấn</label>
                                <input type="text" name="trinhDoHocVan" value={employee.trinhDoHocVan} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-bold text-sm outline-none transition-all ${colors.input}`} placeholder="Vd: Đại học" />
                            </div>
                            <div className="form-group">
                                <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Trường học</label>
                                <input type="text" name="truong" value={employee.truong} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-bold text-sm outline-none transition-all ${colors.input}`} placeholder="Vd: ĐH Bách Khoa" />
                            </div>
                        </div>
                    </div>

                    <div className={`${colors.cardBg} p-8 rounded-[40px] shadow-xl border ${colors.cardBorder}`}>
                        <SectionTitle icon="📈" title="Phát triển (Level)" subtitle="Growth and Performance" />
                        <div className="space-y-5">
                            <div className="form-group">
                                <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Level hiện tại</label>
                                <input type="number" name="level.currentLevel" value={employee.level.currentLevel} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-black text-sm outline-none transition-all ${colors.input}`} />
                            </div>
                            <div className="form-group">
                                <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Kế hoạch thăng tiến</label>
                                <input type="text" name="keHoachThangTien" value={employee.keHoachThangTien || ''} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-bold text-sm outline-none transition-all ${colors.input}`} placeholder="Mục tiêu năm tới..." />
                            </div>
                        </div>
                    </div>
                </div>

                <div className={`${colors.cardBg} p-8 rounded-[40px] shadow-xl border ${colors.cardBorder}`}>
                    <SectionTitle icon="🚨" title="Liên hệ khẩn cấp" subtitle="Emergency Contact" />
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="form-group">
                            <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Họ tên người thân</label>
                            <input type="text" name="nguoiThan.hoTen" value={employee.nguoiThan.hoTen} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-bold text-sm outline-none transition-all ${colors.input}`} />
                        </div>
                        <div className="form-group">
                            <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Quan hệ</label>
                            <input type="text" name="nguoiThan.quanHe" value={employee.nguoiThan.quanHe} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-bold text-sm outline-none transition-all ${colors.input}`} />
                        </div>
                        <div className="form-group">
                            <label className={`text-[10px] font-black uppercase ml-1 mb-1.5 block ${colors.label}`}>Số điện thoại</label>
                            <input type="tel" name="nguoiThan.soDienThoai" value={employee.nguoiThan.soDienThoai} onChange={handleInputChange} className={`w-full p-4 rounded-2xl font-black text-sm outline-none transition-all ${colors.input}`} />
                        </div>
                    </div>
                </div>

                <div className="pt-8 flex justify-end">
                    <button type="submit" className={`px-16 py-6 rounded-[32px] font-black uppercase tracking-[0.3em] text-sm shadow-2xl transition-all active:scale-95 ${colors.btnPrimary}`}>
                        🚀 Lưu Hồ Sơ Nhân Viên
                    </button>
                </div>
            </div>
        </form>
      ) : (
        <div className={`${colors.cardBg} p-12 rounded-[48px] shadow-2xl border ${colors.cardBorder} text-center space-y-10 animate-in zoom-in duration-500`}>
            <div className="max-w-xl mx-auto space-y-6">
                <div className="w-24 h-24 bg-blue-50 text-blue-600 rounded-[32px] flex items-center justify-center mx-auto text-4xl shadow-inner">
                    📊
                </div>
                <h3 className={`text-3xl font-black uppercase tracking-tight ${colors.title}`}>Nhập hàng loạt từ Excel</h3>
                <p className={`text-sm font-medium leading-relaxed ${colors.label}`}>Sử dụng mẫu chuẩn 47 cột để nạp dữ liệu nhanh chóng vào hệ thống Core. Tệp tin sẽ được phân tích tự động.</p>
                
                <div className="flex justify-center pt-4">
                    <button onClick={() => {
                        const headers = ['Bophan', 'ID', 'hoTen', 'quocTich', 'gioiTinh', 'capBac', 'bac', 'chucDanh', 'khuVuc', 'chiTiet', 'caLamViec', 'ngayBatDau', 'ngaySinh', 'soDienThoai', 'soCCCD', 'trinhDoHocVan', 'truong', 'loaiHopDong', 'ngayHetHanHopDong', 'chungChi', 'moTaCongViec', 'gioDaoTaoNoiBo', 'nguoiThan.hoTen', 'nguoiThan.quanHe', 'nguoiThan.soDienThoai', 'queQuan.thonXom', 'queQuan.xa', 'queQuan.tinh', 'diaChiThuongTru.thonXom', 'diaChiThuongTru.xa', 'diaChiThuongTru.tinh', 'phuongTienDiLam.diemDonXe', 'phuongTienDiLam.tuyenXe', 'tinhTrangLamViec.tinhTrang', 'nghiviec.lydo', 'nghiviec.ngay', 'level.currentLevel', 'level1Date', 'level2Date', 'level3Date', 'level4Date', 'level5Date', 'MBO.2025.Q1', 'MBO.2025.Q2', 'MBO.2025.Q3', 'MBO.2025.Q4', 'annualLeaveBalance', 'Shoe', 'Uniform', 'tinhtranghonnhan'];
                        const ws = XLSX.utils.aoa_to_sheet([headers]);
                        const wb = XLSX.utils.book_new();
                        XLSX.utils.book_append_sheet(wb, ws, "Template");
                        XLSX.writeFile(wb, "Mau_Core_HRM_47_Cot.xlsx");
                    }} className="px-6 py-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-blue-100 transition-colors">
                        📥 Tải xuống mẫu 47 cột
                    </button>
                </div>
            </div>

            <div className={`p-16 border-4 border-dashed rounded-[48px] transition-all relative group cursor-pointer border-slate-200 bg-slate-50 hover:border-blue-400 hover:bg-blue-50`}>
                <input 
                    type="file" 
                    id="excel-upload" 
                    accept=".xlsx, .xls" 
                    className="absolute inset-0 opacity-0 cursor-pointer" 
                    onChange={async (e) => {
                        if (e.target.files?.[0]) {
                            setFile(e.target.files[0]);
                            setIsProcessing(true);
                            try {
                                const buffer = await e.target.files[0].arrayBuffer();
                                const workbook = XLSX.read(buffer, { type: 'buffer' });
                                const json: any[] = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
                                setError(null);
                            } catch (err) { setError("Lỗi phân tích file."); }
                            setIsProcessing(false);
                        }
                    }}
                />
                <div className="space-y-4">
                    <div className="text-6xl group-hover:scale-110 transition-transform">📂</div>
                    <p className={`text-lg font-black uppercase tracking-tighter ${colors.title}`}>{file ? `✓ ${file.name}` : 'Kéo thả hoặc nhấn để chọn File'}</p>
                    <p className={`text-xs font-bold uppercase tracking-widest opacity-40 ${colors.label}`}>Dung lượng tối đa 10MB (.xlsx)</p>
                </div>
            </div>

            {error && <p className="text-rose-500 font-bold uppercase text-xs">{error}</p>}

            <div className="pt-10">
                <button 
                    disabled={!file || isProcessing}
                    className={`px-24 py-6 rounded-[32px] font-black uppercase tracking-[0.3em] text-sm shadow-2xl transition-all active:scale-95 disabled:opacity-30 ${colors.btnPrimary}`}
                >
                    {isProcessing ? 'ĐANG PHÂN TÍCH...' : '🚀 BẮT ĐẦU NẠP DỮ LIỆU'}
                </button>
            </div>
        </div>
      )}
    </div>
  );
};

export default AddEmployee;

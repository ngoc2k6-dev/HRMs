import React, { useRef } from 'react';
import { 
  User, Briefcase, Phone, MapPin, ShieldCheck, Copy, Heart, Map, 
  CreditCard, Cake, Shirt, Footprints, Users, GraduationCap, 
  FileText, Award, Info, Star, TrendingUp, Minus, AlertCircle,
  Globe, Home, Activity, Clock, Calendar, LogOut, Target, Bus,
  School as SchoolIcon, Camera
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { Employee, Language } from '../types';
import { translations } from '../utils/translations';

interface EmployeeDetailHUDProps {
  employee: Employee;
  onClose: () => void;
  language: Language;
}

const EmployeeDetailHUD: React.FC<EmployeeDetailHUDProps> = ({ employee, onClose, language }) => {
  const t = translations[language];
  const isFemale = employee.gioiTinh === 'Nữ';
  const hudRef = useRef<HTMLDivElement>(null);
  
  // Light colors as requested - slightly darker for better contrast
  const bannerBg = isFemale ? 'bg-pink-100' : 'bg-blue-100';
  const accentColor = isFemale ? 'text-pink-500' : 'text-blue-500';
  const glowBorder = isFemale ? 'border-pink-200 shadow-[0_0_15px_rgba(244,114,182,0.3)]' : 'border-blue-200 shadow-[0_0_15px_rgba(96,165,250,0.3)]';

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    alert(language === 'vi' ? 'Đã sao chép: ' + text : '복사됨: ' + text);
  };

  const handleCapture = async () => {
    if (!hudRef.current) return;
    try {
      const dataUrl = await toPng(hudRef.current, {
        quality: 1,
        backgroundColor: '#ffffff',
        pixelRatio: 2,
      });
      const link = document.createElement('a');
      link.download = `Profile_${employee.ID_NhanVien}_${employee.hoTen}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Capture failed', err);
    }
  };

  const formatPhone = (phone: string | undefined) => {
    if (!phone) return 'N/A';
    let cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 9) cleaned = '0' + cleaned;
    return cleaned.replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3');
  };

  const formatCCCD = (cccd: string | undefined) => {
    if (!cccd) return 'N/A';
    let cleaned = cccd.replace(/\D/g, '');
    if (cleaned.length === 11) cleaned = '0' + cleaned;
    return cleaned;
  };

  const calculateTenure = (startDateStr: string, endDateStr?: string) => {
    const parseDate = (str: string) => {
      if (!str) return new Date();
      const parts = str.split('/');
      if (parts.length !== 3) return new Date();
      const [d, m, y] = parts.map(Number);
      return new Date(y, m - 1, d);
    };

    const start = parseDate(startDateStr);
    const end = endDateStr ? parseDate(endDateStr) : new Date();

    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    
    if (months < 0) {
      years--;
      months += 12;
    }

    const label = endDateStr 
      ? (language === 'vi' ? 'TỔNG THỜI GIAN LÀM VIỆC' : '총 근무 기간')
      : (language === 'vi' ? 'THÂM NIÊN LÀM VIỆC' : '근속 연수');

    const value = language === 'vi' 
      ? `${years > 0 ? `${years} năm ` : ''}${months} tháng`
      : `${years > 0 ? `${years}년 ` : ''}${months}개월`;

    return { label, value };
  };

  const getMboStyle = (val: string) => {
    const v = String(val || '').toUpperCase();
    if (v === 'SS') return {
      color: 'text-yellow-600',
      bg: 'bg-yellow-50',
      border: 'border-yellow-200',
      shadow: 'shadow-yellow-100',
      icon: <Star size={12} className="fill-yellow-500 text-yellow-500" />
    };
    if (v === 'A') return {
      color: 'text-blue-800',
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      shadow: 'shadow-blue-100',
      icon: <TrendingUp size={12} className="text-blue-800" />
    };
    if (v === 'B+') return {
      color: 'text-blue-400',
      bg: 'bg-blue-50/50',
      border: 'border-blue-100',
      shadow: '',
      icon: <TrendingUp size={12} className="rotate-45 text-blue-400" />
    };
    if (v === 'B') return {
      color: 'text-slate-500',
      bg: 'bg-slate-50',
      border: 'border-slate-200',
      shadow: '',
      icon: <Minus size={12} className="text-slate-400" />
    };
    if (v === 'C') return {
      color: 'text-rose-400',
      bg: 'bg-rose-50',
      border: 'border-rose-100',
      shadow: '',
      icon: <AlertCircle size={12} className="text-rose-400" />
    };
    return {
      color: 'text-slate-300',
      bg: 'bg-slate-50/30',
      border: 'border-slate-100',
      shadow: '',
      icon: <Minus size={12} className="text-slate-200" />
    };
  };

  const InfoRow = ({ icon: Icon, label, value, copyable, highlighted }: { icon: any, label?: string, value: string | number | undefined, copyable?: boolean, highlighted?: boolean }) => (
    <div className="flex items-start gap-3 group">
      <div className={`mt-1 ${accentColor} opacity-70`}>
        <Icon size={16} strokeWidth={1.5} />
      </div>
      <div className="flex-1 min-w-0">
        {label && <p className="text-[10px] uppercase tracking-wider text-slate-400 mb-0.5 font-bold">{label}</p>}
        <div className="flex items-center gap-2">
          <p className={`text-sm leading-tight break-words ${highlighted ? 'text-slate-900 font-bold' : 'text-slate-600 font-normal'}`}>{value || 'N/A'}</p>
          {copyable && value && (
            <button 
              onClick={() => handleCopy(String(value))}
              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-slate-100 rounded"
            >
              <Copy size={12} className="text-slate-400" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  const SectionTitle = ({ icon: Icon, title }: { icon: any, title: string }) => (
    <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-100">
      <Icon size={18} className={accentColor} strokeWidth={2.5} />
      <h3 className="text-xs font-black uppercase tracking-[0.15em] text-slate-600">{title}</h3>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 overflow-y-auto font-sans">
      <div ref={hudRef} className="relative w-full max-w-6xl my-auto overflow-hidden rounded-[2.5rem] bg-white shadow-2xl border border-slate-100">
        
        {/* Banner Section - Light colors with technical grid */}
        <div className={`h-32 lg:h-40 w-full ${bannerBg} relative overflow-hidden`}>
          <div className="absolute inset-0 opacity-40">
            <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="techGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke={isFemale ? '#f472b6' : '#60a5fa'} strokeWidth="0.5" opacity="0.3" />
                </pattern>
                <pattern id="glowDots" width="100" height="100" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1.5" fill={isFemale ? '#f472b6' : '#60a5fa'} opacity="0.5" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#techGrid)" />
              <rect width="100%" height="100%" fill="url(#glowDots)" />
            </svg>
          </div>
          
          <div className="absolute top-6 right-6 z-50 flex gap-2">
            <button 
              onClick={handleCapture}
              className="p-2 rounded-full bg-white/60 backdrop-blur-md text-slate-400 hover:text-blue-500 hover:bg-white transition-all active:scale-95 border border-white/50"
              title="Capture"
            >
              <Camera size={20} />
            </button>
            <button 
              onClick={onClose}
              className="p-2 rounded-full bg-white/60 backdrop-blur-md text-slate-400 hover:text-rose-500 hover:bg-white transition-all active:scale-95 border border-white/50"
              title="Close"
            >
              <Info size={20} className="rotate-45" />
            </button>
          </div>
        </div>

        <div className="relative z-10 px-6 lg:px-12 pb-12">
          {/* Background Watermark Pattern */}
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none z-[-1]">
            <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
              <rect width="100%" height="100%" fill="url(#techGrid)" />
            </svg>
          </div>

          {/* Profile Header */}
          <div className="flex flex-col lg:flex-row items-center lg:items-end gap-6 -mt-16 lg:-mt-20 mb-10">
            <div className="relative">
              <div className={`h-32 w-32 lg:h-40 lg:w-40 overflow-hidden rounded-full border-4 border-white bg-white ${glowBorder} transition-transform duration-500`}>
                <img 
                  src={`https://res.cloudinary.com/dvpm6xrh7/image/upload/${String(employee.ID_NhanVien).padStart(7, '0')}.jpg`} 
                  alt={employee.hoTen} 
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(employee.hoTen)}&background=random&size=256`;
                  }}
                />
              </div>
              <div className="absolute bottom-1 right-1 h-8 w-8 rounded-full bg-emerald-500 border-4 border-white shadow-sm flex items-center justify-center text-white">
                <ShieldCheck size={16} />
              </div>
            </div>

            <div className="flex-1 text-center lg:text-left lg:pb-2">
              <h1 className="text-3xl lg:text-4xl font-black text-slate-900 tracking-tight mb-1 uppercase">
                {employee.hoTen}
              </h1>
              <div className="flex flex-wrap justify-center lg:justify-start items-center gap-3">
                <span className={`text-sm font-bold ${accentColor} uppercase tracking-widest`}>
                  {employee.chucDanh}
                </span>
                <span className="h-1 w-1 rounded-full bg-slate-300"></span>
                <span className="text-sm font-bold text-slate-400 uppercase tracking-wider">
                  ID: {employee.ID_NhanVien}
                </span>
              </div>
            </div>
          </div>

          {/* Main Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            
            {/* Column 1: Basic & Education */}
            <div className="space-y-10">
              <div className="space-y-6">
                <SectionTitle icon={User} title={t.hr_info || 'Thông tin cơ bản'} />
                <div className="grid grid-cols-1 gap-5">
                  <InfoRow icon={User} label={t.gender} value={employee.gioiTinh} />
                  <InfoRow icon={Globe} label={t.nationality || 'Quốc tịch'} value={employee.quocTich || 'Việt Nam'} />
                  <InfoRow icon={Phone} label={t.phone_number} value={formatPhone(employee.soDienThoai)} copyable />
                  <InfoRow icon={CreditCard} label={t.id_passport} value={formatCCCD(employee.soCCCD)} />
                  <InfoRow icon={Home} label={language === 'vi' ? 'Quê quán' : '고향'} value={`${employee.queQuan.thonXom}, ${employee.queQuan.xa}, ${employee.queQuan.tinh}`} />
                  <InfoRow icon={MapPin} label={t.permanent_address} value={`${employee.diaChiThuongTru.thonXom}, ${employee.diaChiThuongTru.xa}, ${employee.diaChiThuongTru.tinh}`} />
                  
                  <div className="pt-4 mt-2 border-t border-slate-50">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 mb-3 font-bold">{t.emergency_contact}</p>
                    <div className="space-y-3 pl-2">
                      <InfoRow icon={User} value={employee.nguoiThan?.hoTen} highlighted />
                      <InfoRow icon={Heart} value={employee.nguoiThan?.quanHe} highlighted />
                      <InfoRow icon={Phone} value={formatPhone(employee.nguoiThan?.soDienThoai)} copyable highlighted />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <SectionTitle icon={GraduationCap} title={t.training_development || 'Học vấn'} />
                <div className="space-y-5">
                  <InfoRow icon={Award} label={t.education_level} value={employee.trinhDoHocVan} />
                  <InfoRow icon={SchoolIcon} label={t.school} value={employee.truong} />
                  <InfoRow icon={FileText} label={t.certificates} value={employee.chungChi} />
                </div>
              </div>
            </div>

            {/* Column 2: Work Info */}
            <div className="space-y-10">
              <div className="space-y-6">
                <SectionTitle icon={Briefcase} title={language === 'vi' ? 'Thông tin làm việc' : '근무 정보'} />
                <div className="space-y-5">
                  <InfoRow icon={Briefcase} label={t.department} value={employee.boPhan} />
                  <InfoRow icon={Activity} label={t.status} value={employee.tinhTrangLamViec.tinhTrang} />
                  <InfoRow icon={Clock} label={t.shift_label} value={employee.caLamViec} />
                  <InfoRow icon={Map} label={language === 'vi' ? 'Khu vực' : '구역'} value={employee.khuVuc} />
                  <div className="space-y-4">
                    <InfoRow icon={Calendar} label={t.join_company_date} value={employee.ngayBatDau} />
                    {(() => {
                      const tenure = calculateTenure(employee.ngayBatDau, employee.tinhTrangLamViec.ngayNghiViec);
                      return <InfoRow icon={Clock} label={tenure.label} value={tenure.value} highlighted />;
                    })()}
                  </div>
                  
                  {employee.tinhTrangLamViec.ngayNghiViec && (
                    <div className="pt-4 mt-2 border-t border-rose-50 bg-rose-50/30 p-4 rounded-2xl">
                      <InfoRow icon={LogOut} label={language === 'vi' ? 'Ngày nghỉ việc' : '퇴사일'} value={employee.tinhTrangLamViec.ngayNghiViec} />
                      <div className="mt-3">
                        <InfoRow icon={FileText} label={language === 'vi' ? 'Lý do' : '사유'} value={employee.tinhTrangLamViec.lyDoNghiViec} />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* MBO Highlight Section */}
              <div className="bg-slate-50/50 rounded-3xl p-6 border border-slate-100">
                <SectionTitle icon={Target} title={t.performance_mbo} />
                <div className="grid grid-cols-4 gap-2">
                  {Object.entries(employee.mbo || {}).map(([key, val]) => {
                    const style = getMboStyle(val as string);
                    return (
                      <div key={key} className={`p-2 rounded-xl border ${style.border} ${style.bg} ${style.shadow} transition-all hover:shadow-md flex flex-col items-center`}>
                        <span className="text-[8px] uppercase font-black opacity-40 mb-1">{key}</span>
                        <div className="flex items-center gap-1">
                          {style.icon}
                          <span className={`text-xs font-black ${style.color}`}>{val as string || '-'}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Column 3: Training Process / Timeline */}
            <div className="space-y-10">
              <div className="space-y-6">
                <SectionTitle icon={TrendingUp} title={language === 'vi' ? 'Quá trình đào tạo' : '교육 과정'} />
                <div className="relative pl-8 space-y-8 py-2">
                  <div className="absolute left-[11px] top-4 bottom-4 w-0.5 bg-slate-100"></div>
                  {[1, 2, 3, 4, 5].map((lvl) => {
                    const date = (employee.level as any)?.[`level${lvl}Date`];
                    const isActive = date && date !== 'Chưa đạt';
                    const isCurrent = String(employee.level?.currentLevel).includes(String(lvl));
                    
                    return (
                      <div key={lvl} className="relative flex items-center gap-4">
                        <div className={`absolute -left-[29px] w-6 h-6 rounded-full border-4 z-10 transition-all duration-500 ${
                          isCurrent ? (isFemale ? 'bg-pink-400 border-white shadow-lg scale-110' : 'bg-blue-400 border-white shadow-lg scale-110') :
                          isActive ? 'bg-slate-200 border-white' : 'bg-white border-slate-50'
                        }`}></div>
                        <div className={`flex-1 flex justify-between items-center p-3 px-5 rounded-2xl border transition-all duration-300 ${
                          isCurrent ? (isFemale ? 'bg-pink-50 border-pink-100' : 'bg-blue-50 border-blue-100') :
                          isActive ? 'bg-slate-50 border-slate-100' : 'bg-transparent border-slate-50'
                        }`}>
                          <span className={`text-xs font-medium tracking-widest ${isActive || isCurrent ? 'text-slate-700' : 'text-slate-300'}`}>LEVEL {lvl}</span>
                          <span className={`text-[10px] font-mono font-medium ${isCurrent ? (isFemale ? 'text-pink-500' : 'text-blue-500') : isActive ? 'text-slate-400' : 'text-slate-200'}`}>
                            {date || (language === 'vi' ? 'Chưa đạt' : '미달성')}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Commute Info */}
              <div className="bg-slate-50 rounded-3xl p-6 border border-slate-100">
                <SectionTitle icon={Bus} title={language === 'vi' ? 'Phương tiện đi làm' : '출퇴근 수단'} />
                <div className="space-y-4">
                  <InfoRow icon={Bus} label={t.route_header} value={employee.phuongTienDiLam.tuyenXe} />
                  <InfoRow icon={MapPin} label={t.diemDonXe} value={employee.phuongTienDiLam.diemDonXe} />
                </div>
              </div>
            </div>
          </div>

          {/* No Footer Button as requested */}
        </div>
      </div>
    </div>
  );
};

export default EmployeeDetailHUD;

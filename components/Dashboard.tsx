import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Employee, Language, Address, Page } from '../types';
import { translations } from '../utils/translations';
import { universalDateParser, formatDate, getDialableNumber, calculateTenure, formatPhoneNumber } from '../utils/helpers';
import * as XLSX from 'xlsx';
import { toPng } from 'html-to-image';
// Fix: Add missing recharts imports
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  LabelList,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

interface DashboardProps {
  employees: Employee[];
  onNavigateWithFilter: (page: any, filter: Record<string, any>) => void;
  onNavigate: (page: any) => void;
  language: Language;
  onOpenGreeting?: (emp: Employee, type: 'birthday' | 'anniversary') => void;
  userDept: string;
  onShowHUD?: (emp: Employee) => void;
}

const AvatarLoader: React.FC<{ empId: string, fullName: string, className?: string }> = ({ empId, fullName, className }) => {
    const rawId = String(empId).replace(/\.0$/, '');
    const isPureNumeric = /^\d+$/.test(rawId);
    const cleanId = isPureNumeric ? rawId.padStart(7, '0').slice(0, 7) : rawId;
    const jpgUrl = `https://res.cloudinary.com/dvpm6xrh7/image/upload/${cleanId}.jpg`;
    const pngUrl = `https://res.cloudinary.com/dvpm6xrh7/image/upload/${cleanId}.png`;
    const [imgSrc, setImgSrc] = useState<string>(jpgUrl);
    const [retryCount, setRetryCount] = useState(0);
    const [hasError, setHasError] = useState(false);
    useEffect(() => { setImgSrc(jpgUrl); setRetryCount(0); setHasError(false); }, [empId, jpgUrl]);
    const handleError = () => { if (retryCount === 0) { setImgSrc(pngUrl); setRetryCount(1); } else { setHasError(true); } };
    if (hasError) return <div className={`${className} bg-slate-100 flex items-center justify-center text-slate-400 font-medium text-xs select-none uppercase`}>{fullName.substring(0, 1).toUpperCase()}</div>;
    return <img src={imgSrc} alt={fullName} className={className} onError={handleError} />;
};

export const Dashboard: React.FC<DashboardProps> = ({ 
    employees = [], 
    onNavigateWithFilter,
    onNavigate, 
    language = 'vi', 
    onOpenGreeting, 
    userDept, 
    onShowHUD
}) => {
  const [isClient, setIsClient] = useState(false);
  const [eventTab, setEventTab] = useState<'day' | 'week' | 'month'>('day'); 
  const [routeSearchQuery, setRouteSearchQuery] = useState('');
  const [modalSearchQuery, setModalSearchQuery] = useState('');
  const [isCapturing, setIsCapturing] = useState(false);
  const [deptFilter, setDeptFilter] = useState<string>(() => userDept);
  const [selectedData, setSelectedData] = useState<{ title: string; list: Employee[] } | null>(null);
  const [viewingEmployee, setViewingEmployee] = useState<Employee | null>(null);
  const [isGroupSummaryMode, setIsGroupSummaryMode] = useState(false);

  const t = translations[language];
  const currentYear = new Date().getFullYear();
  const cardCaptureRef = useRef<HTMLDivElement>(null);

  const colors = useMemo(() => ({
    primary: '#3b82f6', 
    secondary: '#ec4899', 
    cardBg: 'bg-white/60 backdrop-blur-xl',
    cardBorder: 'border-white/40',
    textMuted: 'text-slate-500',
    textMain: 'text-slate-900',
    chartLine: '#3b82f6'
  }), []);

  useEffect(() => { setIsClient(true); }, []);

  useEffect(() => { setDeptFilter(userDept); }, [userDept]);

  // ... (keep activeEmps and stats logic same) ...

  const activeEmps = useMemo(() => {
    const data = Array.isArray(employees) ? employees : [];
    return data.filter(e => {
        const isNotRetired = e?.tinhTrangLamViec?.tinhTrang !== 'Đã nghỉ việc';
        const matchesDept = deptFilter === 'All' || 
                           e.boPhan === deptFilter || 
                           (deptFilter === 'IQC' && (e.boPhan === 'PQC' || e.boPhan === 'IQC')) || 
                           (deptFilter === 'Sub EQM' && (e.boPhan === 'EQM' || e.boPhan === 'Sub EQM'));
        return isNotRetired && matchesDept;
    });
  }, [employees, deptFilter]);

  const stats = useMemo(() => {
    const now = new Date();
    const total = activeEmps.length;
    const maternityCount = activeEmps.filter(e => e.tinhTrangLamViec?.tinhTrang === 'Nghỉ sinh').length;
    const filterEvents = (dateField: 'ngaySinh' | 'ngayBatDau') => {
      return activeEmps.filter(e => {
        const d = universalDateParser(e[dateField]);
        if (!d) return false;
        const day = d.getDate();
        const month = d.getMonth();
        if (eventTab === 'day') return day === now.getDate() && month === now.getMonth();
        if (eventTab === 'month') return month === now.getMonth();
        if (eventTab === 'week') {
          const eventThisYear = new Date(currentYear, month, day);
          const startOfWeek = new Date(now);
          startOfWeek.setDate(now.getDate() - now.getDay());
          const endOfWeek = new Date(now);
          endOfWeek.setDate(now.getDate() + (6 - now.getDay()));
          return eventThisYear >= startOfWeek && eventThisYear <= endOfWeek;
        }
        return false;
      });
    };
    const growthByYear: Record<string, number> = { '2017': 30, '2018': 35, '2019': 50, '2020': 86, '2021': 107, '2022': 125, '2023': 134, '2024': 182, '2025': 178, [currentYear.toString()]: total };
    const resetHistoricalDepts = ['Sub Assy', 'IQC', 'BV Thu Cuc'];
    if (resetHistoricalDepts.includes(deptFilter)) {
        Object.keys(growthByYear).forEach(year => { if (parseInt(year) < currentYear) growthByYear[year] = 0; });
    }
    const growthData = Object.entries(growthByYear).map(([year, count], index, arr) => {
      let percent = 0;
      if (index > 0) { const prevCount = arr[index - 1][1]; percent = prevCount !== 0 ? ((count - prevCount) / prevCount) * 100 : 0; }
      return { year, count, percent };
    });
    const maleCount = activeEmps.filter(e => e.gioiTinh === 'Nam').length;
    const femaleCount = activeEmps.filter(e => e.gioiTinh === 'Nữ').length;
    const ageGroups = [ { label: '< 25', male: 0, female: 0 }, { label: '25-35', male: 0, female: 0 }, { label: '35-45', male: 0, female: 0 }, { label: '> 45', male: 0, female: 0 } ];
    activeEmps.forEach(e => {
        const birth = universalDateParser(e.ngaySinh);
        if (birth) { const age = currentYear - birth.getFullYear(); const idx = age < 25 ? 0 : age <= 35 ? 1 : age <= 45 ? 2 : 3; if (e.gioiTinh === 'Nam') ageGroups[idx].male++; else if (e.gioiTinh === 'Nữ') ageGroups[idx].female++; }
    });
    const seniorGroups = [ { label: '< 1 năm', male: 0, female: 0 }, { label: '1-3 năm', male: 0, female: 0 }, { label: '3-5 năm', male: 0, female: 0 }, { label: '5-10 năm', male: 0, female: 0 }, { label: '> 10 năm', male: 0, female: 0 } ];
    activeEmps.forEach(e => {
        const join = universalDateParser(e.ngayBatDau);
        if (join) { const years = currentYear - join.getFullYear(); let idx = years < 1 ? 0 : years <= 3 ? 1 : years <= 5 ? 2 : years <= 10 ? 3 : 4; if (e.gioiTinh === 'Nam') seniorGroups[idx].male++; else if (e.gioiTinh === 'Nữ') seniorGroups[idx].female++; }
    });
    const shiftCounts: Record<string, number> = {};
    activeEmps.forEach(e => { const s = (e.caLamViec || 'Khác').trim(); shiftCounts[s] = (shiftCounts[s] || 0) + 1; });
    const shiftData = Object.entries(shiftCounts).map(([label, value]) => ({ label, value }));
    const deptCounts: Record<string, number> = {};
    activeEmps.forEach(e => { const d = (e.khuVuc || 'Khác').trim(); deptCounts[d] = (deptCounts[d] || 0) + 1; });
    const deptData = Object.entries(deptCounts).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 6);
    const roleStats: Record<string, { male: number; female: number }> = {};
    activeEmps.forEach(e => { const r = (e.chucDanh || 'Khác').trim(); if (!roleStats[r]) roleStats[r] = { male: 0, female: 0 }; if (e.gioiTinh === 'Nam') roleStats[r].male++; else if (e.gioiTinh === 'Nữ') roleStats[r].female++; });
    const roleData = Object.entries(roleStats).map(([label, counts]) => ({ label, ...counts })).sort((a, b) => (b.male + b.female) - (a.male + a.female)).slice(0, 5);
    const eduOrder = ["Đại học", "Cao đẳng", "Trung cấp", "Trung học phổ thông", "Trung tâm giáo dục nghề"];
    const eduCounts: Record<string, number> = { "Đại học": 0, "Cao đẳng": 0, "Trung cấp": 0, "Trung học phổ thông": 0, "Trung tâm giáo dục nghề": 0 };
    activeEmps.forEach(e => { let edu = (e.trinhDoHocVan || '').trim(); if (edu.includes("Trung tâm giáo dục") || edu.includes("Nghề") || edu === "Trung tâm giáo dục thường xuyên") edu = "Trung tâm giáo dục nghề"; if (eduCounts[edu] !== undefined) eduCounts[edu]++; else eduCounts["Trung tâm giáo dục nghề"]++; });
    const educationData = eduOrder.map(label => ({ label, value: eduCounts[label] }));
    const levelCounts: Record<string, number> = { "Đang đào tạo": 0, "L1": 0, "L2": 0, "L3": 0, "L4": 0, "L5": 0, "Không đánh giá": 0 };
    activeEmps.forEach(e => { const raw = e.level?.currentLevel; const val = String(raw || "").trim().toUpperCase(); if (val === '1' || val === 'L1') levelCounts["L1"]++; else if (val === '2' || val === 'L2') levelCounts["L2"]++; else if (val === '3' || val === 'L3') levelCounts["L3"]++; else if (val === '4' || val === 'L4') levelCounts["L4"]++; else if (val === '5' || val === 'L5') levelCounts["L5"]++; else if (val === 'KHÔNG ĐÁNH GIÁ' || val === 'KHONG DANH GIA') levelCounts["Không đánh giá"]++; else levelCounts["Đang đào tạo"]++; });
    const levelData = ["Đang đào tạo", "L1", "L2", "L3", "L4", "L5", "Không đánh giá"].map(label => ({ label, value: levelCounts[label] || 0 }));
    const totalDepts = Object.keys(deptCounts).length;
    const newHiresThisYear = activeEmps.filter(e => { const d = universalDateParser(e.ngayBatDau); return d && d.getFullYear() === currentYear; }).length;
    const resignedThisYearList = employees.filter(e => { const isResigned = e?.tinhTrangLamViec?.tinhTrang === 'Đã nghỉ việc'; if (!isResigned) return false; const d = universalDateParser(e?.tinhTrangLamViec?.ngayNghiViec); const matchesDept = deptFilter === 'All' || e.boPhan === deptFilter || (deptFilter === 'IQC' && e.boPhan === 'PQC'); const isThisYear = !d || d.getFullYear() === currentYear; return matchesDept && isThisYear; });
    const resignedThisYearCount = resignedThisYearList.length;
    let completeProfiles = 0;
    activeEmps.forEach(e => { if (e.soCCCD && e.soDienThoai && e.ngaySinh) completeProfiles++; });
    return { total, maternityCount, currentGrowthPercent: growthData[growthData.length - 1].percent, birthdays: filterEvents('ngaySinh'), anniversaries: filterEvents('ngayBatDau'), growthData, gender: { male: maleCount, female: femaleCount }, ageGroups, seniorGroups, shiftData, deptData, roleData, educationData, levelData, resignedThisYearList, opsKPI: { totalDepts, newHiresThisYear, resignedThisYearCount, profileIntegrity: total > 0 ? (completeProfiles / total) * 100 : 0 } };
  }, [activeEmps, employees, eventTab, currentYear, deptFilter]);

  const groupSummaryData = useMemo(() => {
    const summary: Record<string, { a: number, b: number, office: number, total: number }> = {};
    activeEmps.forEach(e => { const group = (e.khuVuc || 'Chưa phân nhóm').trim(); if (!summary[group]) summary[group] = { a: 0, b: 0, office: 0, total: 0 }; summary[group].total++; const shift = String(e.caLamViec || '').trim().toUpperCase(); if (shift.includes('CA A') || shift === 'A') summary[group].a++; else if (shift.includes('CA B') || shift === 'B') summary[group].b++; else summary[group].office++; });
    const rows = Object.entries(summary).map(([name, counts]) => ({ name, ...counts })).sort((a, b) => b.total - a.total);
    return { rows, grandTotal: rows.reduce((acc, row) => ({ a: acc.a + row.a, b: acc.b + row.b, office: acc.office + row.office, total: acc.total + row.total }), { a: 0, b: 0, office: 0, total: 0 }) };
  }, [activeEmps]);

  const handleFilterClick = (title: string, filterFn: (e: Employee) => boolean, baseList?: Employee[]) => {
    const list = (baseList || activeEmps).filter(filterFn);
    setSelectedData({ title, list });
    setModalSearchQuery('');
  };

  const closeModals = () => { setSelectedData(null); setViewingEmployee(null); setIsGroupSummaryMode(false); setModalSearchQuery(''); };

  const handleExportExcel = () => {
    if (!selectedData) return;
    const isRouteList = selectedData.title.includes(t.route_header);
    const isResignedList = selectedData.title.includes(t.resigned_label);
    const isGroupDetail = selectedData.title.startsWith("Nhóm:");
    const exportData = selectedData.list.map(e => {
        if (isRouteList) return { [t.employee_id]: e.ID_NhanVien, [t.full_name]: e.hoTen, [t.diemDonXe]: e.phuongTienDiLam?.diemDonXe || "N/A" };
        if (isResignedList) return { [t.employee_id]: e.ID_NhanVien, [t.full_name]: e.hoTen, [t.shift_label]: e.caLamViec, [t.area_stats]: e.khuVuc, [t.join_date]: formatDate(e.ngayBatDau), [language === 'vi' ? 'Ngày nghỉ việc' : 'Resigned Date']: formatDate(e.tinhTrangLamViec?.ngayNghiViec), [language === 'vi' ? 'Tổng thời gian làm việc' : 'Tenure']: calculateTenure(e.ngayBatDau, e.tinhTrangLamViec?.ngayNghiViec), [language === 'vi' ? 'Lý do nghỉ việc' : 'Reason']: e.tinhTrangLamViec?.lyDoNghiViec || "N/A" };
        if (isGroupDetail) return { [t.employee_id]: e.ID_NhanVien, [t.full_name]: e.hoTen, [language === 'vi' ? 'Nhóm' : 'Group']: e.khuVuc, [t.shift_label]: e.caLamViec };
        return { [t.employee_id]: e.ID_NhanVien, [t.full_name]: e.hoTen, [t.department]: e.boPhan, [t.gender]: e.gioiTinh, [t.area_stats]: e.khuVuc, [t.title_stats]: e.chucDanh, [t.shift_label]: e.caLamViec, [t.join_date]: formatDate(e.ngayBatDau), [t.route_header]: e.phuongTienDiLam?.tuyenXe || t.private_transport, [t.diemDonXe]: e.phuongTienDiLam?.diemDonXe || t.private_transport };
    });
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Danh sách");
    XLSX.writeFile(wb, `Danh_sach_${selectedData.title.replace(/\s+/g, '_')}_${new Date().toLocaleDateString('vi-VN').replace(/\//g, '')}.xlsx`);
  };

  const handleExportFullExcel = () => {
    const ws = XLSX.utils.json_to_sheet(activeEmps.map(e => ({ [t.employee_id]: e.ID_NhanVien, [t.full_name]: e.hoTen, [t.department]: e.boPhan, [t.gender]: e.gioiTinh, [t.area_stats]: e.khuVuc, [t.title_stats]: e.chucDanh, [t.education_stats]: e.trinhDoHocVan || "N/A", [t.route_header]: e.phuongTienDiLam?.tuyenXe || t.private_transport, [t.diemDonXe]: e.phuongTienDiLam?.diemDonXe || t.private_transport })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Tổng hợp nhân sự");
    XLSX.writeFile(wb, `Bao_cao_nhan_su_${deptFilter}_2026.xlsx`);
  };

  const handleActionOnModal = async () => {
    if (!cardCaptureRef.current || !viewingEmployee) return;
    setIsCapturing(true);
    try {
        await document.fonts.ready;
        const dataUrl = await toPng(cardCaptureRef.current, { cacheBust: true, pixelRatio: 3, backgroundColor: '#ffffff' });
        if (navigator.share && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)) {
            const response = await fetch(dataUrl); const blob = await response.blob(); const file = new File([blob], `Info_${viewingEmployee.hoTen}.png`, { type: 'image/png' });
            await navigator.share({ files: [file], title: t.drilldown_title, text: `${t.drilldown_title} ${viewingEmployee.hoTen}` });
        } else {
            const link = document.createElement('a'); link.download = `Hoso_${viewingEmployee.hoTen.replace(/\s+/g, '_')}.png`; link.href = dataUrl; link.click();
        }
    } catch (err) { console.error('Lỗi lưu/chia sẻ ảnh:', err); } finally { setIsCapturing(false); }
  };

  const renderGenderDonut = () => {
    const { male, female } = stats.gender; const total = male + female; const malePct = total > 0 ? (male / total) * 100 : 0; const r = 38; const c = 2 * Math.PI * r;
    const maleColor = "#3b82f6"; const femaleColor = "#ec4899";
    return (
        <div className={`${colors.cardBg} p-10 rounded-[32px] border ${colors.cardBorder} shadow-xl backdrop-blur-md flex flex-col h-full group hover:scale-[1.02] transition-all duration-500`}>
            <h4 className={`text-xs font-semibold uppercase tracking-wider mb-10 text-slate-500 transition-colors`}>II.I {t.gender_stats}</h4>
            <div className="flex-grow flex flex-col items-center justify-center gap-10">
                <div className="relative w-44 h-44 group/chart">
                    <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-blue-500/20 to-pink-500/20 blur-xl opacity-50 group-hover/chart:opacity-80 transition-opacity duration-700"></div>
                    <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90 drop-shadow-lg">
                        <defs>
                            <linearGradient id="maleGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#3b82f6" />
                                <stop offset="100%" stopColor="#60a5fa" />
                            </linearGradient>
                            <linearGradient id="femaleGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#ec4899" />
                                <stop offset="100%" stopColor="#f472b6" />
                            </linearGradient>
                        </defs>
                        <circle cx="50" cy="50" r={r} fill="transparent" stroke="url(#femaleGradient)" strokeWidth="10" strokeLinecap="round" className="cursor-pointer transition-all duration-500 hover:stroke-[12]" onClick={() => handleFilterClick(`${t.female} List`, e => e.gioiTinh === 'Nữ')} />
                        <circle cx="50" cy="50" r={r} fill="transparent" stroke="url(#maleGradient)" strokeWidth="10" strokeDasharray={`${(malePct/100)*c} ${c}`} strokeDashoffset="0" strokeLinecap="round" className="transition-all duration-1000 cursor-pointer hover:stroke-[12]" onClick={() => handleFilterClick(`${t.male} List`, e => e.gioiTinh === 'Nam')} />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className={`text-5xl font-light tracking-tight ${colors.textMain} drop-shadow-sm`}>{total}</span>
                        <span className={`text-[10px] font-medium text-slate-400 uppercase tracking-wide mt-1`}>{t.personnel_count}</span>
                    </div>
                </div>
                <div className="w-full space-y-4">
                    <div className="flex justify-between items-center text-xs font-semibold uppercase cursor-pointer hover:bg-white/40 p-3 rounded-xl transition-colors" onClick={() => handleFilterClick(`${t.male} List`, e => e.gioiTinh === 'Nam')}>
                        <div className="flex items-center gap-3"><div className="w-3 h-3 rounded-full bg-blue-500 shadow-sm shadow-blue-500/50"></div><span className="text-slate-500">{t.male}</span></div>
                        <div className="text-right"><span className={`${colors.textMain} font-semibold`}>{male}</span> <span className={`ml-2 font-medium italic opacity-50`}>{malePct.toFixed(1)}%</span></div>
                    </div>
                    <div className="flex justify-between items-center text-xs font-semibold uppercase cursor-pointer hover:bg-white/40 p-3 rounded-xl transition-colors" onClick={() => handleFilterClick(`${t.female} List`, e => e.gioiTinh === 'Nữ')}>
                        <div className="flex items-center gap-3"><div className="w-3 h-3 rounded-full bg-pink-500 shadow-sm shadow-pink-500/50"></div><span className="text-slate-500">{t.female}</span></div>
                        <div className="text-right"><span className={`${colors.textMain} font-semibold`}>{female}</span> <span className={`ml-2 font-medium italic opacity-50`}>{(100 - malePct).toFixed(1)}%</span></div>
                    </div>
                </div>
            </div>
        </div>
    );
  };

  const renderAgeStackedBar = () => {
    const data = stats.ageGroups; const maxVal = Math.max(...data.map(d => d.male + d.female), 1);
    return (
        <div className={`${colors.cardBg} p-10 rounded-[32px] border ${colors.cardBorder} shadow-xl backdrop-blur-md flex flex-col h-full group hover:scale-[1.02] transition-all duration-500`}>
            <h4 className={`text-xs font-semibold uppercase tracking-wider mb-10 text-slate-500 transition-colors`}>II.II {t.age_stats}</h4>
            <div className="flex-grow flex items-end justify-around pb-6 relative mt-4 group/chart">
                <svg viewBox="0 0 360 220" className="w-full overflow-visible">
                    <defs>
                        <linearGradient id="ageMaleGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#60a5fa" /><stop offset="100%" stopColor="#3b82f6" /></linearGradient>
                        <linearGradient id="ageFemaleGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f472b6" /><stop offset="100%" stopColor="#ec4899" /></linearGradient>
                    </defs>
                    {data.map((d, i) => { 
                        const x = 30 + i * 85; const hM = (d.male / maxVal) * 150; const hF = (d.female / maxVal) * 150; 
                        return (
                            <g key={i} className="cursor-pointer transition-opacity duration-300 hover:opacity-100 group-hover/chart:opacity-60" onClick={() => handleFilterClick(`${t.age_stats}: ${d.label}`, (e) => { const birth = universalDateParser(e.ngaySinh); if (!birth) return false; const age = currentYear - birth.getFullYear(); if (d.label === '< 25') return age < 25; if (d.label === '25-35') return age >= 25 && age <= 35; if (d.label === '35-45') return age > 35 && age <= 45; return age > 45; })}>
                                <rect x={x} y={180 - hM} width="36" height={hM} fill="url(#ageMaleGrad)" rx="6" className="transition-all duration-500 hover:brightness-110" filter="drop-shadow(0px 4px 4px rgba(59, 130, 246, 0.3))" />
                                <rect x={x} y={180 - hM - hF - 2} width="36" height={hF} fill="url(#ageFemaleGrad)" rx="6" className="transition-all duration-500 hover:brightness-110" filter="drop-shadow(0px 4px 4px rgba(236, 72, 153, 0.3))" />
                                <text x={x + 18} y={205} textAnchor="middle" className={`text-[10px] font-medium uppercase tracking-wide text-slate-400`} fill="currentColor">{d.label}</text>
                                {(d.male+d.female)>0 && <text x={x+18} y={180-hM-hF-12} textAnchor="middle" className={`text-xs font-semibold ${colors.textMain}`} fill="currentColor">{d.male+d.female}</text>}
                            </g>
                        ); 
                    })}
                </svg>
            </div>
        </div>
    );
  };

  const renderSeniorityGroupedBar = () => {
    const data = stats.seniorGroups; const maxVal = Math.max(...data.flatMap(d => [d.male, d.female]), 1);
    return (
        <div className={`${colors.cardBg} p-10 rounded-[32px] border ${colors.cardBorder} shadow-xl backdrop-blur-md flex flex-col h-full group hover:scale-[1.02] transition-all duration-500`}>
            <h4 className={`text-xs font-semibold uppercase tracking-wider mb-10 text-slate-500 transition-colors`}>II.III {t.seniority_stats}</h4>
            <div className="flex-grow flex items-end justify-around pb-6 relative mt-4 group/chart">
                <svg viewBox="0 0 360 220" className="w-full overflow-visible">
                    {data.map((d, i) => { 
                        const x = 40 + i * 70; const hM = (d.male / maxVal) * 150; const hF = (d.female / maxVal) * 150; 
                        return (
                            <g key={i} className="cursor-pointer transition-opacity duration-300 hover:opacity-100 group-hover/chart:opacity-60" onClick={() => handleFilterClick(`${t.seniority_stats}: ${d.label}`, (e) => { const join = universalDateParser(e.ngayBatDau); if (!join) return false; const years = currentYear - join.getFullYear(); if (d.label === '< 1 năm') return years < 1; if (d.label === '1-3 năm') return years >= 1 && years <= 3; if (d.label === '3-5 năm') return years > 3 && years <= 5; if (d.label === '5-10 năm') return years > 5 && years <= 10; return years > 10; })}>
                                <rect x={x - 14} y={180 - hM} width="12" height={hM} fill="#3b82f6" rx="4" className="transition-all duration-500 hover:fill-blue-400" />
                                <rect x={x + 2} y={180 - hF} width="12" height={hF} fill="#ec4899" rx="4" className="transition-all duration-500 hover:fill-pink-400" />
                                <text x={x} y={205} textAnchor="middle" className={`text-[10px] font-medium uppercase tracking-wide text-slate-400`} fill="currentColor">{d.label}</text>
                                <text x={x-8} y={180-hM-6} textAnchor="middle" className={`text-[9px] font-semibold fill-blue-500`}>{d.male||''}</text>
                                <text x={x+8} y={180-hF-6} textAnchor="middle" className={`text-[9px] font-semibold fill-pink-500`}>{d.female||''}</text>
                            </g>
                        ); 
                    })}
                </svg>
            </div>
        </div>
    );
  };

  const renderShiftHorizontalBar = () => {
    const data = stats.shiftData; const maxVal = Math.max(...data.map(d => d.value), 1);
    return (
        <div className={`${colors.cardBg} p-10 rounded-[32px] border ${colors.cardBorder} shadow-xl backdrop-blur-md h-full group hover:scale-[1.02] transition-all duration-500`}>
            <h4 className={`text-xs font-semibold uppercase tracking-wider mb-10 text-slate-500 transition-colors`}>III.I {t.shift_mgmt}</h4>
            <div className="space-y-8">
                {data.map((d, i) => { 
                    const width = (d.value / maxVal) * 100; 
                    return (
                        <div key={i} className="space-y-3 cursor-pointer group/bar" onClick={() => handleFilterClick(`${t.shift_mgmt}: ${d.label}`, e => e.caLamViec === d.label)}>
                            <div className="flex justify-between items-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                                <span className={`group-hover/bar:text-blue-500 transition-colors`}>{d.label}</span>
                                <span className={`${colors.textMain} font-semibold`}>{d.value} <span className="text-[10px] font-medium text-slate-400">{t.pers_unit}</span></span>
                            </div>
                            <div className={`h-4 w-full bg-slate-100/50 rounded-full overflow-hidden shadow-inner border border-slate-100`}>
                                <div className={`h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full transition-all duration-1000 group-hover/bar:brightness-110 shadow-[0_0_10px_rgba(245,158,11,0.5)] relative`} style={{ width: `${width}%` }}>
                                    <div className="absolute right-0 top-0 bottom-0 w-1 bg-white/50 blur-[1px]"></div>
                                </div>
                            </div>
                        </div>
                    ); 
                })}
            </div>
        </div>
    );
  };

  const renderDepartmentBar = () => {
    const data = stats.deptData; const maxVal = Math.max(...data.map(d => d.value), 1); const totalWidth = 400; const barWidth = 48; const gap = (totalWidth - (data.length * barWidth)) / (data.length + 1);
    return (
        <div className={`${colors.cardBg} p-10 rounded-[32px] border ${colors.cardBorder} shadow-xl backdrop-blur-md h-full group hover:scale-[1.02] transition-all duration-500`}>
            <h4 className={`text-xs font-semibold uppercase tracking-wider mb-10 text-slate-500 transition-colors`}>III.II {t.area_stats}</h4>
            <div className="w-full h-64 overflow-visible group/chart">
                <svg viewBox={`0 0 ${totalWidth} 260`} className="w-full h-full overflow-visible">
                    <defs>
                        <linearGradient id="deptGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#818cf8" /><stop offset="100%" stopColor="#6366f1" /></linearGradient>
                    </defs>
                    {data.map((d, i) => { 
                        const x = gap + i * (barWidth + gap); const barHeight = (d.value / maxVal) * 140; const y = 190 - barHeight; 
                        return (
                            <g key={i} className="cursor-pointer transition-opacity duration-300 hover:opacity-100 group-hover/chart:opacity-60" onClick={() => handleFilterClick(`${t.area_stats}: ${d.label}`, e => e.khuVuc === d.label)}>
                                <text x={x + barWidth/2} y={y - 12} textAnchor="middle" className={`text-sm font-semibold ${colors.textMain}`} fill="currentColor">{d.value}</text>
                                <path d={`M ${x} ${260} L ${x} ${y+10} Q ${x} ${y} ${x+10} ${y} L ${x+barWidth-10} ${y} Q ${x+barWidth} ${y} ${x+barWidth} ${y+10} L ${x+barWidth} ${260} Z`} fill="url(#deptGrad)" className="transition-all duration-500 hover:fill-indigo-400 drop-shadow-md" />
                                <text x={x + barWidth/2} y={210} textAnchor="end" transform={`rotate(-35, ${x + barWidth/2}, 210)`} className={`text-[10px] font-medium uppercase tracking-wide text-slate-400`} fill="currentColor">{d.label.length > 12 ? d.label.substring(0, 10) + ".." : d.label}</text>
                            </g>
                        ); 
                    })}
                </svg>
            </div>
        </div>
    );
  };

  const renderRoleGenderGrouped = () => {
    const data = stats.roleData; const maxVal = Math.max(...data.map(d => d.male + d.female), 1);
    return (
        <div className={`${colors.cardBg} p-10 rounded-[32px] border ${colors.cardBorder} shadow-xl backdrop-blur-md h-full group hover:scale-[1.02] transition-all duration-500`}>
            <div className="flex justify-between items-start mb-10"><h4 className={`text-xs font-semibold uppercase tracking-wider text-slate-500 transition-colors`}>III.III {t.title_stats}</h4></div>
            <div className="w-full h-64 overflow-visible group/chart">
                <svg viewBox="0 0 400 240" className="w-full h-full overflow-visible">
                    {data.map((d, i) => { 
                        const x = 20 + i * 75; const hM = (d.male / maxVal) * 150; const hF = (d.female / maxVal) * 150; const yF = 170 - hF; const yM = yF - hM; 
                        return (
                            <g key={i} className="cursor-pointer transition-opacity duration-300 hover:opacity-100 group-hover/chart:opacity-60" onClick={() => handleFilterClick(`${t.title_stats}: ${d.label}`, e => e.chucDanh === d.label)}>
                                <rect x={x} y={yM} width="32" height={hM} fill="#3b82f6" rx="4" className="transition-all duration-500 hover:brightness-110" />
                                <rect x={x} y={yF} width="32" height={hF} fill="#ec4899" rx="4" className="transition-all duration-500 hover:brightness-110" />
                                <text x={x + 16} y={190} textAnchor="end" transform={`rotate(-45, ${x + 16}, 190)`} className={`text-[10px] font-medium uppercase tracking-wide text-slate-400`} fill="currentColor">{d.label.substring(0, 12)}</text>
                            </g>
                        ); 
                    })}
                </svg>
            </div>
        </div>
    );
  };

  const renderEducationDonut = () => {
    const data = stats.educationData; const total = data.reduce((sum, item) => sum + item.value, 0); const colorsList = ["#4f46e5", "#7c3aed", "#c026d3", "#6366f1", "#94a3b8"]; const r = 42; const c = 2 * Math.PI * r; let accumulated = 0;
    return (
        <div className={`${colors.cardBg} p-10 rounded-[32px] border ${colors.cardBorder} shadow-xl backdrop-blur-md h-full group hover:scale-[1.02] transition-all duration-500 flex flex-col`}>
            <h4 className={`text-xs font-semibold uppercase tracking-wider mb-10 text-slate-500 transition-colors`}>IV.I {t.education_stats}</h4>
            <div className="flex-grow flex flex-col md:flex-row items-center justify-between gap-12">
                <div className="relative w-56 h-56 flex-shrink-0 group/chart">
                    <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90 drop-shadow-xl">
                        {data.map((item, i) => { 
                            const strokeDash = (item.value / total) * c; const offset = (accumulated / total) * c; accumulated += item.value; 
                            return <circle key={i} cx="50" cy="50" r={r} fill="transparent" stroke={colorsList[i % colorsList.length]} strokeWidth="12" strokeDasharray={`${strokeDash} ${c}`} strokeDashoffset={-offset} className="cursor-pointer transition-all duration-300 hover:stroke-[16] hover:opacity-100 opacity-90" onClick={() => handleFilterClick(`${t.education_stats}: ${item.label}`, e => e.trinhDoHocVan === item.label)} />; 
                        })}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className={`text-5xl font-light tracking-tight ${colors.textMain}`}>{total}</span>
                    </div>
                </div>
                <div className="flex-grow space-y-4 w-full">
                    {data.map((item, i) => (
                        <div key={i} className="flex justify-between items-center cursor-pointer hover:bg-white/40 p-3 rounded-xl transition-colors" onClick={() => handleFilterClick(`${t.education_stats}: ${item.label}`, e => e.trinhDoHocVan === item.label)}>
                            <div className="flex items-center gap-4"><div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: colorsList[i % colorsList.length] }}></div><span className={`text-xs font-semibold uppercase text-slate-500`}>{item.label}</span></div>
                            <span className={`text-sm font-semibold ${colors.textMain}`}>{item.value}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
  };

  const renderLevelHorizontalBar = () => {
    const data = stats.levelData; const maxVal = Math.max(...data.map(d => d.value), 1);
    return (
        <div className={`${colors.cardBg} p-10 rounded-[32px] border ${colors.cardBorder} shadow-xl backdrop-blur-md h-full group hover:scale-[1.02] transition-all duration-500`}>
            <h4 className={`text-xs font-semibold uppercase tracking-wider mb-10 text-slate-500 transition-colors`}>IV.II {t.level_stats}</h4>
            <div className="space-y-6">
                {data.map((item, i) => (
                    <div key={i} className="flex items-center gap-5 cursor-pointer group/bar" onClick={() => handleFilterClick(`${t.level_stats}: ${item.label}`, e => { const raw = e.level?.currentLevel; const val = String(raw || "").trim().toUpperCase(); if (item.label === "L1") return val === '1' || val === 'L1'; if (item.label === "L2") return val === '2' || val === 'L2'; if (item.label === "L3") return val === '3' || val === 'L3'; if (item.label === "L4") return val === '4' || val === 'L4'; if (item.label === "L5") return val === '5' || val === 'L5'; if (item.label === "Không đánh giá") return val === 'KHÔNG ĐÁNH GIÁ' || val === 'KHONG DANH GIA'; return !['1','L1','2','L2','3','L3','4','L4','5','L5','KHÔNG ĐÁNH GIÁ','KHONG DANH GIA'].includes(val); })}>
                        <div className={`w-28 text-right text-[10px] font-medium uppercase tracking-wide text-slate-500 group-hover/bar:text-indigo-500 transition-colors`}>{item.label}</div>
                        <div className={`flex-grow h-2 bg-slate-100/50 rounded-full relative overflow-visible`}>
                            <div className={`absolute top-1/2 -translate-y-1/2 left-0 h-4 bg-gradient-to-r from-violet-400 to-indigo-600 rounded-full transition-all duration-1000 shadow-md group-hover/bar:shadow-indigo-500/30`} style={{ width: `${(item.value / maxVal) * 100}%` }}>
                                <div className="absolute -right-2 -top-6 bg-slate-900 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded opacity-0 group-hover/bar:opacity-100 transition-opacity">{item.value}</div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
  };

  const renderBusRouteList = () => {
    const groupedByRoute = activeEmps.reduce((acc: any[], emp) => { const rawRoute = (emp.phuongTienDiLam?.tuyenXe || '').trim(); const rawStop = (emp.phuongTienDiLam?.diemDonXe || '').trim(); const normalizedRoute = rawRoute.toLowerCase(); const normalizedStop = rawStop.toLowerCase(); const noRoute = !rawRoute || ['-', '0', 'none', 'n/a', ''].includes(normalizedRoute); const noStop = !rawStop || ['-', '0', 'none', 'n/a', ''].includes(normalizedStop); const isSelfSufficient = noRoute && noStop; const routeName = isSelfSufficient ? t.private_transport : (rawRoute || 'CHƯA PHÂN TUYẾN').toUpperCase(); const existing = acc.find(x => x.label === routeName); if (existing) existing.count++; else acc.push({ label: routeName, count: 1 }); return acc; }, []).sort((a, b) => { if (a.label === t.private_transport) return 1; if (b.label === t.private_transport) return -1; return b.count - a.count; });
    const filteredData = groupedByRoute.filter(r => r.label.toLowerCase().includes(routeSearchQuery.toLowerCase()));
    return (<div className={`${colors.cardBg} p-8 md:p-12 rounded-[40px] border ${colors.cardBorder} shadow-2xl backdrop-blur-lg h-full group hover:shadow-xl transition-all duration-700 relative overflow-hidden`}><div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full -mr-16 -mt-16 pointer-events-none"></div><div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-12"><div><h4 className={`text-xs font-semibold uppercase tracking-wider text-slate-500 transition-colors`}>{t.logistics_stats} ({filteredData.length})</h4><p className="text-[10px] font-medium text-slate-400 uppercase mt-2 tracking-wide">{t.route_analysis}</p></div><div className="relative w-full sm:w-80"><input type="text" placeholder={t.search_route_placeholder} value={routeSearchQuery} onChange={(e) => setRouteSearchQuery(e.target.value)} className={`w-full pl-12 pr-4 py-4 bg-slate-50 border-slate-200 border-2 rounded-2xl text-xs font-semibold ${colors.textMain} focus:outline-none focus:border-blue-500 transition-all shadow-inner`} /><div className={`absolute left-4 top-1/2 -translate-y-1/2 ${colors.textMuted}`}><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg></div></div></div><div className="overflow-y-auto max-h-[420px] custom-scrollbar pr-4"><table className="w-full text-left"><thead><tr className={`text-[10px] font-semibold uppercase tracking-wider border-b-2 border-slate-100 text-slate-400`}><th className="pb-6 whitespace-nowrap">{t.route_header}</th><th className="pb-6 text-center whitespace-nowrap">{t.count_header}</th><th className="pb-6 text-right whitespace-nowrap">{t.status_header}</th></tr></thead><tbody className={`divide-y divide-slate-50`}>{filteredData.map((r, i) => (<tr key={`${r.label}-${i}`} className="hover:bg-black/5 transition-all cursor-pointer group/row" onClick={() => handleFilterClick(`${t.route_header}: ${r.label}`, e => { const rawT = (e.phuongTienDiLam?.tuyenXe || '').trim(); const rawS = (e.phuongTienDiLam?.diemDonXe || '').trim(); const isSelf = (!rawT || ['-', '0', '', 'none'].includes(rawT.toLowerCase())) && (!rawS || ['-', '0', '', 'none'].includes(rawS.toLowerCase())); return (isSelf ? t.private_transport : (rawT || 'CHƯA PHÂN TUYẾN').toUpperCase()) === r.label; })}><td className={`py-6 text-sm font-semibold uppercase tracking-tight pr-4 whitespace-nowrap ${colors.textMain}`}>{r.label}{r.label === t.private_transport && <span className="block text-[10px] opacity-50 font-medium mt-1 tracking-wide italic uppercase">Private Transport</span>}</td><td className={`py-6 text-center text-[15px] font-semibold whitespace-nowrap ${colors.textMain}`}>{r.count}</td><td className="py-6 text-right whitespace-nowrap"><span className={`text-[10px] font-semibold px-4 py-2 rounded-lg uppercase tracking-wider shadow-sm ${r.count > 15 ? 'bg-rose-50 text-rose-500 border border-rose-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100'}`}>{r.count > 15 ? t.full_status : t.available_status}</span></td></tr>))}</tbody></table></div></div>);
  };

  const renderOperationsKPI = () => {
    const { totalDepts, newHiresThisYear, resignedThisYearCount, profileIntegrity } = stats.opsKPI; 
    const kpiCardClass = `p-5 rounded-[24px] shadow-lg flex-grow flex flex-col justify-center relative overflow-hidden group transition-all duration-500 hover:scale-[1.03]`;
    return (
        <div className="flex flex-col gap-4 h-full">
            <div className={`bg-slate-900 text-white ${kpiCardClass} cursor-pointer`} onClick={() => setIsGroupSummaryMode(true)}>
                <p className={`text-[10px] font-medium uppercase tracking-wider mb-1 text-slate-400`}>V.II {t.active_depts_label}</p>
                <div className="flex items-baseline gap-2">
                    <span className="text-5xl font-light tracking-tight">{totalDepts}</span>
                    <span className="text-[10px] font-medium uppercase text-slate-300">{t.groups_unit}</span>
                </div>
            </div>
            <div className={`${colors.cardBg} ${kpiCardClass} border ${colors.cardBorder} cursor-pointer`} onClick={() => handleFilterClick(`${t.new_hires_label} ${currentYear}`, e => universalDateParser(e.ngayBatDau)?.getFullYear() === currentYear)}>
                <p className={`text-[10px] font-medium uppercase tracking-wider mb-1 text-slate-500`}>V.III {t.new_hires_label} ({currentYear})</p>
                <div className="flex items-baseline gap-2">
                    <span className={`text-4xl font-light tracking-tight ${colors.textMain}`}>+{newHiresThisYear}</span>
                    <span className={`text-[10px] font-medium text-amber-500`}>{t.pers_unit}</span>
                </div>
            </div>
            <div className={`${colors.cardBg} ${kpiCardClass} border ${colors.cardBorder} cursor-pointer`} onClick={() => handleFilterClick(`${t.resigned_label} ${currentYear}`, e => e?.tinhTrangLamViec?.tinhTrang === 'Đã nghỉ việc' && universalDateParser(e?.tinhTrangLamViec?.ngayNghiViec)?.getFullYear() === currentYear, employees)}>
                <p className={`text-[10px] font-medium uppercase tracking-wider mb-1 text-slate-500`}>V.III-B {t.resigned_label} ({currentYear})</p>
                <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-light text-rose-500 tracking-tight">-{resignedThisYearCount}</span>
                    <span className="text-[10px] font-medium text-rose-400">{t.pers_unit}</span>
                </div>
            </div>
            <div className={`${colors.cardBg} ${kpiCardClass} border ${colors.cardBorder}`}>
                <p className={`text-[10px] font-medium uppercase tracking-wider mb-1 text-slate-500`}>V.IV {t.profile_integrity_label}</p>
                <div className="flex items-baseline gap-2">
                    <span className={`text-4xl font-light tracking-tight ${colors.textMain}`}>{profileIntegrity.toFixed(1)}%</span>
                </div>
                <div className={`mt-3 h-1.5 w-full bg-slate-50 rounded-full overflow-hidden`}>
                    <div className={`h-full bg-blue-500 transition-all duration-1000`} style={{ width: `${profileIntegrity}%` }}></div>
                </div>
            </div>
        </div>
    );
  };

  const renderHighlights = () => {
      const allEvents = [...stats.birthdays.map(e => ({ ...e, eventType: 'birthday' as const })), ...stats.anniversaries.map(e => ({ ...e, eventType: 'anniversary' as const }))];
      return (<div className={`${colors.cardBg} lg:col-span-3 p-10 rounded-[32px] shadow-xl border ${colors.cardBorder} backdrop-blur-md flex flex-col h-full overflow-hidden`}><div className="flex flex-col gap-5 mb-8"><h3 className={`text-xs font-semibold uppercase tracking-wider text-slate-500`}>{t.highlights}</h3><div className={`flex p-1.5 rounded-xl border self-start bg-slate-50 border-slate-100`}>{[ { id: 'day', label: t.today }, { id: 'week', label: t.this_week }, { id: 'month', label: t.this_month } ].map(tab => (<button key={tab.id} onClick={() => setEventTab(tab.id as any)} className={`px-4 py-2 rounded-lg text-[10px] font-semibold uppercase tracking-wide transition-all whitespace-nowrap ${eventTab === tab.id ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-500'}`}>{tab.label}</button>))}</div></div><div className="space-y-4 flex-grow overflow-y-auto pr-2 custom-scrollbar max-h-[340px]">{allEvents.length > 0 ? allEvents.map((e, idx) => { const isBday = e.eventType === 'birthday'; const date = universalDateParser(isBday ? e.ngaySinh : e.ngayBatDau); return (<div key={`${e.eventType}-${e.ID_NhanVien}-${idx}`} onClick={() => onOpenGreeting?.(e, e.eventType)} className={`flex items-center gap-4 p-4 rounded-2xl border transition-all cursor-pointer group animate-in slide-in-from-right duration-300 hover:bg-white/50`} style={{ animationDelay: `${idx * 50}ms` }}><div className={`w-12 h-12 rounded-full flex items-center justify-center shadow-sm group-hover:rotate-12 transition-transform text-xl ${isBday ? 'bg-pink-50' : 'bg-blue-50'}`}>{isBday ? '🎂' : '🎖️'}</div><div className="flex-1 min-w-0"><p className={`text-sm font-semibold uppercase truncate tracking-tight whitespace-nowrap ${colors.textMain}`}>{e.hoTen}</p><p className={`text-[10px] font-medium uppercase tracking-wide whitespace-nowrap mt-1 ${isBday ? 'text-pink-500' : 'text-blue-500'}`}>{isBday ? t.birthday_anniv : t.work_anniv} • {date?.toLocaleDateString(language === 'vi' ? 'vi-VN' : 'ko-KR', {day:'numeric', month:'numeric'})}</p></div></div>); }) : (<div className="h-full flex flex-col items-center justify-center py-10 opacity-30 text-center space-y-4"><div className="text-4xl">✨</div><p className={`text-[10px] font-medium uppercase tracking-widest text-slate-500`}>{t.no_events}</p></div>)}</div></div>);
  };

  const renderGroupSummaryModal = () => {
    if (!isGroupSummaryMode) return null; const modalBg = 'bg-white'; const filteredRows = groupSummaryData.rows.filter(row => row.name.toLowerCase().includes(modalSearchQuery.toLowerCase())); const visibleTotal = filteredRows.reduce((acc, row) => ({ a: acc.a + row.a, b: acc.b + row.b, office: acc.office + row.office, total: acc.total + row.total }), { a: 0, b: 0, office: 0, total: 0 });
    return (<div className="fixed inset-0 z-[100] flex items-center justify-center p-2 md:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300 no-print"><div className={`${modalBg} rounded-[24px] md:rounded-[28px] w-[98%] md:max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl animate-in zoom-in duration-300 border`}><div className={`p-4 md:p-8 border-b border-slate-100 flex justify-between items-center`}><div><h3 className={`text-lg md:text-2xl font-semibold tracking-tight uppercase text-slate-900`}>{t.active_depts_label}</h3><p className={`text-[10px] md:text-sm font-medium mt-0.5 md:mt-1 ${colors.textMuted}`}>Thống kê quân số thời gian thực</p></div><button onClick={closeModals} className={`p-2 rounded-full transition-colors ${colors.textMuted}`}><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button></div><div className={`p-3 md:p-4 border-b bg-slate-50 border-slate-100`}><div className="relative"><input type="text" value={modalSearchQuery} onChange={(e) => setModalSearchQuery(e.target.value)} placeholder={language === 'vi' ? "Tìm nhanh tên nhóm..." : "그룹명 검색..."} className={`w-full pl-10 pr-10 py-3 rounded-2xl text-[12px] md:text-sm font-semibold border-2 transition-all outline-none bg-white border-slate-200 focus:border-blue-500`} /><div className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${colors.textMuted}`}><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeWidth="3"/></svg></div>{modalSearchQuery && (<button onClick={() => setModalSearchQuery('')} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M6 18L18 6M6 6l12 12" strokeWidth="3"/></svg></button>)}</div></div><div className="flex-grow overflow-x-auto custom-scrollbar"><table className="w-full text-left border-collapse"><thead><tr className={`sticky top-0 bg-slate-50 text-slate-400 text-[9px] md:text-[10px] font-semibold uppercase tracking-widest border-b border-slate-100 z-10`}><th className="px-3 md:px-8 py-4 md:py-5 whitespace-nowrap">Danh sách các nhóm</th><th className="px-2 md:px-6 py-4 md:py-5 text-center whitespace-nowrap">Ca A</th><th className="px-2 md:px-6 py-4 md:py-5 text-center whitespace-nowrap">Ca B</th><th className="px-2 md:px-6 py-4 md:py-5 text-center whitespace-nowrap">Hành chính</th><th className="px-3 md:px-8 py-4 md:py-5 text-right whitespace-nowrap">Tổng cộng</th></tr></thead><tbody className={`divide-y divide-slate-50`}>{filteredRows.map(row => (<tr key={row.name} className="group hover:bg-black/5 cursor-pointer transition-colors" onClick={() => handleFilterClick(`Nhóm: ${row.name}`, e => e.khuVuc === row.name)}><td className="px-3 md:px-8 py-3 md:py-4 whitespace-nowrap font-semibold uppercase tracking-tight text-[11px] md:text-[13px]"><span className={colors.textMain}>{row.name}</span></td><td className={`px-2 md:px-6 py-3 md:py-4 text-center font-medium text-[12px] md:text-[14px] ${colors.textMain}`}>{row.a}</td><td className={`px-2 md:px-6 py-3 md:py-4 text-center font-medium text-[12px] md:text-[14px] ${colors.textMain}`}>{row.b}</td><td className={`px-2 md:px-6 py-3 md:py-4 text-center font-medium text-[12px] md:text-[14px] ${colors.textMain}`}>{row.office}</td><td className="px-3 md:px-8 py-3 md:py-4 text-right"><span className={`text-[13px] md:text-[15px] font-semibold text-blue-600`}>{row.total}</span></td></tr>))}</tbody><tfoot className={`sticky bottom-0 bg-slate-900 text-white border-t border-slate-800`}><tr className="font-semibold uppercase text-[10px] md:text-[12px] tracking-widest"><td className="px-3 md:px-8 py-4 md:py-5">TỔNG HIỂN THỊ ({filteredRows.length})</td><td className="px-2 md:px-6 py-4 md:py-5 text-center">{visibleTotal.a}</td><td className="px-2 md:px-6 py-4 md:py-5 text-center">{visibleTotal.b}</td><td className="px-2 md:px-6 py-4 md:py-5 text-center">{visibleTotal.office}</td><td className="px-3 md:px-8 py-4 md:py-5 text-right text-base md:text-lg">{visibleTotal.total}</td></tr></tfoot></table></div></div></div>);
  };

  const renderListModal = () => {
    if (!selectedData) return null; const modalBg = 'bg-white'; const isRouteList = selectedData.title.includes(t.route_header); const isResignedList = selectedData.title.includes(t.resigned_label); const isGroupDetail = selectedData.title.startsWith("Nhóm:"); const filteredList = selectedData.list.filter(e => e.hoTen.toLowerCase().includes(modalSearchQuery.toLowerCase()) || String(e.ID_NhanVien).includes(modalSearchQuery));
    return (<div className="fixed inset-0 z-[110] flex items-center justify-center p-2 md:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300 no-print"><div id="print-section" className={`${modalBg} rounded-[24px] md:rounded-[28px] w-[98%] md:max-w-6xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl animate-in zoom-in duration-300 border`}><div className={`p-4 md:p-8 border-b border-slate-100 flex justify-between items-center no-print`}><div className="min-w-0 pr-4"><h3 className={`text-lg md:text-2xl font-semibold tracking-tight uppercase truncate text-slate-900`}>{selectedData.title}</h3><p className={`text-[10px] md:text-sm font-medium mt-0.5 md:mt-1 ${colors.textMuted}`}>{filteredList.length} / {selectedData.list.length} {t.list_label}</p></div><div className="flex items-center gap-2 shrink-0"><button onClick={handleExportExcel} className={`flex items-center gap-2 px-3 md:px-5 py-2 md:py-2.5 rounded-xl text-[9px] md:text-[10px] font-semibold uppercase tracking-wider transition-all bg-slate-50 text-slate-700`}><span className="hidden sm:inline">{t.export_excel_btn}</span><span className="sm:hidden">EXCEL</span></button><button onClick={() => setSelectedData(null)} className={`p-1.5 rounded-full transition-colors ${colors.textMuted}`}><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button></div></div><div className={`p-3 md:p-4 border-b bg-slate-50 border-slate-100`}><div className="relative"><input type="text" value={modalSearchQuery} onChange={(e) => setModalSearchQuery(e.target.value)} placeholder={language === 'vi' ? "Tìm theo tên hoặc ID nhân viên..." : "성명 hoặc 사번으로 검색..."} className={`w-full pl-10 pr-10 py-3 rounded-2xl text-[12px] md:text-sm font-semibold border-2 transition-all outline-none bg-white border-slate-200 focus:border-blue-500`} /><div className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${colors.textMuted}`}><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeWidth="3"/></svg></div>{modalSearchQuery && (<button onClick={() => setModalSearchQuery('')} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M6 18L18 6M6 6l12 12" strokeWidth="3"/></svg></button>)}</div></div><div className="flex-grow overflow-x-auto custom-scrollbar"><table className="w-full text-left border-collapse"><thead><tr className={`sticky top-0 bg-slate-50 text-slate-400 text-[9px] md:text-[10px] font-semibold uppercase tracking-widest border-b border-slate-100 z-10`}><th className="px-3 md:px-8 py-4 md:py-5 whitespace-nowrap">ID</th><th className="px-3 md:px-6 py-4 md:py-5 whitespace-nowrap">{t.full_name}</th>{isRouteList ? (<th className="px-3 md:px-8 py-4 md:py-5 whitespace-nowrap">{t.diemDonXe}</th>) : isResignedList ? (<><th className="px-3 md:px-6 py-4 md:py-5 whitespace-nowrap uppercase">{t.shift_short} / {t.area_stats}</th><th className="px-3 md:px-6 py-4 md:py-5 whitespace-nowrap uppercase">{t.join_date}</th><th className="px-3 md:px-6 py-4 md:py-5 whitespace-nowrap uppercase">{language === 'vi' ? 'NGÀY NGHỈ' : 'RESIGN'}</th><th className="px-3 md:px-6 py-4 md:py-5 whitespace-nowrap uppercase">{language === 'vi' ? 'TỔNG THỜI GIAN' : 'TENURE'}</th><th className="px-3 md:px-6 py-4 md:py-5 whitespace-nowrap uppercase">{language === 'vi' ? 'LÝ DO' : 'REASON'}</th></>) : (<><th className="px-3 md:px-6 py-4 md:py-5 whitespace-nowrap uppercase">{isGroupDetail ? (language === 'vi' ? 'NHÓM' : 'GROUP') : t.title_stats + ' / ' + t.area_stats}</th><th className="px-3 md:px-8 py-4 md:py-5 whitespace-nowrap uppercase">{t.shift_label}</th><th className="px-3 md:px-8 py-4 md:py-5 whitespace-nowrap uppercase">{t.status}</th></>)}</tr></thead><tbody className={`divide-y divide-slate-50`}>{filteredList.map(e => (<tr key={e.ID_NhanVien} onClick={() => onShowHUD?.(e)} className="group hover:bg-black/5 cursor-pointer transition-colors"><td className="px-3 md:px-8 py-3 md:py-4 whitespace-nowrap"><span className={`text-[10px] md:text-[11px] font-semibold text-blue-600`}>{e.ID_NhanVien}</span></td><td className="px-3 md:px-6 py-3 md:py-4 whitespace-nowrap"><div className="flex items-center gap-2 md:gap-3"><div className="w-6 h-6 md:w-7 md:h-7 rounded-full bg-white/5 flex-shrink-0 overflow-hidden border border-white/10"><AvatarLoader key={String(e.ID_NhanVien)} empId={String(e.ID_NhanVien)} fullName={e.hoTen} className="w-full h-full object-cover" /></div><span className={`text-[11px] md:text-[12px] font-semibold uppercase tracking-tight ${colors.textMain}`}>{e.hoTen}</span></div></td>{isRouteList ? (<td className="px-3 md:px-8 py-3 md:py-4 whitespace-nowrap"><span className={`text-[10px] md:text-[11px] font-medium uppercase tracking-tight ${colors.textMain}`}>{e.phuongTienDiLam?.diemDonXe || 'N/A'}</span></td>) : isResignedList ? (<><td className="px-3 md:px-6 py-3 md:py-4 whitespace-nowrap"><span className={`text-[10px] md:text-[11px] font-medium ${colors.textMuted}`}>{e.caLamViec} • {e.khuVuc}</span></td><td className="px-3 md:px-6 py-3 md:py-4 whitespace-nowrap"><span className={`text-[10px] md:text-[11px] font-medium ${colors.textMuted}`}>{formatDate(e.ngayBatDau)}</span></td><td className="px-3 md:px-6 py-3 md:py-4 whitespace-nowrap"><span className="text-[10px] md:text-[11px] font-semibold text-rose-500">{formatDate(e.tinhTrangLamViec?.ngayNghiViec)}</span></td><td className="px-3 md:px-6 py-3 md:py-4 whitespace-nowrap"><span className={`text-[10px] md:text-[11px] font-medium uppercase ${colors.textMain}`}>{calculateTenure(e.ngayBatDau, e.tinhTrangLamViec?.ngayNghiViec)}</span></td><td className="px-3 md:px-6 py-3 md:py-4 whitespace-nowrap"><span className="text-[9px] md:text-[10px] italic font-medium text-slate-400 truncate max-w-[150px] md:max-w-[250px] inline-block align-middle" title={e.tinhTrangLamViec?.lyDoNghiViec}>{e.tinhTrangLamViec?.lyDoNghiViec || 'N/A'}</span></td></>) : (<><td className="px-3 md:px-6 py-3 md:py-4 whitespace-nowrap"><span className={`text-[10px] md:text-[11px] font-medium ${colors.textMuted}`}>{isGroupDetail ? e.khuVuc : (e.chucDanh + ' • ' + e.khuVuc)}</span></td><td className="px-3 md:px-8 py-3 md:py-4 whitespace-nowrap"><span className={`text-[10px] md:text-[11px] font-medium ${colors.textMuted}`}>{e.caLamViec}</span></td><td className="px-3 md:px-8 py-3 md:py-4 whitespace-nowrap"><span className={`text-[8px] md:text-[9px] font-semibold px-1.5 md:px-2 py-0.5 rounded uppercase border ${e.tinhTrangLamViec.tinhTrang === 'Đang làm việc' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : e.tinhTrangLamViec.tinhTrang === 'Đã nghỉ việc' ? 'bg-rose-50 text-rose-700 border-rose-100' : 'bg-slate-50 text-slate-500 border-slate-100'}`}>{e.tinhTrangLamViec.tinhTrang}</span></td></>)}</tr>))}</tbody></table>{filteredList.length === 0 && (<div className="py-20 text-center flex flex-col items-center justify-center opacity-30 grayscale"><div className="text-5xl mb-4">🔎</div><p className="text-sm font-semibold uppercase tracking-widest">{t.no_matching_data}</p></div>)}</div></div></div>);
  };

  const renderDetailModal = () => {
    if (!viewingEmployee) return null; const modalBg = 'bg-white'; const isMobile = typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    return (<div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/90 backdrop-blur-lg animate-in fade-in duration-300 no-print"><div className={`${modalBg} rounded-[40px] w-full max-w-lg overflow-hidden shadow-2xl border`}><div ref={cardCaptureRef} className="p-10 flex flex-col items-center text-center"><div className="w-32 h-32 rounded-3xl overflow-hidden mb-8 border-4 border-white/10 shadow-xl"><AvatarLoader empId={String(viewingEmployee.ID_NhanVien)} fullName={viewingEmployee.hoTen} className="w-full h-full object-cover" /></div><h3 className={`text-3xl font-semibold uppercase tracking-tight mb-2 ${colors.textMain}`}>{viewingEmployee.hoTen}</h3><p className={`text-sm font-medium uppercase tracking-widest mb-8 ${colors.textMuted}`}>{viewingEmployee.boPhan} • {viewingEmployee.chucDanh} • {viewingEmployee.khuVuc}</p><div className="grid grid-cols-2 gap-4 w-full mb-10"><div className={`p-4 rounded-2xl bg-slate-50`}><p className="text-[10px] font-medium text-slate-400 uppercase mb-1">{t.id_nv_label}</p><p className={`text-sm font-semibold ${colors.textMain}`}>{viewingEmployee.ID_NhanVien}</p></div><div className={`p-4 rounded-2xl bg-slate-50`}><p className="text-[10px] font-medium text-slate-400 uppercase mb-1">{t.shift_label}</p><p className={`text-sm font-semibold ${colors.textMain}`}>{viewingEmployee.caLamViec}</p></div></div></div><div className="px-10 pb-10 flex gap-4 w-full no-print"><button onClick={handleActionOnModal} disabled={isCapturing} className={`flex-1 py-4 rounded-2xl font-semibold uppercase tracking-widest transition-all shadow-lg flex items-center justify-center gap-2 bg-blue-600 text-white active:scale-95`}>{isCapturing ? '...' : (isMobile ? t.share_photo : t.save_photo)}</button><button onClick={() => setViewingEmployee(null)} className={`flex-1 py-4 rounded-2xl font-semibold uppercase tracking-widest bg-slate-100 text-slate-600 active:scale-95`}>{t.close}</button></div></div></div>);
  };

  if (!isClient) return <div className="p-10 text-slate-400 font-medium italic">Initializing Strategic Core...</div>;

  return (
    <div className={`min-h-screen relative overflow-hidden bg-[#f0f4f8]`}>
      {/* Background Blobs for Glassmorphism */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-blue-400/20 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-purple-400/20 blur-[120px] pointer-events-none"></div>

      <div className="relative z-10 max-w-[1600px] mx-auto p-4 md:p-8 space-y-6 pb-24">
        {/* Header Bar */}
        <div className={`flex flex-col md:flex-row justify-between items-center gap-6 p-8 rounded-[32px] border shadow-lg no-print ${colors.cardBg} ${colors.cardBorder}`}>
            <div className="flex flex-col gap-4">
                <div className="flex flex-col">
                    <h2 className={`text-xs font-semibold uppercase tracking-wider text-slate-500`}>{t.operational_tools}</h2>
                    <p className={`text-[10px] font-medium mt-1 tracking-wide text-slate-400 uppercase`}>{t.sync_data_text} {currentYear}</p>
                </div>
                {userDept === 'All' && (
                    <div className={`flex p-1.5 rounded-2xl border shadow-inner overflow-x-auto max-w-full bg-slate-100/50 border-white/20`}>
                        <button onClick={() => setDeptFilter('All')} className={`px-5 py-2 rounded-xl text-[10px] font-semibold uppercase transition-all tracking-widest flex items-center gap-2 whitespace-nowrap ${deptFilter === 'All' ? 'bg-white shadow-md text-blue-600' : 'text-slate-500 hover:bg-white/50'}`}><span className={`w-2 h-2 rounded-full bg-slate-400`}></span> {t.all_dept}</button>
                        {['Sub EQM', 'Sub Assy', 'IQC', 'BV Thu Cuc'].map(dept => (<button key={dept} onClick={() => setDeptFilter(dept)} className={`px-5 py-2 rounded-xl text-[10px] font-semibold uppercase transition-all tracking-widest flex items-center gap-2 whitespace-nowrap ${deptFilter === dept ? 'bg-white shadow-md text-blue-600' : 'text-slate-500 hover:bg-white/50'}`}>{dept.toUpperCase()}</button>))}
                    </div>
                )}
            </div>
        </div>
        
        {/* Bento Grid Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 auto-rows-min">
          
          {/* Row 1: Hero Stats */}
          <div className={`${colors.cardBg} lg:col-span-3 p-10 rounded-[32px] shadow-xl border ${colors.cardBorder} flex flex-col justify-center relative overflow-hidden group transition-all duration-500 hover:shadow-2xl hover:-translate-y-1 animate-in fade-in slide-in-from-bottom-8 duration-700 fill-mode-backwards`}>
              <div className={`absolute top-0 right-0 w-48 h-48 bg-blue-500/10 rounded-full -mr-16 -mt-16 transition-transform duration-700 group-hover:scale-150 group-hover:rotate-12`}></div>
              <p className={`text-xs font-semibold uppercase tracking-wider mb-6 relative z-10 text-slate-500 transition-colors group-hover:text-blue-500`}>{t.total_power}</p>
              <div className="flex flex-col relative z-10">
                  <div className="flex items-baseline gap-4">
                      <h2 className={`text-7xl font-light tracking-tight drop-shadow-sm leading-none ${colors.textMain} transition-all group-hover:scale-105 origin-left`}>{stats.total}</h2>
                      <div className="flex flex-col mb-4">
                          <span className={`font-medium text-xl flex items-center ${stats.currentGrowthPercent >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{stats.currentGrowthPercent >= 0 ? '↑' : '↓'}</span>
                          <span className={`font-medium text-xs ${stats.currentGrowthPercent >= 0 ? 'text-emerald-600/80' : 'text-rose-600/80'}`}>{Math.abs(stats.currentGrowthPercent).toFixed(1)}%</span>
                      </div>
                  </div>
              </div>
              <div className="flex flex-col gap-3 relative z-10 mt-8">
                  <div className={`bg-slate-900 text-white py-5 px-6 rounded-[24px] shadow-lg flex flex-col items-center justify-center group-hover:shadow-blue-500/30 transition-shadow duration-500`}>
                      <span className="text-[10px] font-medium uppercase tracking-wide leading-tight text-slate-300">{t.currently_active}</span>
                      <span className="text-sm font-semibold uppercase tracking-wider mt-1 flex items-center gap-2">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                        </span>
                        100%
                      </span>
                  </div>
                  <p className={`text-[10px] font-medium uppercase text-center tracking-wide mt-2 text-slate-400`}>{t.maternity_include.replace('{n}', stats.maternityCount.toString())}</p>
              </div>
          </div>

          <div className={`${colors.cardBg} lg:col-span-6 p-10 rounded-[32px] shadow-xl border ${colors.cardBorder} relative overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-700 delay-100 fill-mode-backwards`}>
              <div className="flex justify-between items-center mb-6">
                  <h3 className={`text-xs font-semibold uppercase tracking-wider ${colors.textMuted}`}>{t.growth_timeline}</h3>
              </div>
              <div className="relative h-64 w-full group px-4">
                  <svg viewBox="0 0 800 180" className="w-full h-full overflow-visible" preserveAspectRatio="none">
                      <line x1="0" y1="130" x2="800" y2="130" stroke={'#e2e8f0'} strokeWidth="2" />
                      <path d={`M 0 130 L ${stats.growthData.map((d, i) => `${(i * 88.8)} ${130 - (d.count / 220 * 100)}`).join(' L ')} L 800 130 Z`} fill="url(#growthGradient)" opacity="0.1" className="transition-opacity duration-500 group-hover:opacity-20" />
                      <defs><linearGradient id="growthGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={colors.chartLine} /><stop offset="100%" stopColor="transparent" /></linearGradient></defs>
                      <path d={`M ${stats.growthData.map((d, i) => `${(i * 88.8)} ${130 - (d.count / 220 * 100)}`).join(' L ')}`} fill="none" stroke={colors.chartLine} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="animate-draw drop-shadow-md" />
                      {stats.growthData.map((d, i) => { 
                          const x = i * 88.8; const y = 130 - (d.count / 220 * 100); const isCurrent = d.year === currentYear.toString(); 
                          const labelFill = isCurrent ? colors.textMain : colors.textMuted; 
                          const growthColor = d.percent > 0 ? '#10b981' : (d.percent < 0 ? '#f43f5e' : '#94a3b8'); 
                          return (<g key={d.year} className="group/point cursor-pointer transition-transform duration-300 hover:scale-110 origin-center" onClick={() => handleFilterClick(`${t.year_prefix} ${d.year} List`, e => universalDateParser(e.ngayBatDau)?.getFullYear() === parseInt(d.year))}><circle cx={x} cy={y} r={isCurrent ? 6 : 3} fill={isCurrent ? colors.textMain : colors.chartLine} className="transition-all duration-300 group-hover/point:r-8" /><text x={x} y={y - 12} textAnchor="middle" className={`${isCurrent ? "text-xs font-semibold" : "text-[10px] font-medium"} transition-all duration-300 group-hover/point:-translate-y-2`} fill={labelFill}>{d.count}</text>{i > 0 && (<text x={x} y={y - 26} textAnchor="middle" className="text-[10px] font-medium opacity-0 group-hover/point:opacity-100 transition-opacity duration-300" fill={growthColor}>{d.percent > 0 ? '+' : ''}{d.percent.toFixed(1)}%</text>)}<text x={x} y={155} textAnchor="middle" className={`text-[10px] font-medium uppercase tracking-wide fill-slate-400 transition-colors group-hover/point:fill-blue-500`}>{d.year}</text></g>); 
                      })}
                  </svg>
              </div>
          </div>

          <div className="lg:col-span-3 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200 fill-mode-backwards">
            {renderHighlights()}
          </div>

          {/* Row 2: KPI & Demographics */}
          <div className="lg:col-span-6 grid grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300 fill-mode-backwards">
             {/* Operations KPI - Moved here for better visibility */}
             <div className="col-span-2 h-full">
                {renderOperationsKPI()}
             </div>
          </div>

          <div className="lg:col-span-3 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-400 fill-mode-backwards">
              {renderGenderDonut()}
          </div>
          <div className="lg:col-span-3 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-500 fill-mode-backwards">
              {renderAgeStackedBar()}
          </div>

          {/* Row 3: Structure & Quality */}
          <div className="lg:col-span-4 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-[600ms] fill-mode-backwards">
              {renderSeniorityGroupedBar()}
          </div>
          <div className="lg:col-span-4 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-[700ms] fill-mode-backwards">
              {renderShiftHorizontalBar()}
          </div>
          <div className="lg:col-span-4 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-[800ms] fill-mode-backwards">
              {renderDepartmentBar()}
          </div>

          {/* Row 4: More Details */}
          <div className="lg:col-span-4 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-[900ms] fill-mode-backwards">
              {renderRoleGenderGrouped()}
          </div>
          <div className="lg:col-span-4 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-[1000ms] fill-mode-backwards">
              {renderEducationDonut()}
          </div>
          <div className="lg:col-span-4 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-[1100ms] fill-mode-backwards">
              {renderLevelHorizontalBar()}
          </div>

          {/* Row 5: Logistics */}
          <div className="lg:col-span-12 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-[1200ms] fill-mode-backwards">
              {renderBusRouteList()}
          </div>

        </div>
        
        {renderGroupSummaryModal()}
        {renderListModal()}
        {renderDetailModal()}
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 20px; }
        .animate-draw { stroke-dasharray: 1000; stroke-dashoffset: 1000; animation: draw 4s ease-out forwards; }
        @keyframes draw { to { stroke-dashoffset: 0; } }
      `}</style>
    </div>
  );
}

export default Dashboard;

import React, { useState, useMemo, useEffect } from 'react';
import { Employee, DailyAbsenceLog, DailyOTLog, AbsenceType, UserRole, Language } from '../types';
import { getTodayYYYYMMDD, formatDate } from '../utils/helpers';
import { translations } from '../utils/translations';
import ConfirmationModal from './ConfirmationModal';

interface LogAbsencePageProps {
    employees: Employee[];
    dailyAbsences: DailyAbsenceLog[];
    dailyOTLogs: DailyOTLog[];
    onAddAbsences: (entries: { id: string, type: AbsenceType, notes: string }[]) => void;
    onRemoveAbsence: (logId: string) => void;
    onAddOT: (entries: { id: string, hours: number, notes: string }[]) => void;
    onRemoveOT: (logId: string) => void;
    userRole: UserRole;
    language: Language;
    isSyncing?: boolean;
    syncStatus?: 'idle' | 'saving' | 'refreshing';
    userDept?: string;
    onRefresh?: () => void;
    onClearAbsenceList?: () => void;
    onClearOTList?: () => void;
    onShowHUD?: (emp: Employee) => void;
}

const AvatarLoader: React.FC<{ empId: string, fullName: string, className?: string }> = ({ empId, fullName, className }) => {
    const rawId = String(empId).replace(/\.0$/, '').trim();
    const isPureNumeric = /^\d+$/.test(rawId);
    const cleanId = isPureNumeric ? rawId.padStart(7, '0').slice(0, 7) : rawId;
    const jpgUrl = `https://res.cloudinary.com/dvpm6xrh7/image/upload/${cleanId}.jpg`;
    const pngUrl = `https://res.cloudinary.com/dvpm6xrh7/image/upload/${cleanId}.png`;
    const [imgSrc, setImgSrc] = useState<string>(jpgUrl);
    const [retryCount, setRetryCount] = useState(0);
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        setImgSrc(jpgUrl);
        setRetryCount(0);
        setHasError(false);
    }, [empId, jpgUrl]);

    const handleError = () => {
        if (retryCount === 0) {
            setImgSrc(pngUrl);
            setRetryCount(1);
        } else {
            setHasError(true);
        }
    };

    if (hasError) {
        return (
            <div className={`${className} bg-slate-100 flex items-center justify-center text-slate-300 font-black text-[9px] select-none uppercase`}>
                {fullName.substring(0, 1).toUpperCase()}
            </div>
        );
    }
    return <img src={imgSrc} alt={fullName} className={className} onError={handleError} />;
};

const LogAbsencePage: React.FC<LogAbsencePageProps> = ({ 
    employees, 
    dailyAbsences, 
    dailyOTLogs,
    onAddAbsences, 
    onRemoveAbsence, 
    onAddOT,
    onRemoveOT,
    userRole, 
    language, 
    isSyncing, 
    syncStatus = 'idle',
    userDept = 'All', 
    onRefresh,
    onClearAbsenceList,
    onClearOTList,
    onShowHUD
}) => {
    const [absentIdInput, setAbsentIdInput] = useState('');
    const [absenceType, setAbsenceType] = useState<AbsenceType>('Nghỉ không lý do');
    const [absentNotes, setAbsentNotes] = useState('');
    
    const [otIdInput, setOtIdInput] = useState('');
    const [otHoursInput, setOtHoursInput] = useState(2);
    const [otNotes, setOtNotes] = useState('');

    const [validationMessage, setValidationMessage] = useState<{ text: string, type: 'error' | 'success' | 'warning' } | null>(null);
    const [confirmAction, setConfirmAction] = useState<'CLEAR_ABSENT' | 'CLEAR_OT' | null>(null);

    const t = translations[language];
    const today = getTodayYYYYMMDD();
    const isAdmin = userRole === 'admin';
    
    const targetEmployees = useMemo(() => {
        return employees.filter(e => {
            const isNotRetired = e.tinhTrangLamViec.tinhTrang !== 'Đã nghỉ việc';
            if (userDept === 'All') return isNotRetired;
            const matchesDept = e.boPhan === userDept || 
                               (userDept === 'IQC' && (e.boPhan === 'PQC' || e.boPhan === 'IQC')) ||
                               (userDept === 'Sub EQM' && (e.boPhan === 'EQM' || e.boPhan === 'Sub EQM'));
            return isNotRetired && matchesDept;
        });
    }, [employees, userDept]);

    const targetIdSet = useMemo(() => 
        new Set(targetEmployees.map(e => String(e.ID_NhanVien).replace(/\.0$/, '').trim())),
    [targetEmployees]);

    const stats = useMemo(() => {
        const absenteesToday = dailyAbsences.filter(log => log.date === today && targetIdSet.has(String(log.employeeId).replace(/\.0$/, '').trim()));
        const otToday = dailyOTLogs.filter(log => log.date === today && targetIdSet.has(String(log.employeeId).replace(/\.0$/, '').trim()));

        const normalizeShift = (val: string) => {
            const s = String(val || "").trim().toUpperCase();
            if (s === 'CA A' || s === 'A') return 'Ca A';
            if (s === 'CA B' || s === 'B') return 'Ca B';
            return 'Hành chính';
        };

        const shiftKeys = ["Ca A", "Ca B", "Hành chính"];
        const shiftData = shiftKeys.map(s => {
            const empsInShift = targetEmployees.filter(e => normalizeShift(e.caLamViec) === s);
            const totalInShift = empsInShift.length;
            const dailyAbsentCount = absenteesToday.filter(a => {
                const emp = targetEmployees.find(e => String(e.ID_NhanVien).replace(/\.0$/, '').trim() === String(a.employeeId).replace(/\.0$/, '').trim());
                return emp && normalizeShift(emp.caLamViec) === s;
            }).length;
            const maternityInShift = empsInShift.filter(e => e.tinhTrangLamViec.tinhTrang === 'Nghỉ sinh').length;
            const koreanInShift = empsInShift.filter(e => e.chucDanh === 'Korean Manager').length;
            const working = Math.max(0, totalInShift - dailyAbsentCount - maternityInShift - koreanInShift);
            const expectedForce = totalInShift - maternityInShift - koreanInShift;
            const rate = expectedForce > 0 ? (working / expectedForce) * 100 : 0;
            return { name: s, total: totalInShift, absent: dailyAbsentCount, working, rate, maternity: maternityInShift, korean: koreanInShift };
        });

        const totalHeadcount = targetEmployees.length;
        const totalDailyAbsent = absenteesToday.length;
        const totalMaternity = targetEmployees.filter(e => e.tinhTrangLamViec.tinhTrang === 'Nghỉ sinh').length;
        const totalKorean = targetEmployees.filter(e => e.chucDanh === 'Korean Manager').length;
        const totalWorking = Math.max(0, totalHeadcount - totalDailyAbsent - totalMaternity - totalKorean);
        const totalRate = (totalHeadcount - totalMaternity - totalKorean) > 0 ? (totalWorking / (totalHeadcount - totalMaternity - totalKorean)) * 100 : 0;

        const absenceByKhuVuc: Record<string, number> = {};
        absenteesToday.forEach(log => {
            const emp = targetEmployees.find(e => String(e.ID_NhanVien).replace(/\.0$/, '').trim() === String(log.employeeId).replace(/\.0$/, '').trim());
            if (emp) {
                const kv = (emp.khuVuc || 'Khác').trim().toUpperCase();
                absenceByKhuVuc[kv] = (absenceByKhuVuc[kv] || 0) + 1;
            }
        });
        const absenceBreakdown = Object.entries(absenceByKhuVuc).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);

        const otByKhuVuc: Record<string, number> = {};
        otToday.forEach(log => {
            const emp = targetEmployees.find(e => String(e.ID_NhanVien).replace(/\.0$/, '').trim() === String(log.employeeId).replace(/\.0$/, '').trim());
            if (emp) {
                const kv = (emp.khuVuc || 'Khác').trim().toUpperCase();
                otByKhuVuc[kv] = (otByKhuVuc[kv] || 0) + 1;
            }
        });
        const otBreakdown = Object.entries(otByKhuVuc).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);

        return { 
            shiftData, 
            totalSum: { working: totalWorking, total: totalHeadcount, absent: totalDailyAbsent, rate: totalRate }, 
            absenceBreakdown,
            otBreakdown,
            totalOTCount: otToday.length,
            absenteesToday,
            otToday
        };
    }, [targetEmployees, dailyAbsences, dailyOTLogs, today, targetIdSet]);

    const alreadyAbsentIds = useMemo(() => 
        new Set(stats.absenteesToday.map(a => String(a.employeeId).replace(/\.0$/, '').trim())),
    [stats.absenteesToday]);

    const alreadyOTIds = useMemo(() => 
        new Set(stats.otToday.map(a => String(a.employeeId).replace(/\.0$/, '').trim())),
    [stats.otToday]);

    const handleAbsentSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!isAdmin) return; 
        setValidationMessage(null);
        const lines = absentIdInput.split(/[\n,;]+/).map(l => l.trim()).filter(l => l);
        if (lines.length === 0) { setValidationMessage({ text: language === 'vi' ? "Vui lòng nhập ID." : "ID를 입력하세요.", type: 'error' }); return; }
        const validEntries: { id: string, type: AbsenceType, notes: string }[] = [];
        const invalidIds: string[] = [];
        const duplicateIds: string[] = [];
        lines.forEach(line => {
            const parts = line.split(/\s+/);
            const rawId = parts[0].replace(/\.0$/, '').trim();
            if (targetIdSet.has(rawId)) {
                if (alreadyAbsentIds.has(rawId)) { duplicateIds.push(rawId); return; }
                let finalType = absenceType; 
                let finalNotes = absentNotes;
                if (parts.length > 1) {
                    const reasonKeyword = parts.slice(1).join(' ').toLowerCase();
                    if (reasonKeyword.includes('phép')) finalType = 'Nghỉ phép';
                    else if (reasonKeyword.includes('bhxh')) finalType = 'Nghỉ BHXH';
                    else if (reasonKeyword.includes('không lương')) finalType = 'Nghỉ không lương';
                    else if (reasonKeyword.includes('không lý do')) finalType = 'Nghỉ không lý do';
                    finalNotes = parts.slice(1).join(' ');
                }
                validEntries.push({ id: rawId, type: finalType, notes: finalNotes || '-' });
            } else { invalidIds.push(rawId); }
        });
        if (invalidIds.length > 0) { setValidationMessage({ text: `${language === 'vi' ? 'ID sai' : '잘못된 ID'}: ${invalidIds.join(', ')}`, type: 'error' }); return; }
        if (duplicateIds.length > 0 && validEntries.length === 0) { setValidationMessage({ text: `${language === 'vi' ? 'Đã có' : '이미 있음'}: ${duplicateIds.join(', ')}`, type: 'warning' }); return; }
        if (validEntries.length > 0) {
            onAddAbsences(validEntries);
            setAbsentIdInput(''); setAbsentNotes('');
            setValidationMessage({ text: `${language === 'vi' ? 'Đang gửi dữ liệu...' : '데이터 전송 중...'}`, type: 'success' });
        }
    };

    const handleOTSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!isAdmin) return;
        setValidationMessage(null);
        const lines = otIdInput.split(/[\n,;]+/).map(l => l.trim()).filter(l => l);
        if (lines.length === 0) { setValidationMessage({ text: language === 'vi' ? "Vui lòng nhập ID." : "ID를 입력하세요.", type: 'error' }); return; }
        const validEntries: { id: string, hours: number, notes: string }[] = [];
        const invalidIds: string[] = [];
        const duplicateIds: string[] = [];

        lines.forEach(line => {
            const parts = line.split(/\s+/);
            const rawId = parts[0].replace(/\.0$/, '').trim();
            if (targetIdSet.has(rawId)) {
                if (alreadyOTIds.has(rawId)) { duplicateIds.push(rawId); return; }
                let hours = otHoursInput;
                let notes = otNotes;
                if (parts.length > 1) {
                    const h = parseFloat(parts[1]);
                    if (!isNaN(h)) {
                        hours = h;
                        notes = parts.slice(2).join(' ') || '-';
                    } else {
                        notes = parts.slice(1).join(' ');
                    }
                }
                validEntries.push({ id: rawId, hours, notes });
            } else { invalidIds.push(rawId); }
        });

        if (invalidIds.length > 0) { setValidationMessage({ text: `${language === 'vi' ? 'ID sai' : '잘못된 ID'}: ${invalidIds.join(', ')}`, type: 'error' }); return; }
        if (duplicateIds.length > 0 && validEntries.length === 0) { setValidationMessage({ text: `${language === 'vi' ? 'Đã có' : '이미 있음'}: ${duplicateIds.join(', ')}`, type: 'warning' }); return; }
        
        if (validEntries.length > 0) {
            onAddOT(validEntries);
            setOtIdInput(''); setOtNotes('');
            setValidationMessage({ text: `${language === 'vi' ? 'Đang gửi dữ liệu...' : '데이터 전송 중...'}`, type: 'success' });
        }
    };

    const colors = {
        cardBg: 'bg-white shadow-md',
        cardBorder: 'border-slate-100',
        title: 'text-slate-900',
    };

    return (
        <div className="max-w-[1800px] mx-auto space-y-6 md:space-y-8 animate-in fade-in duration-500 pb-20">
            
            <div className={`${colors.cardBg} p-6 md:p-8 rounded-[32px] border ${colors.cardBorder}`}>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="px-2 py-0.5 bg-rose-100 text-rose-600 text-[9px] font-black rounded uppercase tracking-widest animate-pulse">Live</span>
                            <h4 className="text-[14px] md:text-[18px] font-black uppercase tracking-[0.3em] text-slate-500">{t.workforce_overview} {formatDate(today)}</h4>
                        </div>
                        <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Cut-off Time: 07:55 AM • {userDept === 'All' ? 'CORE' : userDept} Dashboard</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <button onClick={onRefresh} disabled={isSyncing} className={`px-6 py-2.5 rounded-xl border-2 font-black text-[10px] uppercase tracking-widest transition-all flex items-center gap-2 bg-blue-50 border-blue-100 text-blue-600 hover:scale-105 active:scale-95 disabled:opacity-50`}>
                            <svg className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                            {language === 'vi' ? 'LÀM MỚI CLOUD' : 'REFRESH CLOUD'}
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                    {stats.shiftData.map((s, i) => (
                        <div key={i} className="p-4 rounded-[24px] border bg-white border-slate-100 shadow-sm relative overflow-hidden group">
                            <p className="text-[9px] font-black uppercase tracking-widest mb-3 text-slate-400">{s.name}</p>
                            <div className="grid grid-cols-2 gap-y-2">
                                <div><p className="text-[7px] font-bold text-slate-400 uppercase">{t.total_stat}</p><p className={`text-xl font-black ${colors.title}`}>{s.total}</p></div>
                                <div className="text-right"><p className="text-[7px] font-bold text-rose-400 uppercase">{t.absent_stat}</p><p className="text-xl font-black text-rose-500">{s.absent}</p></div>
                                <div className="pt-1.5 border-t border-slate-50"><p className="text-[7px] font-bold text-emerald-500 uppercase">{t.working_stat}</p><p className="text-lg font-black text-emerald-600">{s.working}</p></div>
                                <div className="pt-1.5 border-t border-slate-50 text-right"><p className="text-[7px] font-bold text-blue-500 uppercase">{t.rate_stat}</p><p className="text-lg font-black text-blue-600">{s.rate.toFixed(0)}%</p></div>
                            </div>
                        </div>
                    ))}
                    
                    <div className={`p-6 rounded-[24px] border-2 shadow-lg relative overflow-hidden flex flex-col justify-center bg-slate-900 border-blue-600 text-white`}>
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] mb-1 opacity-70">TỔNG THỰC TẾ ĐI LÀM</p>
                        <div className="flex items-baseline gap-2">
                            <span className="text-4xl font-black">{stats.totalSum.working}</span>
                            <span className="text-xs font-bold opacity-60">/ {stats.totalSum.total}</span>
                        </div>
                        <p className="text-[10px] font-black text-blue-300 mt-2">{stats.totalSum.rate.toFixed(1)}% OPERATION</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
                <div className="flex flex-col gap-6">
                    <div className={`${colors.cardBg} p-6 md:p-8 rounded-[32px] border ${colors.cardBorder}`}>
                        <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-md bg-rose-500 text-white`}>
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" strokeWidth={2.5}/></svg>
                            </div>
                            <h3 className={`text-lg font-black uppercase tracking-tight ${colors.title}`}>{t.absence_input_title}</h3>
                        </div>
                        <form onSubmit={handleAbsentSubmit} className="space-y-4">
                            <textarea value={absentIdInput} onChange={(e) => setAbsentIdInput(e.target.value)} rows={3} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-rose-500 outline-none font-mono text-xs placeholder:text-slate-300" placeholder="Dán danh sách ID nghỉ phép..." />
                            <div className="grid grid-cols-2 gap-4">
                                <select value={absenceType} onChange={(e) => setAbsenceType(e.target.value as AbsenceType)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-[10px] uppercase outline-none">
                                    <option value="Nghỉ không lý do">🧨 {t.absence_type_no_reason}</option>
                                    <option value="Nghỉ phép">📄 {t.absence_type_leave}</option>
                                    <option value="Nghỉ không lương">💸 {t.absence_type_unpaid}</option>
                                    <option value="Nghỉ BHXH">🏥 {t.absence_type_insurance}</option>
                                </select>
                                <input type="text" value={absentNotes} onChange={(e) => setAbsentNotes(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-xs outline-none" placeholder="Ghi chú lý do..." />
                            </div>
                            <button type="submit" disabled={isSyncing} className={`w-full py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg transition-all active:scale-95 disabled:opacity-50 bg-rose-600 text-white`}>{isSyncing && syncStatus==='saving' ? (language === 'vi' ? 'ĐANG ĐỒNG BỘ...' : 'SYNCING...') : t.submit_log_btn}</button>
                        </form>
                    </div>

                    <div className={`${colors.cardBg} p-5 rounded-[28px] border ${colors.cardBorder} border-dashed`}>
                        <h5 className="text-[10px] font-black uppercase tracking-widest text-rose-500 mb-4 flex items-center gap-2">
                             <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
                             {t.ot_overview_title}
                        </h5>
                        <div className="flex flex-wrap gap-2">
                            {stats.absenceBreakdown.length > 0 ? stats.absenceBreakdown.map((abs, i) => (
                                <div key={i} className="flex items-center gap-2 py-1.5 px-3 bg-rose-50 rounded-xl border border-rose-100">
                                    <span className="text-[9px] font-black text-rose-800 uppercase tracking-tighter">{abs.name}</span>
                                    <span className="w-px h-3 bg-rose-200"></span>
                                    <span className="text-[11px] font-black text-rose-600">{abs.count}</span>
                                </div>
                            )) : (
                                <p className="text-[10px] font-bold text-slate-300 italic">Không ghi nhận nghỉ phép theo nhóm.</p>
                            )}
                        </div>
                    </div>

                    <div className={`${colors.cardBg} rounded-[32px] border ${colors.cardBorder} flex-grow min-h-[400px] flex flex-col overflow-hidden`}>
                        <div className="p-6 border-b border-slate-50 flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <h3 className={`text-[15px] font-black uppercase tracking-tight ${colors.title}`}>{t.absent_list_title}</h3>
                                <span className="px-3 py-1 bg-rose-100 text-rose-600 rounded-full font-black text-[10px]">{stats.absenteesToday.length} NV</span>
                            </div>
                            {isAdmin && (
                                <button 
                                    onClick={() => setConfirmAction('CLEAR_ABSENT')} 
                                    className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all group flex items-center gap-2"
                                    title="XÓA TOÀN BỘ DANH SÁCH NGHỈ"
                                >
                                    <span className="text-[9px] font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">Xóa danh sách</span>
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                </button>
                            )}
                        </div>
                        <div className="flex-grow overflow-x-auto custom-scrollbar">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="text-[9px] font-black uppercase tracking-widest text-slate-400 bg-slate-50/50">
                                        <th className="px-4 py-3">Ảnh</th>
                                        <th className="px-4 py-3">ID NV</th>
                                        <th className="px-4 py-3">Họ và tên</th>
                                        <th className="px-4 py-3">Nhóm / Line</th>
                                        <th className="px-4 py-3">Loại nghỉ</th>
                                        {isAdmin && <th className="px-4 py-3 text-right">#</th>}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {stats.absenteesToday.map(log => {
                                        const emp = targetEmployees.find(e => String(e.ID_NhanVien).replace(/\.0$/, '').trim() === String(log.employeeId).replace(/\.0$/, '').trim());
                                        return (
                                            <tr key={log.id} className="group hover:bg-slate-50 transition-all cursor-pointer" onClick={() => emp && onShowHUD?.(emp)}>
                                                <td className="px-4 py-3">
                                                    <div className="w-8 h-8 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                                                        <AvatarLoader empId={log.employeeId} fullName={emp?.hoTen || '???'} className="w-full h-full object-cover" />
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="text-[10px] font-mono font-bold text-slate-600">{log.employeeId}</p>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="text-[11px] font-black uppercase truncate text-slate-800 leading-tight">{emp?.hoTen || '???'}</p>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-tighter truncate max-w-[120px]">{emp?.khuVuc || '-'}</p>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-lg border ${log.absenceType === 'Nghỉ phép' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100'}`}>{log.absenceType}</span>
                                                </td>
                                                {isAdmin && (
                                                    <td className="px-4 py-3 text-right">
                                                        <button onClick={(e) => { e.stopPropagation(); onRemoveAbsence(log.id); }} className="p-2 text-slate-300 hover:text-rose-500 transition-colors"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                                                    </td>
                                                )}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                            {stats.absenteesToday.length === 0 && <div className="py-20 text-center opacity-20 grayscale"><p className="text-[10px] font-black uppercase tracking-widest">{t.no_absence_msg}</p></div>}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-6">
                    <div className={`${colors.cardBg} p-6 md:p-8 rounded-[32px] border ${colors.cardBorder}`}>
                        <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-md bg-indigo-500 text-white`}>
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" strokeWidth={2.5}/></svg>
                            </div>
                            <h3 className={`text-lg font-black uppercase tracking-tight ${colors.title}`}>{t.ot_input_title}</h3>
                        </div>
                        <form onSubmit={handleOTSubmit} className="space-y-4">
                            <textarea value={otIdInput} onChange={(e) => setOtIdInput(e.target.value)} rows={3} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-mono text-xs placeholder:text-slate-300" placeholder="Dán danh sách ID OT..." />
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-[8px] font-black text-slate-400 uppercase ml-1">GIỜ OT</label>
                                    <input type="number" step="0.5" value={otHoursInput} onChange={(e) => setOtHoursInput(parseFloat(e.target.value))} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-black text-center text-lg outline-none" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[8px] font-black text-slate-400 uppercase ml-1">LÝ DO / GHI CHÚ</label>
                                    <input type="text" value={otNotes} onChange={(e) => setOtNotes(e.target.value)} className="w-full p-2.5 h-[46px] bg-slate-50 border border-slate-200 rounded-xl font-medium text-xs outline-none" placeholder="Vd: Tăng ca Line..." />
                                </div>
                            </div>
                            <button type="submit" disabled={isSyncing} className={`w-full py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg transition-all active:scale-95 disabled:opacity-50 bg-indigo-600 text-white`}>{isSyncing && syncStatus==='saving' ? (language === 'vi' ? 'ĐANG ĐỒNG BỘ...' : 'SYNCING...') : t.submit_log_btn}</button>
                        </form>
                    </div>

                    <div className={`${colors.cardBg} p-5 rounded-[28px] border ${colors.cardBorder} border-dashed`}>
                        <h5 className="text-[10px] font-black uppercase tracking-widest text-indigo-500 mb-4 flex items-center gap-2">
                             <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
                             {t.ot_by_group_title}
                        </h5>
                        <div className="flex flex-wrap gap-2">
                            {stats.otBreakdown.length > 0 ? stats.otBreakdown.map((ot, i) => (
                                <div key={i} className="flex items-center gap-2 py-1.5 px-3 bg-indigo-50 rounded-xl border border-indigo-100">
                                    <span className="text-[9px] font-black text-indigo-800 uppercase tracking-tighter">{ot.name}</span>
                                    <span className="w-px h-3 bg-indigo-200"></span>
                                    <span className="text-[11px] font-black text-indigo-600">{ot.count}</span>
                                </div>
                            )) : (
                                <p className="text-[10px] font-bold text-slate-300 italic">{t.no_ot_msg}.</p>
                            )}
                        </div>
                    </div>

                    <div className={`${colors.cardBg} rounded-[32px] border ${colors.cardBorder} flex-grow min-h-[400px] flex flex-col overflow-hidden`}>
                        <div className="p-6 border-b border-slate-50 flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <h3 className={`text-[15px] font-black uppercase tracking-tight ${colors.title}`}>{t.ot_list_title}</h3>
                                <span className="px-3 py-1 bg-indigo-100 text-indigo-600 rounded-full font-black text-[10px]">{stats.otToday.length} NV</span>
                            </div>
                            {isAdmin && (
                                <button 
                                    onClick={() => setConfirmAction('CLEAR_OT')} 
                                    className="p-2 text-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all group flex items-center gap-2"
                                    title="XÓA TOÀN BỘ DANH SÁCH OT"
                                >
                                    <span className="text-[9px] font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">Xóa danh sách</span>
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                </button>
                            )}
                        </div>
                        <div className="flex-grow overflow-x-auto custom-scrollbar">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="text-[9px] font-black uppercase tracking-widest text-slate-400 bg-slate-50/50">
                                        <th className="px-4 py-3">Ảnh</th>
                                        <th className="px-4 py-3">ID NV</th>
                                        <th className="px-4 py-3">Họ và tên</th>
                                        <th className="px-4 py-3">Nhóm / Line</th>
                                        <th className="px-4 py-3 text-center">Giờ</th>
                                        <th className="px-4 py-3">Lý do</th>
                                        {isAdmin && <th className="px-4 py-3 text-right">#</th>}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {stats.otToday.map(log => {
                                        const emp = targetEmployees.find(e => String(e.ID_NhanVien).replace(/\.0$/, '').trim() === String(log.employeeId).replace(/\.0$/, '').trim());
                                        return (
                                            <tr key={log.id} className="group hover:bg-slate-50 transition-all cursor-pointer" onClick={() => emp && onShowHUD?.(emp)}>
                                                <td className="px-4 py-3">
                                                    <div className="w-8 h-8 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                                                        <AvatarLoader empId={log.employeeId} fullName={emp?.hoTen || '???'} className="w-full h-full object-cover" />
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="text-[10px] font-mono font-bold text-slate-600">{log.employeeId}</p>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="text-[11px] font-black uppercase truncate text-slate-800 leading-tight">{emp?.hoTen || '???'}</p>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-tighter truncate max-w-[120px]">{emp?.khuVuc || '-'}</p>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <span className="text-[12px] font-black text-indigo-600">{log.hours}h</span>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="text-[9px] italic font-medium text-slate-400 truncate max-w-[150px]" title={log.notes}>{log.notes || '-'}</p>
                                                </td>
                                                {isAdmin && (
                                                    <td className="px-4 py-3 text-right">
                                                        <button onClick={(e) => { e.stopPropagation(); onRemoveOT(log.id); }} className="p-2 text-slate-300 hover:text-rose-500 transition-colors"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                                                    </td>
                                                )}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                            {stats.otToday.length === 0 && <div className="py-20 text-center opacity-20 grayscale"><p className="text-[10px] font-black uppercase tracking-widest">{t.no_ot_msg}</p></div>}
                        </div>
                    </div>
                </div>

            </div>

            {syncStatus !== 'idle' && (
                <div className="fixed bottom-6 right-6 z-[2000] p-4 rounded-2xl border shadow-2xl animate-in slide-in-from-bottom-4 duration-500 flex items-center gap-3 bg-blue-50 border-blue-200 text-blue-700">
                    <div className="w-2 h-2 rounded-full bg-blue-500 animate-ping"></div>
                    <span className="text-[11px] font-black uppercase tracking-widest">
                        {syncStatus === 'saving' ? (language === 'vi' ? "Đang gửi dữ liệu..." : "SAVING...") : (language === 'vi' ? "Đang tải dữ liệu Sheet..." : "FETCHING...")}
                    </span>
                </div>
            )}

            {validationMessage && (
                <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[2100] px-6 py-4 rounded-2xl shadow-2xl border flex items-center gap-3 animate-in slide-in-from-bottom duration-300 ${validationMessage.type === 'error' ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100'}`}>
                    <div className={`w-2 h-2 rounded-full ${validationMessage.type === 'error' ? 'bg-rose-500' : 'bg-emerald-500'}`}></div>
                    <span className="text-[11px] font-black uppercase tracking-widest">{validationMessage.text}</span>
                    <button onClick={() => setValidationMessage(null)} className="ml-4 opacity-50 hover:opacity-100">✕</button>
                </div>
            )}

            {confirmAction === 'CLEAR_ABSENT' && (
                <ConfirmationModal 
                    message={language === 'vi' ? "XÁC NHẬN: Bạn muốn xóa sạch toàn bộ danh sách người nghỉ hiện tại trên Google Sheets?" : "CONFIRM: Clear all current absentees from Google Sheets?"}
                    onConfirm={() => { onClearAbsenceList?.(); setConfirmAction(null); }}
                    onCancel={() => setConfirmAction(null)}
                    requirePassword={true}
                />
            )}

            {confirmAction === 'CLEAR_OT' && (
                <ConfirmationModal 
                    message={language === 'vi' ? "XÁC NHẬN: Bạn muốn xóa sạch toàn bộ danh sách làm thêm hiện tại trên Google Sheets?" : "CONFIRM: Clear all current OT records from Google Sheets?"}
                    onConfirm={() => { onClearOTList?.(); setConfirmAction(null); }}
                    onCancel={() => setConfirmAction(null)}
                    requirePassword={true}
                />
            )}
        </div>
    );
};

export default LogAbsencePage;

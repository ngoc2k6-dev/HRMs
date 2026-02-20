import React, { useState, useMemo, useEffect } from 'react';
import { ShiftSchedule, UserRole, Language } from '../types';
import { getWeekAndYearForDate, getTotalWeeksInYear, getDatesForWeek, formatWeekDateRange } from '../utils/helpers';
import { translations } from '../utils/translations';

interface ShiftScheduleManagementProps {
  schedules: ShiftSchedule[];
  onAddSchedule: (schedule: Omit<ShiftSchedule, 'id'>) => void;
  onUpdateSingleSchedule: (schedule: ShiftSchedule) => void;
  onResetSchedules: () => void;
  userRole: UserRole;
  language: Language;
}

interface EditShiftModalProps {
    schedule: ShiftSchedule;
    shiftKey: 'shiftA' | 'shiftB';
    onClose: () => void;
    onSave: (updatedSchedule: ShiftSchedule) => void;
    language: Language;
}

const EditShiftModal: React.FC<EditShiftModalProps> = ({ schedule, shiftKey, onClose, onSave, language }) => {
    const t = translations[language];
    const [newShiftValue, setNewShiftValue] = useState<'Ngày' | 'Đêm'>(schedule[shiftKey]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ ...schedule, [shiftKey]: newShiftValue, isManualOverride: true });
    };
    
    return (
        <div className="modal-backdrop z-[400] backdrop-blur-md">
            <div className={`modal-content max-w-sm !rounded-[40px] shadow-2xl border bg-white border-slate-100`}>
                 <h2 className={`text-2xl font-black mb-4 uppercase tracking-tighter text-slate-900`}>{t.edit_shift_title}</h2>
                 <div className={`p-4 rounded-2xl mb-6 flex flex-col gap-1 bg-slate-50`}>
                    <p className={`text-[10px] font-black uppercase tracking-widest text-slate-400`}>{t.edit_shift_detail}</p>
                    <p className={`text-sm font-bold uppercase text-slate-700`}>
                        {t.week_unit}: <span className={'text-blue-600'}>{schedule.weekNumber}</span> • {t.edit_shift_group}: <span className={'text-blue-600'}>{shiftKey === 'shiftA' ? 'A' : 'B'}</span>
                    </p>
                 </div>
                 
                 <form onSubmit={handleSubmit}>
                    <div className="space-y-4 mb-8">
                        <label className={`text-[10px] font-black uppercase tracking-widest ml-1 text-slate-400`}>{t.edit_shift_select}</label>
                        <div className="grid grid-cols-2 gap-3">
                            <button 
                                type="button"
                                onClick={() => setNewShiftValue('Ngày')}
                                className={`py-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${newShiftValue === 'Ngày' 
                                    ? 'bg-emerald-50 border-emerald-500 text-emerald-700' 
                                    : 'bg-slate-50 border-transparent text-slate-400'}`}
                            >
                                <span className="text-2xl">☀️</span>
                                <span className="text-[10px] font-black uppercase">{t.day_label}</span>
                            </button>
                            <button 
                                type="button"
                                onClick={() => setNewShiftValue('Đêm')}
                                className={`py-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${newShiftValue === 'Đêm' 
                                    ? 'bg-indigo-600 border-indigo-500 text-white' 
                                    : 'bg-slate-50 border-transparent text-slate-400'}`}
                            >
                                <span className="text-2xl">🌙</span>
                                <span className="text-[10px] font-black uppercase">{t.night_label}</span>
                            </button>
                        </div>
                    </div>
                    <div className="flex gap-3">
                        <button type="button" onClick={onClose} className={`flex-1 py-4 rounded-2xl text-[11px] font-black uppercase tracking-widest bg-slate-100 text-slate-500`}>{t.edit_shift_cancel}</button>
                        <button type="submit" className={`flex-1 py-4 rounded-2xl text-[11px] font-black uppercase tracking-widest shadow-lg bg-blue-600 text-white shadow-blue-200`}>{t.edit_shift_update}</button>
                    </div>
                 </form>
            </div>
        </div>
    );
};

const ShiftScheduleManagement: React.FC<ShiftScheduleManagementProps> = ({ schedules, onAddSchedule, onUpdateSingleSchedule, onResetSchedules, userRole, language }) => {
    const t = translations[language];
    const { year: currentYear, weekNumber: currentWeek } = getWeekAndYearForDate(new Date());
    
    const [year, setYear] = useState(currentYear);
    const [startWeekNumber, setStartWeekNumber] = useState(1);
    const [shiftA, setShiftA] = useState<'Ngày' | 'Đêm'>('Ngày');
    const [shiftB, setShiftB] = useState<'Ngày' | 'Đêm'>('Đêm');
    const [error, setError] = useState<string | null>(null);
    const [copySuccess, setCopySuccess] = useState(false);

    const [editingSchedule, setEditingSchedule] = useState<{ schedule: ShiftSchedule; shiftKey: 'shiftA' | 'shiftB' } | null>(null);
    
    const totalWeeksInYear = useMemo(() => getTotalWeeksInYear(year), [year]);
    
    const yearlySchedules = useMemo(() => {
        const scheduleMap = new Map<number, ShiftSchedule>(schedules.filter(s => s.year === year).map(s => [s.weekNumber, s]));
        const fullYear: (ShiftSchedule | null)[] = [];
        for (let i = 1; i <= totalWeeksInYear; i++) {
            fullYear.push(scheduleMap.get(i) || null);
        }
        return fullYear;
    }, [schedules, year, totalWeeksInYear]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        if (!year || !startWeekNumber || startWeekNumber < 1 || startWeekNumber > totalWeeksInYear) {
            setError(language === 'vi' ? `Vui lòng nhập năm và tuần hợp lệ (1-${totalWeeksInYear}).` : `올바른 연도와 주(1-${totalWeeksInYear})를 입력하세요.`);
            return;
        }
        onAddSchedule({ year: Number(year), weekNumber: Number(startWeekNumber), shiftA, shiftB });
    };

    const handleCellClick = (schedule: ShiftSchedule | null, week: number, shiftKey: 'shiftA' | 'shiftB') => {
        if (userRole !== 'admin') return;

        const targetSchedule = schedule || {
            id: `${year}-W${week}`,
            year: year,
            weekNumber: week,
            shiftA: 'Ngày',
            shiftB: 'Đêm'
        } as ShiftSchedule;
        setEditingSchedule({ schedule: targetSchedule, shiftKey });
    };

    const handleExportCode = () => {
        const code = `export const DEFAULT_SHIFTS: ShiftSchedule[] = ${JSON.stringify(schedules, null, 2)};`;
        navigator.clipboard.writeText(code).then(() => {
            setCopySuccess(true);
            setTimeout(() => setCopySuccess(false), 3000);
        });
    };

    const colors = {
        cardBg: 'bg-white',
        cardBorder: 'border-slate-100',
        title: 'text-slate-900',
        muted: 'text-slate-400',
        input: 'bg-slate-50 border-slate-200 text-slate-700 focus:ring-blue-500'
    };

    return (
        <div className="max-w-[1500px] mx-auto space-y-6 md:space-y-8 animate-in fade-in duration-500 pb-20">
            
            <div className={`${colors.cardBg} p-6 md:p-10 rounded-[32px] md:rounded-[40px] shadow-xl border ${colors.cardBorder} backdrop-blur-md relative overflow-hidden no-print`}>
                <div className={`absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full -mr-32 -mt-32 pointer-events-none`}></div>
                
                <div className="relative z-10">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 md:gap-6 mb-8 md:mb-10">
                        <div>
                            <h3 className="text-xl md:text-3xl font-black uppercase tracking-tighter" style={{ color: colors.title }}>{t.shift_mgmt}</h3>
                            <p className={`text-[10px] md:text-[11px] font-bold uppercase tracking-[0.3em] mt-1 ${colors.muted}`}>{t.automation_subtitle}</p>
                        </div>
                        <div className="flex gap-2">
                             <button onClick={handleExportCode} className={`px-4 md:px-5 py-2 md:py-2.5 rounded-xl md:rounded-2xl text-[9px] md:text-[10px] font-black uppercase tracking-widest transition-all border shadow-sm ${copySuccess ? 'bg-emerald-500 text-white border-emerald-600' : 'bg-slate-900 text-white border-slate-900'}`}>
                                {copySuccess ? t.copy_success_code : t.export_code}
                             </button>
                             <button onClick={() => { if(confirm(t.confirm_clear_shifts)) onResetSchedules(); }} className={`px-4 md:px-5 py-2 md:py-2.5 rounded-xl md:rounded-2xl text-[9px] md:text-[10px] font-black uppercase tracking-widest border transition-all bg-rose-50 text-rose-500 border-rose-100 hover:bg-rose-100`}>{t.clear_custom_btn}</button>
                        </div>
                    </div>

                    {userRole === 'admin' ? (
                        <form onSubmit={handleSubmit} className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-6 items-end">
                            <div className="space-y-1">
                                <label className={`text-[8px] md:text-[10px] font-black uppercase tracking-widest ml-1 ${colors.muted}`}>{t.apply_year_label}</label>
                                <input type="number" value={year} onChange={e => setYear(Number(e.target.value))} required className={`w-full p-3 md:p-4 border rounded-xl md:rounded-2xl font-black text-xs md:text-sm transition-all focus:outline-none focus:ring-2 ${colors.input}`} />
                            </div>
                            <div className="space-y-1">
                                <label className={`text-[8px] md:text-[10px] font-black uppercase tracking-widest ml-1 ${colors.muted}`}>{t.start_week_label}</label>
                                <input type="number" value={startWeekNumber} onChange={e => setStartWeekNumber(Number(e.target.value))} min="1" max={totalWeeksInYear} required className={`w-full p-3 md:p-4 border rounded-xl md:rounded-2xl font-black text-xs md:text-sm transition-all focus:outline-none focus:ring-2 ${colors.input}`} />
                            </div>
                            <div className="space-y-1">
                                <label className={`text-[8px] md:text-[10px] font-black uppercase tracking-widest ml-1 ${colors.muted}`}>Nhóm A</label>
                                <select value={shiftA} onChange={e => setShiftA(e.target.value as 'Ngày' | 'Đêm')} className={`w-full p-3 md:p-4 border rounded-xl md:rounded-2xl font-black text-[9px] md:text-[11px] uppercase tracking-widest transition-all focus:outline-none focus:ring-2 ${colors.input}`}>
                                    <option value="Ngày">☀️ {t.day_label}</option>
                                    <option value="Đêm">🌙 {t.night_label}</option>
                                </select>
                            </div>
                            <div className="space-y-1">
                                <label className={`text-[8px] md:text-[10px] font-black uppercase tracking-widest ml-1 ${colors.muted}`}>Nhóm B</label>
                                <select value={shiftB} onChange={e => setShiftB(e.target.value as 'Ngày' | 'Đêm')} className={`w-full p-3 md:p-4 border rounded-xl md:rounded-2xl font-black text-[9px] md:text-[11px] uppercase tracking-widest transition-all focus:outline-none focus:ring-2 ${colors.input}`}>
                                    <option value="Ngày">☀️ {t.day_label}</option>
                                    <option value="Đêm">🌙 {t.night_label}</option>
                                </select>
                            </div>
                            <button type="submit" className={`col-span-2 md:col-span-1 py-3.5 md:py-4.5 rounded-xl md:rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] md:text-xs shadow-xl transition-all active:scale-95 bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-blue-500/20`}>TẠO KẾ HOẠCH</button>
                        </form>
                    ) : (
                        <div className={`p-4 md:p-6 rounded-2xl md:rounded-[28px] border flex items-center gap-3 md:gap-4 bg-blue-50 border-blue-100 text-blue-700`}>
                            <span className="text-xl md:text-2xl">ℹ️</span>
                            <p className="text-[10px] md:text-xs font-bold uppercase tracking-tight leading-relaxed">{t.readonly_shift_msg}</p>
                        </div>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-6 gap-2 md:gap-6">
                {yearlySchedules.map((schedule, index) => {
                    const weekNum = index + 1;
                    const isCurrent = weekNum === currentWeek && year === currentYear;
                    const dates = getDatesForWeek(year, weekNum);
                    const dateRange = formatWeekDateRange(dates);
                    
                    return (
                        <div 
                            key={`week-${weekNum}`} 
                            className={`relative rounded-xl md:rounded-[36px] border-2 overflow-hidden transition-all duration-500 group cursor-pointer ${
                                isCurrent 
                                    ? 'bg-emerald-500 border-emerald-400 shadow-emerald-200 shadow-2xl scale-[1.03] z-10' 
                                    : 'bg-white border-slate-100 hover:border-blue-200 shadow-sm'
                            }`}
                        >
                            <div className={`px-2 py-2 md:px-6 md:py-4 flex flex-col md:flex-row justify-between items-center border-b ${isCurrent ? 'border-white/20' : 'border-slate-50 bg-slate-50/50'}`}>
                                <div className="flex flex-row md:flex-col items-center md:items-start gap-1 md:gap-0">
                                    <span className={`text-[8px] md:text-[10px] font-black uppercase tracking-widest ${isCurrent ? 'text-white/70' : colors.muted}`}>W</span>
                                    <span className={`text-base md:text-2xl font-black leading-tight ${isCurrent ? 'text-white' : colors.title}`}>{weekNum}</span>
                                </div>
                                <div className="hidden md:block text-right">
                                    <span className={`text-[9px] font-black uppercase tracking-tighter block mb-0.5 ${isCurrent ? 'text-white/60' : 'text-slate-400'}`}>{dateRange}</span>
                                </div>
                            </div>

                            <div className="p-2 md:p-5 space-y-2 md:space-y-4">
                                <div 
                                    onClick={(e) => { e.stopPropagation(); handleCellClick(schedule, weekNum, 'shiftA'); }}
                                    className={`p-2 md:p-4 rounded-xl md:rounded-2xl border-2 transition-all flex flex-col md:flex-row items-center md:justify-between group/shift ${
                                        schedule?.shiftA === 'Ngày' 
                                            ? (isCurrent ? 'bg-white/20 border-white/30' : 'bg-emerald-50 border-emerald-100') 
                                            : (isCurrent ? 'bg-black/20 border-white/10' : 'bg-indigo-50 border-indigo-100')
                                    }`}
                                >
                                    <span className={`hidden md:block text-[9px] font-black uppercase tracking-widest ${isCurrent ? 'text-white/60' : 'text-slate-400'}`}>A</span>
                                    <span className={`text-[10px] md:text-sm font-black uppercase ${isCurrent ? 'text-white' : (schedule?.shiftA === 'Ngày' ? 'text-emerald-700' : 'text-indigo-700')}`}>
                                        {schedule?.shiftA === 'Ngày' ? '☀️' : '🌙'}<span className="hidden md:inline ml-1">{schedule?.shiftA === 'Ngày' ? t.day_label : t.night_label}</span>
                                    </span>
                                    {schedule?.isManualOverride && <div className="hidden md:block w-1.5 h-1.5 rounded-full bg-amber-400"></div>}
                                </div>

                                <div 
                                    onClick={(e) => { e.stopPropagation(); handleCellClick(schedule, weekNum, 'shiftB'); }}
                                    className={`p-2 md:p-4 rounded-xl md:rounded-2xl border-2 transition-all flex flex-col md:flex-row items-center md:justify-between group/shift ${
                                        schedule?.shiftB === 'Ngày' 
                                            ? (isCurrent ? 'bg-white/20 border-white/30' : 'bg-emerald-50 border-emerald-100') 
                                            : (isCurrent ? 'bg-black/20 border-white/10' : 'bg-indigo-50 border-indigo-100')
                                    }`}
                                >
                                    <span className={`hidden md:block text-[9px] font-black uppercase tracking-widest ${isCurrent ? 'text-white/60' : 'text-slate-400'}`}>B</span>
                                    <span className={`text-[10px] md:text-sm font-black uppercase ${isCurrent ? 'text-white' : (schedule?.shiftB === 'Ngày' ? 'text-emerald-700' : 'text-indigo-700')}`}>
                                        {schedule?.shiftB === 'Ngày' ? '☀️' : '🌙'}<span className="hidden md:inline ml-1">{schedule?.shiftB === 'Ngày' ? t.day_label : t.night_label}</span>
                                    </span>
                                    {schedule?.isManualOverride && <div className="hidden md:block w-1.5 h-1.5 rounded-full bg-amber-400"></div>}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
            
            <div className={`p-5 md:p-8 rounded-[32px] border flex flex-wrap items-center justify-center gap-6 md:gap-12 no-print bg-slate-50 border-slate-100`}>
                <div className="flex items-center gap-3">
                    <div className={`w-4 h-4 md:w-6 md:h-6 rounded-lg shadow-md border-2 bg-emerald-500 border-emerald-600`}></div>
                    <span className={`text-[10px] font-black uppercase tracking-widest text-slate-500`}>{t.day_label}</span>
                </div>
                <div className="flex items-center gap-3">
                    <div className="w-4 h-4 md:w-6 md:h-6 rounded-lg shadow-md border-2 bg-indigo-600 border-indigo-700"></div>
                    <span className={`text-[10px] font-black uppercase tracking-widest text-slate-500`}>{t.night_label}</span>
                </div>
                <div className="flex items-center gap-3">
                    <div className="w-4 h-4 md:w-6 md:h-6 rounded-lg shadow-md bg-emerald-600 border-2 border-emerald-500 ring-2 ring-emerald-500/20"></div>
                    <span className={`text-[10px] font-black uppercase tracking-widest text-slate-500`}>{t.today}</span>
                </div>
            </div>

            {editingSchedule && (
                <EditShiftModal 
                    schedule={editingSchedule.schedule}
                    shiftKey={editingSchedule.shiftKey}
                    onClose={() => setEditingSchedule(null)}
                    language={language}
                    onSave={(updated) => {
                        onUpdateSingleSchedule(updated);
                        setEditingSchedule(null);
                    }}
                />
            )}
        </div>
    );
};

export default ShiftScheduleManagement;
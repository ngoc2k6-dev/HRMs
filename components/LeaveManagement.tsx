import React, { useState, useMemo } from 'react';
import { LeaveRequest, LeaveStatus, Language, Employee } from '../types';
import { formatDate } from '../utils/helpers';
import { translations } from '../utils/translations';
import LeaveActionModal from './LeaveActionModal';

interface LeaveManagementProps {
    allRequests: LeaveRequest[];
    onUpdateStatus: (requestId: string, status: 'Đã duyệt' | 'Đã từ chối', managerNotes: string) => void;
    activeFilter: Record<string, any> | null;
    onClearFilter: () => void;
    language: Language;
}

const LeaveManagement: React.FC<LeaveManagementProps> = ({ 
    allRequests, 
    onUpdateStatus, 
    activeFilter, 
    onClearFilter, 
    language
}) => {
    const [filterStatus, setFilterStatus] = useState<LeaveStatus | 'All'>(activeFilter?.status || 'Đang chờ duyệt');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);
    const [actionType, setActionType] = useState<'approve' | 'reject' | null>(null);

    const t = translations[language];

    const colors = useMemo(() => ({
        cardBg: 'bg-white',
        cardBorder: 'border-slate-100',
        textMain: 'text-slate-900',
        textMuted: 'text-slate-400',
        primary: 'bg-blue-600 text-white',
        secondary: 'bg-slate-100 text-slate-600'
    }), []);

    const stats = useMemo(() => {
        return {
            total: allRequests.length,
            pending: allRequests.filter(r => r.status === 'Đang chờ duyệt').length,
            approved: allRequests.filter(r => r.status === 'Đã duyệt').length,
            rejected: allRequests.filter(r => r.status === 'Đã từ chối').length
        };
    }, [allRequests]);

    const filteredRequests = useMemo(() => {
        let requests = [...allRequests].sort((a, b) => new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime());
        
        if (filterStatus !== 'All') {
            requests = requests.filter(req => req.status === filterStatus);
        }

        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            requests = requests.filter(req => 
                req.employeeName.toLowerCase().includes(q) || 
                req.employeeId.toLowerCase().includes(q)
            );
        }

        return requests;
    }, [allRequests, filterStatus, searchQuery]);

    const handleActionClick = (request: LeaveRequest, type: 'approve' | 'reject') => {
        setSelectedRequest(request);
        setActionType(type);
    };

    const handleConfirmAction = (notes: string) => {
        if (selectedRequest && actionType) {
            onUpdateStatus(selectedRequest.id, actionType === 'approve' ? 'Đã duyệt' : 'Đã từ chối', notes);
        }
        setSelectedRequest(null);
        setActionType(null);
    };

    const getStatusLabel = (status: LeaveStatus) => {
        switch (status) {
            case 'Đã duyệt': return t.tab_approved;
            case 'Đã từ chối': return t.tab_rejected;
            default: return t.tab_pending;
        }
    };

    const getStatusStyle = (status: LeaveStatus) => {
        switch (status) {
            case 'Đã duyệt': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
            case 'Đã từ chối': return 'bg-rose-50 text-rose-700 border-rose-100';
            default: return 'bg-amber-50 text-amber-700 border-amber-100';
        }
    };

    const getLeaveTypeLabel = (type: string) => {
        if (language === 'vi') return type;
        switch (type) {
            case 'Phép năm': return '연차';
            case 'Nghỉ ốm': return '병가';
            case 'Nghỉ việc riêng': return '개인 휴가';
            case 'Nghỉ không lương': return '무급 휴가';
            default: return type;
        }
    };

    return (
        <div className={`space-y-8 animate-in fade-in duration-500 pb-20`}>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                {[
                    { label: t.total_leave_requests, val: stats.total, color: 'text-slate-900', icon: '📋' },
                    { label: t.pending_approval, val: stats.pending, color: 'text-amber-500', icon: '⏳' },
                    { label: t.approved_label, val: stats.approved, color: 'text-emerald-500', icon: '✅' },
                    { label: t.rejected_label, val: stats.rejected, color: 'text-rose-500', icon: '❌' }
                ].map((s, i) => (
                    <div key={i} className={`${colors.cardBg} p-5 md:p-6 rounded-[32px] border ${colors.cardBorder} shadow-xl backdrop-blur-md relative overflow-hidden group hover:scale-[1.02] transition-all`}>
                        <div className="absolute top-0 right-0 p-4 text-2xl opacity-20 group-hover:scale-125 transition-transform">{s.icon}</div>
                        <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${colors.textMuted}`}>{s.label}</p>
                        <p className={`text-3xl font-black tracking-tighter ${s.color}`}>{s.val}</p>
                    </div>
                ))}
            </div>

            <div className={`${colors.cardBg} p-4 md:p-6 rounded-[32px] border ${colors.cardBorder} shadow-lg flex flex-col lg:flex-row justify-between items-center gap-6`}>
                <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                    {[
                        { id: 'Đang chờ duyệt', label: t.tab_pending },
                        { id: 'Đã duyệt', label: t.tab_approved },
                        { id: 'Đã từ chối', label: t.tab_rejected },
                        { id: 'All', label: t.tab_all }
                    ].map(btn => (
                        <button
                            key={btn.id}
                            onClick={() => setFilterStatus(btn.id as any)}
                            className={`px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${filterStatus === btn.id ? colors.primary + ' shadow-lg' : colors.secondary}`}
                        >
                            {btn.label}
                        </button>
                    ))}
                </div>

                <div className="relative w-full lg:w-96 group">
                    <input 
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t.search_staff_placeholder}
                        className={`w-full pl-12 pr-4 py-3.5 rounded-2xl border-2 transition-all font-black text-xs uppercase tracking-tight outline-none bg-slate-50 border-slate-100 focus:border-blue-500`}
                    />
                    <div className={`absolute left-4 top-1/2 -translate-y-1/2 ${colors.textMuted}`}>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                    </div>
                </div>
            </div>

            <div className={`${colors.cardBg} rounded-[40px] border ${colors.cardBorder} shadow-2xl overflow-hidden`}>
                <div className="overflow-x-auto custom-scrollbar">
                    <table className="w-full text-left">
                        <thead>
                            <tr className={`text-[10px] font-black uppercase tracking-[0.2em] border-b bg-slate-50/50 border-slate-100 ${colors.textMuted}`}>
                                <th className="px-8 py-6">{t.staff_col}</th>
                                <th className="px-6 py-6">{t.leave_type_col}</th>
                                <th className="px-6 py-6">{t.leave_duration_col}</th>
                                <th className="px-6 py-6 text-center">{t.total_days_col}</th>
                                <th className="px-6 py-6">{t.status}</th>
                                <th className="px-8 py-6 text-right">{t.action_col}</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y divide-slate-50`}>
                            {filteredRequests.map((req, idx) => (
                                <tr key={req.id} className="hover:bg-slate-50 transition-all group">
                                    <td className="px-8 py-5">
                                        <div className="flex items-center gap-4">
                                            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-xs shadow-sm ring-1 ring-slate-200 bg-blue-50 text-blue-600`}>
                                                {req.employeeName.charAt(0)}
                                            </div>
                                            <div>
                                                <p className={`text-[13px] font-black uppercase tracking-tight ${colors.textMain}`}>{req.employeeName}</p>
                                                <p className="text-[10px] font-mono font-bold text-slate-400 mt-0.5">{req.employeeId}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-5">
                                        <span className={`text-[11px] font-bold uppercase tracking-tighter text-slate-600`}>
                                            {getLeaveTypeLabel(req.leaveType)}
                                        </span>
                                    </td>
                                    <td className="px-6 py-5">
                                        <div className="flex items-center gap-2">
                                            <div className="text-right">
                                                <p className={`text-[11px] font-black ${colors.textMain}`}>{formatDate(req.startDate)}</p>
                                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">{t.start_label}</p>
                                            </div>
                                            <div className="w-4 h-px bg-slate-300"></div>
                                            <div>
                                                <p className={`text-[11px] font-black ${colors.textMain}`}>{formatDate(req.endDate)}</p>
                                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">{t.end_label}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-5 text-center">
                                        <span className={`text-lg font-black text-blue-600`}>{req.totalDays}</span>
                                        <span className="text-[9px] font-bold text-slate-400 ml-1 uppercase">{t.day_unit_plural}</span>
                                    </td>
                                    <td className="px-6 py-5">
                                        <span className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border shadow-sm ${getStatusStyle(req.status)}`}>
                                            {getStatusLabel(req.status)}
                                        </span>
                                    </td>
                                    <td className="px-8 py-5 text-right">
                                        {req.status === 'Đang chờ duyệt' ? (
                                            <div className="flex justify-end gap-2">
                                                <button 
                                                    onClick={() => handleActionClick(req, 'reject')}
                                                    className="p-2.5 rounded-xl bg-rose-50 text-rose-500 border border-rose-100 hover:bg-rose-500 hover:text-white transition-all shadow-sm active:scale-95"
                                                    title={t.confirm_reject}
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                                                </button>
                                                <button 
                                                    onClick={() => handleActionClick(req, 'approve')}
                                                    className="p-2.5 rounded-xl bg-emerald-50 text-emerald-500 border border-emerald-100 hover:bg-emerald-500 hover:text-white transition-all shadow-sm active:scale-95"
                                                    title={t.confirm_approve}
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                                                </button>
                                            </div>
                                        ) : (
                                            <button 
                                                onClick={() => handleActionClick(req, 'approve')}
                                                className={`text-[10px] font-black uppercase tracking-widest hover:underline ${colors.textMuted} hover:text-blue-500 transition-colors`}
                                            >
                                                {t.view_detail}
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {filteredRequests.length === 0 && (
                    <div className="py-32 text-center flex flex-col items-center justify-center opacity-30 grayscale">
                        <div className="text-7xl mb-6">📂</div>
                        <p className="text-sm font-black uppercase tracking-[0.3em] text-slate-500">{t.no_leave_found}</p>
                        <p className="text-[10px] font-bold uppercase tracking-widest mt-2">{t.check_filter_hint}</p>
                    </div>
                )}
            </div>
            
            {selectedRequest && actionType && (
                <LeaveActionModal
                    request={selectedRequest}
                    action={actionType}
                    onClose={() => {setSelectedRequest(null); setActionType(null);}}
                    onConfirm={handleConfirmAction}
                    language={language}
                />
            )}

            <style>{`
                .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); border-radius: 10px; }
            `}</style>
        </div>
    );
};

export default LeaveManagement;
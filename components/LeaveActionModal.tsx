
import React, { useState } from 'react';
import { LeaveRequest, Language } from '../types';
import { formatDate } from '../utils/helpers';
import { translations } from '../utils/translations';

interface LeaveActionModalProps {
    request: LeaveRequest;
    action: 'approve' | 'reject';
    onClose: () => void;
    onConfirm: (notes: string) => void;
    language: Language;
}

const LeaveActionModal: React.FC<LeaveActionModalProps> = ({ request, action, onClose, onConfirm, language }) => {
    const [notes, setNotes] = useState('');
    const t = translations[language];

    const title = action === 'approve' ? t.approve_modal_title : t.reject_modal_title;
    const buttonText = action === 'approve' ? t.confirm_approve : t.confirm_reject;
    const buttonClass = action === 'approve' ? 'btn-primary' : 'btn-danger';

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
        <div className="modal-backdrop">
            <div className="modal-content !rounded-[32px] p-6 lg:p-8">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl lg:text-2xl font-black uppercase tracking-tight text-slate-900">{title}</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-900 transition-colors">
                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M6 18L18 6M6 6l12 12" strokeWidth="2.5" /></svg>
                    </button>
                </div>

                <div className="space-y-6 text-sm">
                    <div className="p-6 bg-slate-50 rounded-[24px] border border-slate-100 shadow-inner">
                        <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">{t.leave_details_title}</h4>
                        <div className="space-y-4">
                            <div className="flex justify-between items-baseline border-b border-slate-200/50 pb-2">
                                <span className="text-[10px] font-bold text-slate-500 uppercase">{t.staff_col}</span>
                                <span className="text-sm font-black text-slate-900 uppercase">{request.employeeName} ({request.employeeId})</span>
                            </div>
                            <div className="flex justify-between items-baseline border-b border-slate-200/50 pb-2">
                                <span className="text-[10px] font-bold text-slate-500 uppercase">{t.leave_type_col}</span>
                                <span className="text-sm font-black text-blue-600 uppercase">{getLeaveTypeLabel(request.leaveType)}</span>
                            </div>
                            <div className="flex justify-between items-baseline border-b border-slate-200/50 pb-2">
                                <span className="text-[10px] font-bold text-slate-500 uppercase">{t.leave_duration_col}</span>
                                <span className="text-sm font-black text-slate-900">{formatDate(request.startDate)} → {formatDate(request.endDate)}</span>
                            </div>
                            <div className="flex justify-between items-baseline border-b border-slate-200/50 pb-2">
                                <span className="text-[10px] font-bold text-slate-500 uppercase">{t.total_days_col}</span>
                                <span className="text-lg font-black text-slate-900">{request.totalDays} <span className="text-[10px] uppercase font-bold text-slate-400">{t.day_unit_plural}</span></span>
                            </div>
                        </div>
                        <div className="mt-6">
                             <p className="text-[10px] font-bold text-slate-500 uppercase mb-2">{t.employee_reason_label}</p>
                             <p className="p-4 bg-white border border-slate-100 rounded-xl text-slate-600 font-medium italic shadow-sm leading-relaxed">
                                {request.reason || t.no_reason_provided}
                             </p>
                        </div>
                    </div>
                    
                     {request.status !== 'Đang chờ duyệt' && request.managerNotes && (
                         <div className="p-6 bg-blue-50 rounded-[24px] border border-blue-100">
                             <h4 className="text-[10px] font-black uppercase tracking-widest text-blue-400 mb-2">{t.manager_notes_label}</h4>
                             <p className="p-4 bg-white border border-blue-100 rounded-xl text-blue-900 font-bold shadow-sm">
                                {request.managerNotes}
                             </p>
                         </div>
                     )}

                    {request.status === 'Đang chờ duyệt' && (
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest ml-1 text-slate-500">{t.manager_notes_label}</label>
                            <textarea
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                rows={3}
                                className="w-full p-4 bg-white border border-slate-200 rounded-2xl font-medium text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-all shadow-sm"
                                placeholder={action === 'reject' ? t.reject_reason_placeholder : t.manager_notes_placeholder}
                            ></textarea>
                        </div>
                    )}
                </div>

                <div className="flex flex-col sm:flex-row gap-3 mt-8">
                    <button 
                        onClick={onClose} 
                        className="flex-1 py-4 px-6 bg-slate-100 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all active:scale-95"
                    >
                        {t.close}
                    </button>
                    {request.status === 'Đang chờ duyệt' && (
                         <button 
                            onClick={() => onConfirm(notes)} 
                            className={`flex-[2] py-4 px-6 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl transition-all active:scale-95 text-white ${
                                action === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200' : 'bg-rose-600 hover:bg-rose-700 shadow-rose-200'
                            }`}
                         >
                            {buttonText}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default LeaveActionModal;

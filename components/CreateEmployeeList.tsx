
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Employee, Language, UserRole } from '../types';
import { translations } from '../utils/translations';
import { formatDate } from '../utils/helpers';
import * as XLSX from 'xlsx';
import { toPng } from 'html-to-image';

interface CreateEmployeeListProps {
    employees: Employee[];
    language: Language;
    userRole: UserRole;
    userDept: string;
}

interface CustomColData {
    id: string;
    labels: {
        vi: string;
        ko: string;
    };
    values: {
        vi: Record<string, string>; // employeeId -> value
        ko: Record<string, string>;
    };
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
            <div className={`${className} bg-slate-50 flex items-center justify-center text-slate-300 font-medium text-[10px] select-none uppercase border-dashed border border-slate-200`}>
                {fullName.substring(0, 1).toUpperCase()}
            </div>
        );
    }
    return <img src={imgSrc} alt={fullName} className={className} onError={handleError} crossOrigin="anonymous" />;
};

const CreateEmployeeList: React.FC<CreateEmployeeListProps> = ({ employees, language, userRole, userDept }) => {
    const t = translations[language];
    // Extend authorization to Sub Assy department
    const isAuthorized = userRole === 'admin' || userDept === 'Sub EQM' || userDept === 'Sub Assy';

    const [idInput, setIdInput] = useState('');
    const [reportTitle, setReportTitle] = useState(t.report_default_title);
    const [generatedList, setGeneratedList] = useState<Employee[]>([]);
    const [errorLog, setErrorLog] = useState<string[]>([]);
    
    const [selectedFields, setSelectedFields] = useState<string[]>(['ID_NhanVien', 'hoTen', 'avatarBase64', 'chucDanh', 'khuVuc', 'caLamViec']);
    const [customCols, setCustomCols] = useState<CustomColData[]>([]);
    const [numCustomToAdd, setNumCustomToAdd] = useState(1);
    const [printOrientation, setPrintOrientation] = useState<'portrait' | 'landscape'>('landscape');

    const [isIdEditorOpen, setIsIdEditorOpen] = useState(false);
    const [isFieldPickerOpen, setIsFieldPickerOpen] = useState(false);
    const [isExportingImage, setIsExportingImage] = useState(false);
    
    const resultRef = useRef<HTMLDivElement>(null);
    const printAreaRef = useRef<HTMLDivElement>(null);
    const idCount = useMemo(() => idInput.split(/[\s,;\n\t\r]+/).filter(id => id.trim()).length, [idInput]);

    const baseFieldOptions = useMemo(() => [
        { key: 'avatarBase64', label: t.photo_label, width: '60px' },
        { key: 'ID_NhanVien', label: t.employee_id, width: '70px' },
        { key: 'hoTen', label: t.full_name, width: '180px' },
        { key: 'gioiTinh', label: t.gender, width: '60px' },
        { key: 'ngaySinh', label: t.birth_date, width: '90px' },
        { key: 'chucDanh', label: t.title_stats, width: '140px' },
        { key: 'capBac', label: t.rank_stats, width: '100px' },
        { key: 'bac', label: t.tier, width: '50px' },
        { key: 'khuVuc', label: t.area_stats, width: '140px' },
        { key: 'caLamViec', label: t.shift_short, width: '50px' },
        { key: 'chiTiet', label: t.group_line, width: '120px' },
        { key: 'ngayBatDau', label: t.join_date, width: '90px' },
        { key: 'soDienThoai', label: t.phone_number, width: '100px' },
        { key: 'soCCCD', label: t.id_passport, width: '120px' },
        { key: 'trinhDoHocVan', label: t.education_level, width: '100px' },
        { key: 'quocTich', label: t.nationality, width: '90px' }
    ], [t]);

    useEffect(() => {
        setReportTitle(t.report_default_title);
    }, [language, t.report_default_title]);

    const handleToggleField = (key: string) => {
        setSelectedFields(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
    };

    const handleAddCustomCols = () => {
        const newCols: CustomColData[] = [];
        const startIdx = customCols.length + 1;
        for (let i = 0; i < numCustomToAdd; i++) {
            const id = `custom-${startIdx + i}`;
            newCols.push({ 
                id, 
                labels: { vi: `CỘT MỚI ${startIdx + i}`, ko: `추가 열 ${startIdx + i}` }, 
                values: { vi: {}, ko: {} } 
            });
        }
        setCustomCols(prev => [...prev, ...newCols]);
        setSelectedFields(prev => [...prev, ...newCols.map(c => c.id)]);
    };

    const handleUpdateCustomLabel = (id: string, label: string) => {
        setCustomCols(prev => prev.map(c => {
            if (c.id === id) {
                return {
                    ...c,
                    labels: { ...c.labels, [language]: label }
                };
            }
            return c;
        }));
    };

    const handleUpdateCustomValue = (colId: string, empId: string, value: string) => {
        setCustomCols(prev => prev.map(c => {
            if (c.id === colId) {
                return {
                    ...c,
                    values: {
                        ...c.values,
                        [language]: { ...c.values[language], [empId]: value }
                    }
                };
            }
            return c;
        }));
    };

    const handlePaste = (e: React.ClipboardEvent, startEmpIdx: number, startColId: string) => {
        const pasteData = e.clipboardData.getData('text');
        if (!pasteData) return;
        e.preventDefault();
        const rows = pasteData.split(/\r?\n/).filter(line => line.trim() !== '' || line.includes('\t'));
        const grid = rows.map(row => row.split('\t'));
        const visibleCustomCols = selectedFields.filter(f => f.startsWith('custom-'));
        const startCustomColIdx = visibleCustomCols.indexOf(startColId);
        if (startCustomColIdx === -1) return;
        setCustomCols(prev => {
            const nextCols = [...prev];
            grid.forEach((pRow, rIdx) => {
                const targetEmpIdx = startEmpIdx + rIdx;
                if (targetEmpIdx >= generatedList.length) return;
                const targetEmpId = String(generatedList[targetEmpIdx].ID_NhanVien);
                pRow.forEach((pCell, cIdx) => {
                    const targetColIdx = startCustomColIdx + cIdx;
                    if (targetColIdx >= visibleCustomCols.length) return;
                    const targetColId = visibleCustomCols[targetColIdx];
                    const colToUpdateIdx = nextCols.findIndex(c => c.id === targetColId);
                    if (colToUpdateIdx !== -1) {
                        nextCols[colToUpdateIdx] = {
                            ...nextCols[colToUpdateIdx],
                            values: {
                                ...nextCols[colToUpdateIdx].values,
                                [language]: {
                                    ...nextCols[colToUpdateIdx].values[language],
                                    [targetEmpId]: pCell.trim()
                                }
                            }
                        };
                    }
                });
            });
            return nextCols;
        });
    };

    const handleGenerate = () => {
        setIsIdEditorOpen(false);
        setIsFieldPickerOpen(false);
        setErrorLog([]);
        const inputIds = idInput.split(/[\s,;\n\t\r]+/).map(id => id.trim().replace(/\.0$/, '')).filter(id => id !== '');
        if (inputIds.length === 0) return alert(language === 'vi' ? "Vui lòng nhập ID." : "ID를 입력하십시오.");
        const results: Employee[] = [];
        const missing: string[] = [];
        inputIds.forEach(inputID => {
            const found = employees.find(e => {
                const matchesId = String(e.ID_NhanVien).replace(/\.0$/, '').trim() === inputID;
                if (!matchesId) return false;
                if (userRole !== 'admin' && (userDept === 'Sub EQM' || userDept === 'Sub Assy')) {
                    return e.boPhan === userDept || (userDept === 'Sub EQM' && e.boPhan === 'EQM');
                }
                return true;
            });
            if (found) results.push(found);
            else missing.push(inputID);
        });
        setGeneratedList(results);
        if (missing.length > 0) setErrorLog(missing);
        if (results.length > 0) {
            setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
        }
    };

    const handleExportExcelWithCustom = () => {
        const exportData = generatedList.map(emp => {
            const row: any = {};
            selectedFields.forEach(fieldKey => {
                const baseField = baseFieldOptions.find(f => f.key === fieldKey);
                if (baseField) {
                    let val = (emp as any)[fieldKey];
                    if (fieldKey.toLowerCase().includes('ngay')) val = formatDate(val);
                    row[baseField.label] = val || '';
                } else {
                    const customCol = customCols.find(c => c.id === fieldKey);
                    if (customCol) {
                        row[customCol.labels[language]] = customCol.values[language][emp.ID_NhanVien] || '';
                    }
                }
            });
            return row;
        });
        const ws = XLSX.utils.json_to_sheet(exportData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Danh sách");
        XLSX.writeFile(wb, `${reportTitle}.xlsx`);
    };

    const handleExportImage = async () => {
        if (!printAreaRef.current) return;
        setIsExportingImage(true);
        try {
            await document.fonts.ready;
            const dataUrl = await toPng(printAreaRef.current, {
                quality: 1,
                pixelRatio: 4,
                backgroundColor: '#ffffff',
                cacheBust: true,
                style: {
                    borderRadius: '0',
                    transform: 'none',
                    overflow: 'visible'
                }
            });
            const link = document.createElement('a');
            link.download = `${reportTitle}.png`;
            link.href = dataUrl;
            link.click();
        } catch (err) {
            console.error('Export image error:', err);
        } finally {
            setIsExportingImage(false);
        }
    };

    if (!isAuthorized) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="bg-white p-12 rounded-[40px] shadow-2xl border border-rose-100 text-center space-y-6">
                    <div className="text-6xl">🔒</div>
                    <h3 className="text-2xl font-black text-rose-600 uppercase">Truy cập hạn chế</h3>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-[1600px] mx-auto space-y-6 animate-in fade-in duration-700 pb-24 px-4 sm:px-0">
            <style>{`
                .avatar-doc { width: 50px; height: 65px; object-fit: cover; border-radius: 4px; border: 0.5pt solid #e2e8f0; }
                .custom-col-input { background: transparent; border: none; font-weight: 600; width: 100%; text-align: left; color: inherit; padding: 2px; }
                .custom-col-input:focus { outline: 1px solid #3b82f6; background: #fff; }
                .editable-cell { min-height: 20px; outline: none; width: 100%; white-space: pre-wrap; cursor: text; padding: 4px; font-size: inherit; }
                .editable-cell:focus { background: #f8fafc; outline: 1px solid #3b82f6; }
                
                @media print {
                    .no-print, .sidebar, .header, .sidebar-backdrop, .bottom-nav { display: none !important; }
                    body { background: white !important; margin: 0 !important; padding: 0 !important; overflow: visible !important; }
                    .main-content { margin: 0 !important; padding: 0 !important; width: 100% !important; display: block !important; overflow: visible !important; }
                    .page-content { padding: 0 !important; overflow: visible !important; }
                    .print-container { box-shadow: none !important; border: none !important; padding: 0 !important; width: 100% !important; margin: 0 !important; }
                    
                    table { width: 100% !important; border-collapse: collapse !important; border: 0.5pt solid #cbd5e1 !important; table-layout: auto !important; }
                    th, td { border: 0.5pt solid #cbd5e1 !important; font-size: 7.5pt !important; padding: 6px 4px !important; font-weight: 400 !important; color: #1e293b !important; vertical-align: middle !important; word-break: break-word !important; }
                    th { background-color: #f8fafc !important; font-weight: 700 !important; text-transform: uppercase; color: #64748b !important; -webkit-print-color-adjust: exact; }
                    tr { page-break-inside: avoid !important; page-break-after: auto !important; }
                    
                    .custom-col-input { border: none !important; outline: none !important; pointer-events: none !important; padding: 0 !important; }
                    @page { 
                        size: A4 ${printOrientation}; 
                        margin: 10mm;
                    }
                }

                .print-area {
                    background: white;
                    min-height: 100%;
                    width: 100%;
                    color: #1e293b;
                }

                .data-cell-text {
                    font-weight: 500;
                    color: #334155;
                }
            `}</style>

            <div className="bg-white sticky top-4 z-[50] flex flex-row flex-wrap items-stretch lg:items-center gap-2 lg:gap-3 p-2 lg:p-3 rounded-[24px] border border-slate-200 shadow-xl no-print">
                <button 
                    onClick={() => { setIsIdEditorOpen(!isIdEditorOpen); setIsFieldPickerOpen(false); }}
                    className={`flex items-center gap-3 px-5 py-3 rounded-2xl transition-all border-2 ${idCount > 0 ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg' : 'bg-slate-50 border-transparent text-slate-500'}`}
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283-.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                    <div className="text-left">
                        <p className="text-[10px] font-black uppercase tracking-tighter leading-none mb-0.5">{t.paste_id}</p>
                        <p className="text-[9px] font-bold opacity-80 leading-none">{idCount} {t.personnel_count}</p>
                    </div>
                </button>

                {isIdEditorOpen && (
                    <div className="absolute top-full left-0 mt-3 w-[340px] bg-white rounded-[28px] border border-slate-200 shadow-2xl p-5 z-[100] animate-in zoom-in duration-200">
                        <textarea 
                            autoFocus
                            value={idInput}
                            onChange={(e) => setIdInput(e.target.value)}
                            className="w-full h-64 p-4 bg-slate-50 border border-slate-200 rounded-[20px] focus:ring-2 focus:ring-indigo-500 outline-none font-mono text-xs mb-4"
                            placeholder={t.id_list_placeholder}
                        />
                        <div className="flex justify-between">
                            <button onClick={() => setIdInput('')} className="text-rose-500 text-[10px] font-black uppercase">Xóa hết</button>
                            <button onClick={() => setIsIdEditorOpen(false)} className="px-6 py-2 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase">Xong</button>
                        </div>
                    </div>
                )}

                <button 
                    onClick={() => { setIsFieldPickerOpen(!isFieldPickerOpen); setIsIdEditorOpen(false); }}
                    className={`flex items-center gap-3 px-5 py-3 rounded-2xl transition-all border-2 ${selectedFields.length > 0 ? 'bg-emerald-600 border-emerald-500 text-white shadow-lg' : 'bg-slate-50 border-transparent text-slate-500'}`}
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" strokeWidth="2.5"/></svg>
                    <div className="text-left">
                        <p className="text-[10px] font-black uppercase tracking-tighter leading-none mb-0.5">{t.select_cols}</p>
                        <p className="text-[9px] font-bold opacity-80 leading-none">{selectedFields.length} trường</p>
                    </div>
                </button>

                {isFieldPickerOpen && (
                    <div className="absolute top-full left-[120px] mt-3 w-[460px] max-h-[80vh] bg-white rounded-[32px] border border-slate-200 shadow-2xl p-6 z-[100] animate-in zoom-in duration-200 flex flex-col">
                        <div className="flex justify-between items-center mb-4 shrink-0">
                            <h4 className="text-xs font-black uppercase tracking-widest text-slate-900">Thiết lập cột hiển thị</h4>
                            <div className="flex gap-2">
                                <button onClick={() => setSelectedFields(baseFieldOptions.map(f => f.key))} className="text-[9px] font-black text-indigo-600 uppercase">Tất cả</button>
                                <button onClick={() => setSelectedFields([])} className="text-[9px] font-black text-slate-400 uppercase">Xóa hết</button>
                            </div>
                        </div>
                        
                        <div className="flex-grow overflow-y-auto custom-scrollbar space-y-6 pr-2">
                            <div className="grid grid-cols-2 gap-2">
                                {baseFieldOptions.map(field => (
                                    <button 
                                        key={field.key}
                                        onClick={() => handleToggleField(field.key)}
                                        className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-all ${selectedFields.includes(field.key) ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-white border-slate-100 text-slate-400'}`}
                                    >
                                        <div className={`w-4 h-4 rounded border flex items-center justify-center ${selectedFields.includes(field.key) ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-slate-50 border-slate-200'}`}>
                                            {selectedFields.includes(field.key) && <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="4"><path d="M5 13l4 4L19 7" /></svg>}
                                        </div>
                                        <span className="text-[10px] font-bold uppercase truncate">{field.label}</span>
                                    </button>
                                ))}
                            </div>
                            <div className="pt-4 border-t border-slate-100">
                                <div className="flex items-center justify-between mb-3">
                                    <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Cột tùy chỉnh (Nhập liệu tự do)</h5>
                                    <div className="flex items-center gap-2">
                                        <input 
                                            type="number" 
                                            min="1" max="10"
                                            value={numCustomToAdd}
                                            onChange={(e) => setNumCustomToAdd(parseInt(e.target.value) || 1)}
                                            className="w-12 h-8 px-2 border rounded-lg text-xs font-bold text-center"
                                        />
                                        <button onClick={handleAddCustomCols} className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-[9px] font-black uppercase shadow-sm">+ Thêm</button>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    {customCols.map(col => (
                                        <button 
                                            key={col.id}
                                            onClick={() => handleToggleField(col.id)}
                                            className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-all ${selectedFields.includes(col.id) ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-slate-100 text-slate-400'}`}
                                        >
                                            <div className={`w-4 h-4 rounded border flex items-center justify-center ${selectedFields.includes(col.id) ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-slate-50 border-slate-200'}`}>
                                                {selectedFields.includes(col.id) && <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="4"><path d="M5 13l4 4L19 7" /></svg>}
                                            </div>
                                            <span className="text-[10px] font-bold uppercase truncate">{col.labels[language]}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <button onClick={() => setIsFieldPickerOpen(false)} className="w-full mt-6 py-3 bg-slate-900 text-white rounded-2xl text-xs font-black uppercase tracking-widest">Xác nhận</button>
                    </div>
                )}

                <input 
                    type="text"
                    value={reportTitle}
                    onChange={(e) => setReportTitle(e.target.value)}
                    className="flex-grow h-12 px-5 bg-slate-50 border-2 border-transparent focus:border-indigo-400 rounded-2xl outline-none text-[11px] font-bold tracking-tight"
                    placeholder={t.report_title_label}
                />

                <button 
                    onClick={handleGenerate}
                    className="h-12 px-8 bg-slate-900 hover:bg-black text-white rounded-[24px] font-black uppercase tracking-[0.2em] text-[11px] shadow-xl active:scale-95 transition-all"
                >
                    🚀 KHỞI TẠO
                </button>
            </div>

            {generatedList.length > 0 ? (
                <div ref={resultRef} className="animate-in slide-in-from-bottom-8 duration-700">
                    <div className="bg-white rounded-[44px] p-6 lg:p-12 border border-slate-100 shadow-2xl print-container">
                        
                        <div className="no-print flex flex-col md:flex-row justify-between items-start md:items-center bg-blue-50 p-6 rounded-[32px] mb-10 gap-6 border border-blue-100">
                            <div className="max-w-xl">
                                <h3 className="text-xl font-black text-blue-900 uppercase">THIẾT LẬP XUẤT BẢN</h3>
                                <p className="text-[10px] font-bold text-blue-600 uppercase mt-1 tracking-widest flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse"></span>
                                    Giao diện in được tinh chỉnh font chữ nhỏ gọn, ảnh thẻ phóng lớn sắc nét và layout tối giản.
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-3">
                                <div className="flex bg-white p-1 rounded-xl border border-blue-200 shadow-sm">
                                    <button 
                                        onClick={() => setPrintOrientation('portrait')}
                                        className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase transition-all ${printOrientation === 'portrait' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-blue-500'}`}
                                    >
                                        Khổ Dọc
                                    </button>
                                    <button 
                                        onClick={() => setPrintOrientation('landscape')}
                                        className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase transition-all ${printOrientation === 'landscape' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-blue-500'}`}
                                    >
                                        Khổ Ngang
                                    </button>
                                </div>
                                <button onClick={handleExportImage} disabled={isExportingImage} className="px-6 py-3 bg-white border border-slate-200 text-slate-700 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-sm hover:border-blue-400 transition-all">
                                    {isExportingImage ? 'ĐANG TẠO...' : 'TẢI ẢNH (HD)'}
                                </button>
                                <button onClick={() => window.print()} className="px-6 py-3 bg-slate-900 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-lg shadow-slate-100">XUẤT PDF / IN</button>
                                <button onClick={handleExportExcelWithCustom} className="px-6 py-3 bg-emerald-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-lg shadow-emerald-100">XUẤT EXCEL</button>
                            </div>
                        </div>

                        <div ref={printAreaRef} className="print-area">
                            <div className="flex flex-col items-center text-center space-y-4 mb-8 pt-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-black rounded-lg flex items-center justify-center text-white font-black text-xl">S</div>
                                    <div className="text-left">
                                        <h1 className="text-[12px] font-black uppercase tracking-tight leading-none text-black">SmartStaff CORE ERP</h1>
                                        <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mt-1">Personnel Documentation Services</p>
                                    </div>
                                </div>
                                <h2 className="text-3xl font-black text-black px-4">{reportTitle}</h2>
                                <div className="flex items-center gap-6 text-[9px] font-medium text-slate-500 uppercase tracking-widest">
                                    <span>Ngày trích xuất: {new Date().toLocaleDateString('vi-VN')}</span>
                                    <span className="opacity-20">|</span>
                                    <span>Số lượng: {generatedList.length} nhân sự</span>
                                </div>
                            </div>

                            <div className="w-full">
                                <table className="w-full border-collapse">
                                    <thead>
                                        <tr className="bg-slate-50">
                                            <th className="text-center w-[40px]">{t.stt_label}</th>
                                            {selectedFields.map(key => {
                                                const baseField = baseFieldOptions.find(f => f.key === key);
                                                const customField = customCols.find(c => c.id === key);
                                                
                                                if (baseField) {
                                                    return (
                                                        <th key={key} style={{ width: baseField.width }}>
                                                            {baseField.label}
                                                        </th>
                                                    );
                                                } else if (customField) {
                                                    return (
                                                        <th key={key} className="text-left">
                                                            <input 
                                                                type="text" 
                                                                value={customField.labels[language]}
                                                                onChange={(e) => handleUpdateCustomLabel(customField.id, e.target.value)}
                                                                className="custom-col-input no-print placeholder:text-blue-300"
                                                            />
                                                            <span className="hidden print:inline">{customField.labels[language]}</span>
                                                        </th>
                                                    );
                                                }
                                                return null;
                                            })}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200">
                                        {generatedList.map((emp, idx) => (
                                            <tr key={`${emp.ID_NhanVien}-${idx}`} className="page-break-avoid">
                                                <td className="text-center font-medium">{idx + 1}</td>
                                                {selectedFields.map(key => {
                                                    const baseField = baseFieldOptions.find(f => f.key === key);
                                                    const customField = customCols.find(c => c.id === key);

                                                    if (baseField) {
                                                        if (key === 'avatarBase64') {
                                                            return (
                                                                <td key={key} className="text-center">
                                                                    <div className="avatar-doc flex items-center justify-center bg-slate-50 mx-auto overflow-hidden">
                                                                        <AvatarLoader empId={String(emp.ID_NhanVien)} fullName={emp.hoTen} className="w-full h-full object-cover" />
                                                                    </div>
                                                                </td>
                                                            );
                                                        }
                                                        let val = (emp as any)[key];
                                                        if (key.toLowerCase().includes('ngay')) val = formatDate(val);
                                                        return (
                                                            <td key={key} className="data-cell-text">
                                                                {val || '-'}
                                                            </td>
                                                        );
                                                    } else if (customField) {
                                                        return (
                                                            <td key={key} className="min-w-[120px]">
                                                                <div 
                                                                    contentEditable 
                                                                    suppressContentEditableWarning
                                                                    className="editable-cell data-cell-text"
                                                                    onBlur={(e) => handleUpdateCustomValue(customField.id, String(emp.ID_NhanVien), e.currentTarget.innerText)}
                                                                    onPaste={(e) => handlePaste(e, idx, customField.id)}
                                                                >
                                                                    {customField.values[language][emp.ID_NhanVien] || ''}
                                                                </div>
                                                            </td>
                                                        );
                                                    }
                                                    return null;
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="mt-12 flex justify-between px-10">
                                <div className="text-center space-y-16">
                                    <p className="text-[10px] font-bold uppercase text-slate-500">{t.prepared_by_label}</p>
                                    <p className="text-[11px] font-bold uppercase text-black">{userRole === 'admin' ? 'BỘ PHẬN NHÂN SỰ' : 'BỘ PHẬN ĐIỀU HÀNH'}</p>
                                </div>
                                <div className="text-center space-y-16">
                                    <p className="text-[10px] font-bold uppercase text-slate-500">{t.confirmed_by_label}</p>
                                    <p className="text-[10px] font-medium uppercase italic text-slate-300">(Ký và ghi rõ họ tên)</p>
                                </div>
                                <div className="text-center space-y-16">
                                    <p className="text-[10px] font-bold uppercase text-slate-500">{t.approved_by_label}</p>
                                    <p className="text-[10px] font-medium uppercase italic text-slate-300">(Ký và đóng dấu)</p>
                                </div>
                            </div>
                            <div className="pt-10 text-center pb-4">
                                <p className="text-[8px] font-medium text-slate-400 uppercase tracking-widest">© 2026 SmartStaff Enterprise OS - Professional Data Export</p>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="min-h-[500px] rounded-[60px] border-4 border-dashed border-slate-100 bg-slate-50/20 flex flex-col items-center justify-center text-center p-12">
                    <div className="w-28 h-28 bg-white rounded-[40px] flex items-center justify-center text-6xl mb-8 shadow-xl">📝</div>
                    <h3 className="text-3xl font-black text-slate-300 uppercase tracking-tighter">{t.extract_system_ready}</h3>
                    <p className="text-sm font-bold text-slate-400 mt-3 max-w-sm leading-relaxed uppercase tracking-widest opacity-60">{t.extract_system_desc}</p>
                </div>
            )}
        </div>
    );
};

export default CreateEmployeeList;

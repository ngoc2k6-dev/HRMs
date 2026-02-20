
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { OrgChart, OrgNode, Employee, UserRole, OrgRole, Language } from '../types';
import { translations } from '../utils/translations';

interface OrgChartManagementProps {
  userRole: UserRole;
  employees: Employee[];
  language: Language;
}

const STORAGE_KEY = 'HRM_CUSTOM_ORG_CHART';

const DEFAULT_ROOT: OrgNode = {
    id: 'root-manual',
    role: 'Korean Manager',
    children: []
};

const OrgChartManagement: React.FC<OrgChartManagementProps> = ({ userRole, employees, language }) => {
    const t = translations[language];
    const [mode, setMode] = useState<'AUTO' | 'MANUAL'>('AUTO');
    const [activeChart, setActiveChart] = useState<OrgNode | null>(null);
    const [manualChart, setManualChart] = useState<OrgNode>(() => {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? JSON.parse(saved) : DEFAULT_ROOT;
    });
    
    const [transform, setTransform] = useState({ x: 0, y: 0, scale: 0.8 });
    const [isSelectingEmployee, setIsSelectingEmployee] = useState<{parentId: string} | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    
    const containerRef = useRef<HTMLDivElement>(null);
    const isDragging = useRef(false);
    const startPos = useRef({ x: 0, y: 0 });

    // --- LOGIC: AUTO GENERATE ---
    const generateAutoChart = () => {
        const activeEmps = employees.filter(e => e.tinhTrangLamViec.tinhTrang !== 'Đã nghỉ việc');
        const km = activeEmps.find(e => e.chucDanh === 'Korean Manager');
        if (!km) return null;

        const buildNode = (emp: Employee): OrgNode => {
            let children: OrgNode[] = [];
            if (emp.chucDanh === 'Korean Manager') {
                children = activeEmps.filter(e => e.chucDanh === 'Part Leader').map(p => buildNode(p));
            } else if (emp.chucDanh === 'Part Leader') {
                children = activeEmps.filter(e => e.chucDanh === 'Sub Part Leader' && e.khuVuc === emp.khuVuc).map(s => buildNode(s));
                if (children.length === 0) {
                   children = activeEmps.filter(e => e.chucDanh === 'Leader' && e.khuVuc === emp.khuVuc).map(l => buildNode(l));
                }
            } else if (emp.chucDanh === 'Sub Part Leader') {
                children = activeEmps.filter(e => e.chucDanh === 'Leader' && e.chiTiet === emp.chiTiet).map(l => buildNode(l));
            } else if (emp.chucDanh === 'Leader') {
                const sls = activeEmps.filter(e => e.chucDanh === 'Sub Leader' && e.chiTiet === emp.chiTiet);
                if (sls.length > 0) children = sls.map(s => buildNode(s));
                else {
                    const count = activeEmps.filter(e => e.chucDanh === 'Team Member' && e.chiTiet === emp.chiTiet).length;
                    if (count > 0) children = [{ id: `tm-${emp.ID_NhanVien}`, role: 'Team Member', memberCount: count, children: [] }];
                }
            } else if (emp.chucDanh === 'Sub Leader') {
                const count = activeEmps.filter(e => e.chucDanh === 'Team Member' && e.chiTiet === emp.chiTiet).length;
                if (count > 0) children = [{ id: `tm-${emp.ID_NhanVien}`, role: 'Team Member', memberCount: count, children: [] }];
            }

            return { id: emp.ID_NhanVien.toString(), role: emp.chucDanh as OrgRole, employeeId: emp.ID_NhanVien.toString(), children };
        };

        const chart = buildNode(km);
        if (mode === 'AUTO') setActiveChart(chart);
        return chart;
    };

    useEffect(() => {
        if (mode === 'AUTO') generateAutoChart();
        else setActiveChart(manualChart);
    }, [employees, mode, manualChart]);

    useEffect(() => {
        if (mode === 'MANUAL') localStorage.setItem(STORAGE_KEY, JSON.stringify(manualChart));
    }, [manualChart, mode]);

    // --- MANUAL EDIT ACTIONS ---
    const addNode = (parentId: string, employee: Employee | null, isGroup: boolean = false) => {
        const newNode: OrgNode = {
            id: isGroup ? `group-${Date.now()}` : `emp-${employee?.ID_NhanVien}-${Date.now()}`,
            role: isGroup ? 'Group' : (employee?.chucDanh as OrgRole || 'Team Member'),
            employeeId: employee?.ID_NhanVien.toString(),
            groupName: isGroup ? 'Phòng ban mới' : undefined,
            children: []
        };

        const updateTree = (nodes: OrgNode[]): OrgNode[] => {
            return nodes.map(node => {
                if (node.id === parentId) return { ...node, children: [...node.children, newNode] };
                return { ...node, children: updateTree(node.children) };
            });
        };

        if (manualChart.id === parentId) {
            setManualChart(prev => ({ ...prev, children: [...prev.children, newNode] }));
        } else {
            setManualChart(prev => ({ ...prev, children: updateTree(prev.children) }));
        }
        setIsSelectingEmployee(null);
    };

    const removeNode = (id: string) => {
        if (id === manualChart.id) return;
        const filterTree = (nodes: OrgNode[]): OrgNode[] => {
            return nodes.filter(n => n.id !== id).map(n => ({ ...n, children: filterTree(n.children) }));
        };
        setManualChart(prev => ({ ...prev, children: filterTree(prev.children) }));
    };

    // --- PAN & ZOOM ---
    const onMouseDown = (e: React.MouseEvent) => {
        if ((e.target as HTMLElement).closest('.node-controls')) return;
        isDragging.current = true;
        startPos.current = { x: e.clientX - transform.x, y: e.clientY - transform.y };
    };
    const onMouseMove = (e: React.MouseEvent) => {
        if (!isDragging.current) return;
        setTransform(prev => ({ ...prev, x: e.clientX - startPos.current.x, y: e.clientY - startPos.current.y }));
    };
    const onMouseUp = () => { isDragging.current = false; };

    const filteredEmployees = useMemo(() => {
        if (!searchTerm) return [];
        return employees.filter(e => 
            e.hoTen.toLowerCase().includes(searchTerm.toLowerCase()) || 
            e.ID_NhanVien.toString().includes(searchTerm)
        ).slice(0, 10);
    }, [searchTerm, employees]);

    // --- RENDER NODE ---
    const renderNode = (node: OrgNode) => {
        const emp = employees.find(e => e.ID_NhanVien.toString() === node.employeeId);
        const isGroup = node.role === 'Group';
        
        return (
            <li key={node.id}>
                <div className={`node-card group/card border-2 ${isGroup ? 'border-indigo-200 bg-indigo-50/30' : 'border-slate-100'}`}>
                    <div className={`node-role-bar ${
                        node.role === 'Korean Manager' ? 'role-km' : 
                        node.role === 'Part Leader' ? 'role-pl' :
                        node.role === 'Leader' ? 'role-leader' : 
                        isGroup ? 'bg-indigo-500' : 'role-tm'
                    }`}></div>
                    
                    <div className="p-3 relative">
                        {node.memberCount ? (
                            <div className="text-center py-1">
                                <span className="text-xl font-black text-blue-600">{node.memberCount}</span>
                                <p className="text-[8px] font-bold text-gray-400 uppercase">Team Members</p>
                            </div>
                        ) : (
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center font-bold border ${isGroup ? 'bg-indigo-100 border-indigo-200 text-indigo-400' : 'bg-slate-50 border-slate-200 text-slate-300'}`}>
                                    {emp?.avatarBase64 ? <img src={emp.avatarBase64} className="w-full h-full object-cover rounded-full" /> : (isGroup ? 'G' : emp?.hoTen.charAt(0) || '?')}
                                </div>
                                <div className="text-left min-w-0">
                                    <h4 className="text-[11px] font-black text-slate-800 truncate uppercase">{isGroup ? (node.groupName || 'Phòng ban') : (emp?.hoTen || 'Chưa gán')}</h4>
                                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter">{node.role}</p>
                                    {!isGroup && emp && <p className="text-[8px] text-blue-500 font-mono">{emp.ID_NhanVien}</p>}
                                </div>
                            </div>
                        )}

                        {/* Edit Controls */}
                        {mode === 'MANUAL' && userRole === 'admin' && (
                            <div className="node-controls absolute -top-2 -right-2 flex gap-1 opacity-0 group-hover/card:opacity-100 transition-opacity">
                                <button onClick={() => setIsSelectingEmployee({parentId: node.id})} className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg hover:scale-110 active:scale-95">+</button>
                                {node.id !== manualChart.id && (
                                    <button onClick={() => removeNode(node.id)} className="w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center shadow-lg hover:scale-110 active:scale-95">×</button>
                                )}
                            </div>
                        )}
                    </div>
                </div>
                {node.children.length > 0 && <ul>{node.children.map(child => renderNode(child))}</ul>}
            </li>
        );
    };

    return (
        <div className="flex flex-col h-full space-y-4">
            <style>{`
                .org-tree-container { overflow: auto; width: 100%; height: 100%; cursor: grab; background-image: radial-gradient(#e5e7eb 1px, transparent 1px); background-size: 24px 24px; }
                .org-tree-container:active { cursor: grabbing; }
                .tf-tree { text-align: center; display: inline-block; padding: 60px; }
                .tf-tree ul { display: flex; justify-content: center; position: relative; padding-top: 20px; gap: 20px; }
                .tf-tree li { list-style-type: none; position: relative; padding: 20px 5px 0 5px; transition: all 0.3s; }
                .tf-tree li::before, .tf-tree li::after { content: ''; position: absolute; top: 0; right: 50%; border-top: 2px solid #cbd5e1; width: 50%; height: 20px; }
                .tf-tree li::after { right: auto; left: 50%; border-left: 2px solid #cbd5e1; }
                .tf-tree li:only-child::after, .tf-tree li:only-child::before { display: none; }
                .tf-tree li:first-child::before, .tf-tree li:last-child::after { border: 0 none; }
                .tf-tree li:last-child::before { border-right: 2px solid #cbd5e1; border-radius: 0 5px 0 0; }
                .tf-tree li:first-child::after { border-radius: 5px 0 0 0; }
                .tf-tree ul ul::before { content: ''; position: absolute; top: 0; left: 50%; border-left: 2px solid #cbd5e1; width: 0; height: 20px; }
                .node-card { display: inline-flex; flex-direction: column; background: white; min-width: 150px; max-width: 200px; border-radius: 14px; box-shadow: 0 4px 12px -2px rgb(0 0 0 / 0.08); overflow: visible; position: relative; z-index: 10; transition: transform 0.2s; }
                .node-card:hover { transform: translateY(-2px); }
                .node-role-bar { height: 4px; width: 100%; border-radius: 14px 14px 0 0; }
                .role-km { background-color: #0f172a; }
                .role-pl { background-color: #2563eb; }
                .role-leader { background-color: #10b981; }
                .role-tm { background-color: #94a3b8; }
            `}</style>
            
            <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-center gap-4 z-20">
                <div className="flex items-center gap-4">
                    <div className="flex bg-slate-100 p-1 rounded-xl">
                        <button onClick={() => setMode('AUTO')} className={`px-4 py-2 rounded-lg text-xs font-black uppercase transition-all ${mode === 'AUTO' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>Tự động</button>
                        <button onClick={() => setMode('MANUAL')} className={`px-4 py-2 rounded-lg text-xs font-black uppercase transition-all ${mode === 'MANUAL' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}>Tùy chỉnh</button>
                    </div>
                    <div className="h-6 w-px bg-slate-200 hidden md:block"></div>
                    <h2 className="text-sm font-black text-slate-800 uppercase tracking-tight hidden lg:block">Sơ đồ tổ chức {mode === 'AUTO' ? '(Dữ liệu thực)' : '(Bản thiết kế)'}</h2>
                </div>

                <div className="flex items-center gap-2">
                    {mode === 'MANUAL' && (
                        <button onClick={() => { if(confirm('Đặt lại sơ đồ về mặc định?')) setManualChart(DEFAULT_ROOT); }} className="btn btn-danger-outline text-[10px] py-1.5 px-3 uppercase font-bold">Reset</button>
                    )}
                    <div className="flex items-center bg-slate-100 rounded-xl p-1 gap-1">
                        <button onClick={() => setTransform(p => ({...p, scale: Math.max(0.2, p.scale - 0.1)}))} className="w-8 h-8 flex items-center justify-center hover:bg-white rounded-lg transition-all font-bold text-slate-600">-</button>
                        <span className="px-1 text-[10px] font-black text-slate-500 w-10 text-center">{Math.round(transform.scale * 100)}%</span>
                        <button onClick={() => setTransform(p => ({...p, scale: Math.min(2, p.scale + 0.1)}))} className="w-8 h-8 flex items-center justify-center hover:bg-white rounded-lg transition-all font-bold text-slate-600">+</button>
                    </div>
                    <button onClick={() => setTransform({ x: 0, y: 0, scale: 0.8 })} className="p-2 hover:bg-slate-100 rounded-lg text-slate-400" title="Căn giữa">
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
                    </button>
                </div>
            </div>

            <div 
                className="org-tree-container flex-grow rounded-[40px] border-2 border-slate-100 relative bg-slate-50 shadow-inner"
                onMouseDown={onMouseDown}
                onMouseMove={onMouseMove}
                onMouseUp={onMouseUp}
                onMouseLeave={onMouseUp}
                ref={containerRef}
            >
                <div 
                    className="tf-tree transition-transform duration-75 origin-top"
                    style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})` }}
                >
                    {activeChart && <ul>{renderNode(activeChart)}</ul>}
                </div>
            </div>

            {/* Employee Picker Modal */}
            {isSelectingEmployee && (
                <div className="modal-backdrop !items-start pt-20">
                    <div className="modal-content max-w-md !rounded-[32px]">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-black uppercase tracking-tighter text-slate-900">Thêm vào sơ đồ</h3>
                            <button onClick={() => setIsSelectingEmployee(null)} className="text-slate-400 hover:text-slate-600 text-2xl">&times;</button>
                        </div>
                        <div className="space-y-4">
                            <button onClick={() => addNode(isSelectingEmployee.parentId, null, true)} className="w-full p-4 rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50 text-indigo-600 font-bold hover:bg-indigo-100 transition-colors flex items-center justify-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" /></svg>
                                Tạo Nhóm / Phòng ban mới
                            </button>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg></span>
                                <input type="text" placeholder="Tìm tên hoặc ID nhân viên..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-3 rounded-2xl bg-slate-100 border-none focus:ring-2 focus:ring-blue-500 font-medium" />
                            </div>
                            <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar">
                                {filteredEmployees.map(emp => (
                                    <div key={emp.ID_NhanVien} onClick={() => addNode(isSelectingEmployee.parentId, emp)} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:border-blue-500 hover:bg-blue-50 cursor-pointer transition-all">
                                        <div className="w-8 h-8 rounded-full bg-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center font-bold text-slate-400 text-xs">{emp.avatarBase64 ? <img src={emp.avatarBase64} className="w-full h-full object-cover" /> : emp.hoTen.charAt(0)}</div>
                                        <div className="min-w-0">
                                            <p className="text-[11px] font-black text-slate-800 uppercase truncate">{emp.hoTen}</p>
                                            <p className="text-[9px] text-slate-400">{emp.ID_NhanVien} • {emp.chucDanh}</p>
                                        </div>
                                    </div>
                                ))}
                                {searchTerm && filteredEmployees.length === 0 && <p className="text-center py-4 text-xs text-slate-400 italic">Không tìm thấy nhân viên phù hợp.</p>}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OrgChartManagement;

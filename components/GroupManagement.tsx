
import React, { useState, useMemo } from 'react';
import { Employee } from '../types';
import * as XLSX from 'xlsx';

interface GroupManagementProps {
    employees: Employee[];
}

// Hierarchy Order Definition
const HIERARCHY_ORDER = [
    'Korean Manager',
    'Part Leader',
    'Sub Part Leader',
    'Leader',
    'Sub Leader',
    'Team Member'
];

// Mock Data for Equipment (since not in DB)
const MOCK_EQUIPMENT: Record<string, Array<{ name: string; status: 'Operational' | 'Maintenance' | 'Down'; id: string }>> = {
    'Sub Assembly': [
        { id: 'EQ-01', name: 'Wave Soldering Machine A', status: 'Operational' },
        { id: 'EQ-02', name: 'Auto Screwdriver Bot', status: 'Operational' },
        { id: 'EQ-03', name: 'Conveyor Belt L1', status: 'Maintenance' },
    ],
    'Main Assembly': [
        { id: 'EQ-04', name: 'Robot Arm Kuka', status: 'Operational' },
        { id: 'EQ-05', name: 'Press Machine 50T', status: 'Down' },
    ],
    'Testing': [
        { id: 'EQ-06', name: 'ICT Tester Gen3', status: 'Operational' },
        { id: 'EQ-07', name: 'FCT Jig Set', status: 'Operational' },
        { id: 'EQ-08', name: 'Vision Inspection Unit', status: 'Operational' },
    ],
    'Maintenance': [
        { id: 'EQ-09', name: 'CNC Lathe', status: 'Operational' },
        { id: 'EQ-10', name: 'Welding Station', status: 'Operational' },
    ]
};

// Mock Data for Tasks/KPI
const MOCK_TASKS: Record<string, Array<{ name: string; progress: number; deadline: string }>> = {
    'Sub Assembly': [
        { name: 'Nâng cấp Line 1', progress: 75, deadline: '2024-06-30' },
        { name: 'Đào tạo nhân viên mới', progress: 40, deadline: '2024-05-15' },
    ],
    'Main Assembly': [
        { name: 'Bảo dưỡng Robot định kỳ', progress: 90, deadline: '2024-05-10' },
        { name: 'Tối ưu hóa quy trình lắp ráp', progress: 20, deadline: '2024-08-01' },
    ],
    'Testing': [
        { name: 'Cập nhật Firmware Tester', progress: 100, deadline: '2024-05-01' },
    ]
};

const GroupManagement: React.FC<GroupManagementProps> = ({ employees }) => {
    // 1. Get unique groups (areas)
    const groups = useMemo(() => Array.from(new Set(employees.map(e => e.khuVuc).filter(Boolean))).sort(), [employees]);
    
    // 2. State for selected group
    const [selectedGroup, setSelectedGroup] = useState<string>(groups[0] || '');

    // 3. Filter employees for this group
    const groupEmployees = useMemo(() => 
        employees.filter(e => e.khuVuc === selectedGroup && e.tinhTrangLamViec.tinhTrang === 'Đang làm việc'),
    [employees, selectedGroup]);

    // 4. Identify Leader(s)
    // SORTED: Sub Part Leader must appear before Leader
    const leaders = useMemo(() => {
        return groupEmployees
            .filter(e => e.chucDanh === 'Leader' || e.chucDanh === 'Sub Part Leader')
            .sort((a, b) => {
                const indexA = HIERARCHY_ORDER.indexOf(a.chucDanh);
                const indexB = HIERARCHY_ORDER.indexOf(b.chucDanh);
                return indexA - indexB;
            });
    }, [groupEmployees]);

    const subLeaders = groupEmployees.filter(e => e.chucDanh === 'Sub Leader');
    const members = groupEmployees.filter(e => e.chucDanh === 'Team Member' || (e.chucDanh !== 'Leader' && e.chucDanh !== 'Sub Part Leader' && e.chucDanh !== 'Sub Leader'));

    // 5. Get Mock Data
    const equipmentList = MOCK_EQUIPMENT[selectedGroup] || [];
    const taskList = MOCK_TASKS[selectedGroup] || [];

    // Helper to render tree node
    const renderNode = (emp: Employee, role: string, children: React.ReactNode = null) => (
        <li key={emp.ID_NhanVien}>
            <div className={`tf-nc org-node-content border-l-4 ${role === 'Leader' ? 'border-emerald-500 shadow-emerald-50' : role === 'Sub Part Leader' ? 'border-cyan-500 shadow-cyan-50' : role === 'Sub Leader' ? 'border-orange-400 shadow-orange-50' : 'border-gray-300'}`}>
                <div className="flex w-full h-full">
                     <div className="w-[60px] h-full flex-shrink-0 bg-gray-50 border-r border-gray-100 flex items-center justify-center font-bold text-gray-400 text-xl">
                        {emp.avatarBase64 ? <img src={emp.avatarBase64} className="w-full h-full object-cover" alt="" /> : emp.hoTen.charAt(0)}
                    </div>
                    <div className="flex-grow flex flex-col justify-center px-2 min-w-0">
                        <h4 className="text-blue-900 font-bold text-xs uppercase truncate">{emp.hoTen}</h4>
                        <p className="text-gray-500 text-[10px]">{role}</p>
                         <span className="text-[9px] bg-gray-100 px-1 rounded w-fit mt-1">{emp.ID_NhanVien}</span>
                    </div>
                </div>
            </div>
            {children && <ul>{children}</ul>}
        </li>
    );

    const handleExportReport = () => {
        const wb = XLSX.utils.book_new();

        // Sheet 1: Overview
        const overviewData = [
            { Item: 'Tổ / Phòng', Value: selectedGroup },
            { Item: 'Tổng nhân sự', Value: groupEmployees.length },
            { Item: 'Leader / SPL', Value: leaders.length },
            { Item: 'Sub Leader', Value: subLeaders.length },
            { Item: 'Thành viên', Value: members.length },
            { Item: 'Thiết bị hoạt động', Value: equipmentList.filter(e => e.status === 'Operational').length },
            { Item: 'Công việc đang làm', Value: taskList.length },
            { Item: 'Ngày xuất báo cáo', Value: new Date().toLocaleDateString('vi-VN') }
        ];
        const wsOverview = XLSX.utils.json_to_sheet(overviewData);
        XLSX.utils.book_append_sheet(wb, wsOverview, "Tong_Quan");
        // Adjust column width
        wsOverview['!cols'] = [{ wch: 25 }, { wch: 30 }];

        // Sheet 2: Personnel List (Sorted by Hierarchy)
        const sortedPersonnel = [...groupEmployees].sort((a, b) => {
            const indexA = HIERARCHY_ORDER.indexOf(a.chucDanh);
            const indexB = HIERARCHY_ORDER.indexOf(b.chucDanh);
            
            // If neither are in hierarchy, fallback to name
            if (indexA === -1 && indexB === -1) return a.hoTen.localeCompare(b.hoTen);
            if (indexA === -1) return 1;
            if (indexB === -1) return -1;
            
            return indexA - indexB;
        });

        const personnelData = sortedPersonnel.map(e => ({
            'Mã NV': e.ID_NhanVien,
            'Họ tên': e.hoTen,
            'Chức danh': e.chucDanh,
            'Cấp bậc': e.capBac,
            'Chi tiết / Line': e.chiTiet || '',
            'Ca làm việc': e.caLamViec
        }));
        const wsPersonnel = XLSX.utils.json_to_sheet(personnelData);
        XLSX.utils.book_append_sheet(wb, wsPersonnel, "Nhan_Su");
        wsPersonnel['!cols'] = [{ wch: 15 }, { wch: 25 }, { wch: 20 }, { wch: 15 }, { wch: 15 }, { wch: 15 }];

        // Sheet 3: Equipment Status
        const equipmentData = equipmentList.map(eq => ({
            'Mã Thiết bị': eq.id,
            'Tên Thiết bị': eq.name,
            'Trạng thái': eq.status
        }));
        const wsEquipment = XLSX.utils.json_to_sheet(equipmentData);
        XLSX.utils.book_append_sheet(wb, wsEquipment, "Thiet_Bi");
        wsEquipment['!cols'] = [{ wch: 15 }, { wch: 30 }, { wch: 15 }];

        // Sheet 4: Tasks
        const taskData = taskList.map(t => ({
            'Tên công việc': t.name,
            'Tiến độ (%)': t.progress,
            'Hạn chót': t.deadline
        }));
        const wsTasks = XLSX.utils.json_to_sheet(taskData);
        XLSX.utils.book_append_sheet(wb, wsTasks, "Cong_Viec");
        wsTasks['!cols'] = [{ wch: 40 }, { wch: 15 }, { wch: 15 }];

        XLSX.writeFile(wb, `Bao_Cao_${selectedGroup.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.xlsx`);
    };

    return (
        <div className="space-y-6">
            {/* Header Section */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex items-center gap-4 w-full md:w-auto">
                    <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                        </svg>
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-gray-800">Quản lý Tổ Kỹ thuật</h2>
                        <p className="text-gray-500 text-sm">Theo dõi nhân sự, thiết bị và tiến độ</p>
                    </div>
                </div>
                
                <div className="flex items-center gap-4 w-full md:w-auto">
                    <div className="flex flex-col items-end mr-4">
                        <span className="text-sm text-gray-500">Tổng nhân sự</span>
                        <span className="text-2xl font-bold text-blue-600">{groupEmployees.length}</span>
                    </div>
                    <select 
                        value={selectedGroup} 
                        onChange={(e) => setSelectedGroup(e.target.value)}
                        className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-medium text-gray-700"
                    >
                        {groups.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                    
                    <button 
                        onClick={handleExportReport}
                        className="btn bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-300 flex items-center gap-2"
                        title="Xuất báo cáo chi tiết"
                    >
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Xuất báo cáo
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                
                {/* LEFT COLUMN: Compact Org Chart */}
                <div className="xl:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-200 p-6 flex flex-col min-h-[500px]">
                    <div className="flex justify-between items-center mb-6 border-b border-gray-100 pb-4">
                        <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" /></svg>
                             Sơ đồ tổ chức (Thu gọn)
                        </h3>
                         <span className="text-xs text-gray-400 italic">Hiển thị cấp quản lý & nhân viên trực thuộc</span>
                    </div>
                    
                    <div className="flex-grow overflow-auto bg-gray-50/50 rounded-xl p-4 border border-gray-100 flex items-start justify-center">
                        {leaders.length > 0 ? (
                            <div className="tf-tree">
                                <ul>
                                    {leaders.map(leader => (
                                        renderNode(leader, leader.chucDanh, (
                                            <>
                                                {/* Sub Leaders Branch */}
                                                {subLeaders.length > 0 && subLeaders.map(sl => (
                                                     renderNode(sl, 'Sub Leader', (
                                                         <>
                                                            {/* Distribute members simply for visualization if strict hierarchy is missing */}
                                                            {members.filter((_, idx) => idx % subLeaders.length === subLeaders.indexOf(sl)).length > 0 && (
                                                                <li>
                                                                    <div className="tf-nc border border-gray-300 p-2 rounded bg-white shadow-sm text-center min-w-[120px]">
                                                                        <span className="font-bold text-gray-800 text-lg block">{members.filter((_, idx) => idx % subLeaders.length === subLeaders.indexOf(sl)).length}</span>
                                                                        <span className="text-[10px] text-gray-500 uppercase">Thành viên</span>
                                                                    </div>
                                                                </li>
                                                            )}
                                                         </>
                                                     ))
                                                ))}
                                                {/* If no Sub Leaders, show member count directly */}
                                                {subLeaders.length === 0 && members.length > 0 && (
                                                     <li>
                                                        <div className="tf-nc border border-gray-300 p-2 rounded bg-white shadow-sm text-center min-w-[120px]">
                                                            <span className="font-bold text-gray-800 text-lg block">{members.length}</span>
                                                            <span className="text-[10px] text-gray-500 uppercase">Thành viên trực tiếp</span>
                                                        </div>
                                                    </li>
                                                )}
                                            </>
                                        ))
                                    ))}
                                </ul>
                            </div>
                        ) : (
                            <div className="text-center text-gray-400 py-10">
                                Chưa có Leader cho khu vực này.
                            </div>
                        )}
                    </div>
                </div>

                {/* RIGHT COLUMN: Equipment & Tasks */}
                <div className="space-y-6">
                    
                    {/* Equipment Card */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                             Máy móc & Thiết bị
                        </h3>
                        {equipmentList.length > 0 ? (
                            <div className="space-y-3">
                                {equipmentList.map(eq => (
                                    <div key={eq.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                                        <div>
                                            <p className="font-semibold text-sm text-gray-700">{eq.name}</p>
                                            <p className="text-xs text-gray-400">{eq.id}</p>
                                        </div>
                                        <span className={`text-[10px] px-2 py-1 rounded-full font-bold uppercase border ${
                                            eq.status === 'Operational' ? 'bg-green-100 text-green-700 border-green-200' :
                                            eq.status === 'Maintenance' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
                                            'bg-red-100 text-red-700 border-red-200'
                                        }`}>
                                            {eq.status}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                             <p className="text-sm text-gray-400 text-center py-4">Chưa có dữ liệu thiết bị.</p>
                        )}
                    </div>

                    {/* Task/KPI Card */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
                            Tiến độ công việc
                        </h3>
                         {taskList.length > 0 ? (
                            <div className="space-y-5">
                                {taskList.map((task, idx) => (
                                    <div key={idx}>
                                        <div className="flex justify-between text-xs mb-1">
                                            <span className="font-medium text-gray-700">{task.name}</span>
                                            <span className="text-gray-500">{task.progress}%</span>
                                        </div>
                                        <div className="w-full bg-gray-100 rounded-full h-2">
                                            <div 
                                                className={`h-2 rounded-full ${task.progress === 100 ? 'bg-green-500' : task.progress > 50 ? 'bg-blue-500' : 'bg-orange-400'}`} 
                                                style={{ width: `${task.progress}%` }}
                                            ></div>
                                        </div>
                                        <p className="text-[10px] text-gray-400 text-right mt-1">Hạn: {task.deadline}</p>
                                    </div>
                                ))}
                            </div>
                         ) : (
                             <p className="text-sm text-gray-400 text-center py-4">Chưa có công việc được giao.</p>
                         )}
                    </div>
                </div>

            </div>
        </div>
    );
};

export default GroupManagement;

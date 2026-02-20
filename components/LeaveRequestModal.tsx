
import React, { useState, useEffect } from 'react';
import { Employee, LeaveRequest, LeaveType } from '../types';
import { calculateLeaveDays } from '../utils/helpers';

interface LeaveRequestModalProps {
    employees: Employee[];
    onClose: () => void;
    onSubmit: (request: Omit<LeaveRequest, 'id' | 'status' | 'requestDate' | 'employeeName'>) => void;
}

const LeaveRequestModal: React.FC<LeaveRequestModalProps> = ({ employees, onClose, onSubmit }) => {
    // Fix: Convert ID_NhanVien (string | number) to string for state initialization
    const [employeeId, setEmployeeId] = useState<string>(String(employees[0]?.ID_NhanVien || ''));
    const [leaveType, setLeaveType] = useState<LeaveType>('Phép năm');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [reason, setReason] = useState('');
    const [isHalfDay, setIsHalfDay] = useState(false);
    const [totalDays, setTotalDays] = useState(0);
    const [error, setError] = useState('');
    
    const selectedEmployee = employees.find(e => String(e.ID_NhanVien) === employeeId);

    useEffect(() => {
        if (startDate && endDate) {
            const days = calculateLeaveDays(startDate, endDate, isHalfDay);
            setTotalDays(days);
            if (new Date(endDate) < new Date(startDate)) {
                setError('Ngày kết thúc không được nhỏ hơn ngày bắt đầu.');
            } else {
                setError('');
            }
        } else {
            setTotalDays(0);
        }
    }, [startDate, endDate, isHalfDay]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (error || !selectedEmployee || totalDays <= 0) {
            setError(error || 'Vui lòng điền đầy đủ thông tin hợp lệ.');
            return;
        }
        if (leaveType === 'Phép năm' && totalDays > selectedEmployee.annualLeaveBalance) {
            setError(`Số ngày nghỉ vượt quá số phép năm còn lại (${selectedEmployee.annualLeaveBalance} ngày).`);
            return;
        }

        onSubmit({
            employeeId,
            leaveType,
            startDate,
            endDate,
            totalDays,
            reason,
        });
    };
    
    const isSingleDay = startDate === endDate && startDate !== '';

    return (
        <div className="modal-backdrop">
            <div className="modal-content">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold">Tạo đơn xin nghỉ phép</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-3xl">&times;</button>
                </div>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="form-group">
                        <label>Nhân viên</label>
                        <select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} required>
                            {employees.map(emp => (
                                <option key={emp.ID_NhanVien} value={String(emp.ID_NhanVien)}>{emp.hoTen} ({emp.ID_NhanVien})</option>
                            ))}
                        </select>
                    </div>

                    {selectedEmployee && leaveType === 'Phép năm' && (
                        <div className="bg-blue-50 text-blue-700 p-3 rounded-md text-sm">
                            Số ngày phép năm còn lại: <strong>{selectedEmployee.annualLeaveBalance} ngày</strong>
                        </div>
                    )}

                    <div className="form-group">
                        <label>Loại nghỉ phép</label>
                        <select value={leaveType} onChange={(e) => setLeaveType(e.target.value as LeaveType)} required>
                            <option value="Phép năm">Phép năm</option>
                            <option value="Nghỉ ốm">Nghỉ ốm</option>
                            <option value="Nghỉ việc riêng">Nghỉ việc riêng</option>
                            <option value="Nghỉ không lương">Nghỉ không lương</option>
                        </select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="form-group">
                            <label>Ngày bắt đầu</label>
                            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
                        </div>
                        <div className="form-group">
                            <label>Ngày kết thúc</label>
                            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
                        </div>
                    </div>
                    
                    {isSingleDay && (
                        <div className="form-group">
                            <label>Thời gian</label>
                            <div className="flex items-center gap-4">
                               <label className="flex items-center"><input type="radio" name="day-type" checked={!isHalfDay} onChange={() => setIsHalfDay(false)} className="mr-2"/> Cả ngày</label>
                               <label className="flex items-center"><input type="radio" name="day-type" checked={isHalfDay} onChange={() => setIsHalfDay(true)} className="mr-2"/> Nửa ngày</label>
                            </div>
                        </div>
                    )}

                    <div className="bg-gray-50 p-3 rounded-md">
                        <p>Tổng số ngày nghỉ (trừ T7, CN): <strong className="text-lg">{totalDays} ngày</strong></p>
                    </div>

                    <div className="form-group">
                        <label>Lý do</label>
                        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} className="w-full p-2 border rounded-md" placeholder="Mô tả chi tiết lý do nghỉ..." required></textarea>
                    </div>
                    
                    {error && <p className="text-red-500 text-sm">{error}</p>}

                    <div className="modal-actions">
                        <button type="button" onClick={onClose} className="btn btn-outline">Hủy</button>
                        <button type="submit" className="btn btn-primary">Gửi đơn</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default LeaveRequestModal;

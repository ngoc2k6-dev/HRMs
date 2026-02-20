import React, { useState, useEffect, useMemo } from 'react';
import { Employee } from '../types';
import { initialEmployeeState, INITIAL_DATA as existingEmployees } from '../utils/data/employees';
import { formatToYYYYMMDD, fileToBase64 } from '../utils/helpers';

interface EditEmployeeModalProps {
  employee: Employee;
  onClose: () => void;
  onSave: (employee: Employee) => void;
}

const EditEmployeeModal: React.FC<EditEmployeeModalProps> = ({ employee, onClose, onSave }) => {
  const [formData, setFormData] = useState<Employee>(initialEmployeeState);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(employee.avatarBase64 || null);

  const uniqueChiTietOptions = useMemo(() => {
      const options = new Set<string>();
      existingEmployees.forEach(e => {
          if (e.chiTiet) options.add(e.chiTiet);
      });
      if (employee.chiTiet) options.add(employee.chiTiet);
      return Array.from(options).sort();
  }, [employee]);

  useEffect(() => {
    const safeData = {
      ...initialEmployeeState,
      ...employee,
      nguoiThan: { ...initialEmployeeState.nguoiThan, ...(employee.nguoiThan || {}) },
      queQuan: { ...initialEmployeeState.queQuan, ...(employee.queQuan || {}) },
      diaChiThuongTru: { ...initialEmployeeState.diaChiThuongTru, ...(employee.diaChiThuongTru || {}) },
      phuongTienDiLam: { ...initialEmployeeState.phuongTienDiLam, ...(employee.phuongTienDiLam || {}) },
      tinhTrangLamViec: { ...initialEmployeeState.tinhTrangLamViec, ...(employee.tinhTrangLamViec || {}) },
      level: { ...initialEmployeeState.level, ...(employee.level || {}) },
      mbo: { ...initialEmployeeState.mbo, ...(employee.mbo || {}) },
    };

    safeData.ngaySinh = formatToYYYYMMDD(safeData.ngaySinh);
    safeData.ngayBatDau = formatToYYYYMMDD(safeData.ngayBatDau);
    safeData.tinhTrangLamViec.ngayBatDauNghi = formatToYYYYMMDD(safeData.tinhTrangLamViec.ngayBatDauNghi);
    safeData.tinhTrangLamViec.duKienDiLam = formatToYYYYMMDD(safeData.tinhTrangLamViec.duKienDiLam);
    safeData.tinhTrangLamViec.ngayNghiViec = formatToYYYYMMDD(safeData.tinhTrangLamViec.ngayNghiViec);
    safeData.level.level1Date = formatToYYYYMMDD(safeData.level.level1Date);
    safeData.level.level2Date = formatToYYYYMMDD(safeData.level.level2Date);
    safeData.level.level3Date = formatToYYYYMMDD(safeData.level.level3Date);
    safeData.level.level4Date = formatToYYYYMMDD(safeData.level.level4Date);
    safeData.level.level5Date = formatToYYYYMMDD(safeData.level.level5Date);

    setFormData(safeData);
    setAvatarPreview(employee.avatarBase64 || null);
  }, [employee]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const base64 = await fileToBase64(file);
      setAvatarPreview(base64);
      setFormData(prev => ({ ...prev, avatarBase64: base64 }));
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const isNumberInput = e.target.type === 'number';
    const keys = name.split('.');
    
    setFormData(prev => {
        const newState = JSON.parse(JSON.stringify(prev));
        let nestedObj: any = newState;
        for (let i = 0; i < keys.length - 1; i++) {
            if (!nestedObj[keys[i]]) nestedObj[keys[i]] = {};
            nestedObj = nestedObj[keys[i]];
        }
        nestedObj[keys[keys.length - 1]] = isNumberInput ? (value ? Number(value) : (name === 'annualLeaveBalance' ? 0 : 1)) : value;
        return newState;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">Chỉnh sửa thông tin nhân viên</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800">&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
           <fieldset>
            <legend>Thông tin cá nhân</legend>
            <div className="flex items-start gap-6 mb-6">
                <div className="w-24 h-24 rounded-full bg-gray-200 flex-shrink-0 flex items-center justify-center text-gray-400 overflow-hidden">
                    {avatarPreview ? (
                        <img src={avatarPreview} alt="Avatar Preview" className="w-full h-full object-cover"/>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                    )}
                </div>
                <div className="form-group flex-grow">
                    <label>Ảnh đại diện</label>
                    <label htmlFor="avatar-upload-edit" className="btn btn-outline cursor-pointer w-full text-center">Thay đổi ảnh</label>
                    <input id="avatar-upload-edit" type="file" accept="image/*" className="hidden" onChange={handleAvatarChange}/>
                    <p className="text-xs text-text-secondary mt-2">PNG, JPG. Tối đa 2MB.</p>
                </div>
            </div>
            <div className="form-grid">
              <div className="form-group"> <label>Họ tên</label> <input type="text" name="hoTen" value={formData.hoTen} onChange={handleChange} required /> </div>
              <div className="form-group"> <label>Bộ phận</label> <select name="boPhan" value={formData.boPhan} onChange={handleChange}><option value="Sub EQM">Sub EQM</option><option value="Sub Assy">Sub Assy</option><option value="IQC">IQC</option><option value="BV Thu Cuc">BV Thu Cuc</option></select> </div>
              <div className="form-group"> <label>Giới tính</label> <select name="gioiTinh" value={formData.gioiTinh} onChange={handleChange}><option value="Nam">Nam</option><option value="Nữ">Nữ</option><option value="Khác">Khác</option></select> </div>
              <div className="form-group"> <label>Ngày sinh</label> <input type="date" name="ngaySinh" value={formData.ngaySinh} onChange={handleChange} required /> </div>
              <div className="form-group"> <label>Số CCCD</label> <input type="text" name="soCCCD" value={formData.soCCCD} onChange={handleChange} required /> </div>
              <div className="form-group"> <label>Số điện thoại</label> <input type="tel" name="soDienThoai" value={formData.soDienThoai} onChange={handleChange} required /> </div>
              <div className="form-group"> <label>Tình trạng hôn nhân</label> <input type="text" name="maritalStatus" value={formData.maritalStatus} onChange={handleChange} /> </div>
              <div className="form-group"> <label>Cỡ giày</label> <input type="text" name="shoeSize" value={formData.shoeSize} onChange={handleChange} /> </div>
              <div className="form-group"> <label>Cỡ áo đồng phục</label> <input type="text" name="uniformSize" value={formData.uniformSize} onChange={handleChange} /> </div>
            </div>
          </fieldset>
          
          <fieldset>
            <legend>Thông tin công việc</legend>
             <div className="form-grid">
                <div className="form-group"><label>Chức danh</label><input type="text" name="chucDanh" value={formData.chucDanh} onChange={handleChange} required /></div>
                <div className="form-group"><label>Cấp bậc</label><input type="text" name="capBac" value={formData.capBac} onChange={handleChange} required /></div>
                <div className="form-group"><label>Bậc (Ví dụ: 1, 2, 3)</label><input type="text" name="bac" value={formData.bac} onChange={handleChange} /></div>
                <div className="form-group"><label>Khu vực</label><input type="text" name="khuVuc" value={formData.khuVuc} onChange={handleChange} required /></div>
                <div className="form-group">
                    <label>Chi tiết (Khu vực phụ)</label>
                    <select name="chiTiet" value={formData.chiTiet || ''} onChange={handleChange}>
                         <option value="">-- Chọn hoặc nhập --</option>
                         {uniqueChiTietOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                </div>
                <div className="form-group"><label>Ngày bắt đầu</label><input type="date" name="ngayBatDau" value={formData.ngayBatDau} onChange={handleChange} required /></div>
                <div className="form-group"><label>Số ngày phép còn lại</label><input type="number" step="0.5" name="annualLeaveBalance" value={formData.annualLeaveBalance} onChange={handleChange} /></div>
            </div>
          </fieldset>

           <fieldset>
              <legend>Chuyên môn & Đào tạo</legend>
              <div className="form-group mb-4">
                  <label>Mô tả công việc (Job Description)</label>
                  <textarea name="moTaCongViec" value={formData.moTaCongViec} onChange={handleChange} rows={3} className="w-full p-2 border rounded-md" placeholder="Mô tả nhiệm vụ chính..." />
              </div>
              <div className="form-group">
                  <label>Chứng chỉ & Đào tạo</label>
                  <textarea name="chungChi" value={formData.chungChi} onChange={handleChange} rows={2} className="w-full p-2 border rounded-md" placeholder="Ví dụ: Tiếng Anh B1, An toàn lao động, IPC..." />
              </div>
          </fieldset>

          <fieldset>
            <legend>Học vấn</legend>
            <div className="form-grid">
              <div className="form-group"><label>Trình độ học vấn</label><input type="text" name="trinhDoHocVan" value={formData.trinhDoHocVan} onChange={handleChange} /></div>
              <div className="form-group"><label>Trường</label><input type="text" name="truong" value={formData.truong} onChange={handleChange} /></div>
            </div>
          </fieldset>

          <fieldset>
              <legend>Cấp độ &amp; Phát triển (Level)</legend>
              <div className="form-grid">
                  <div className="form-group"><label>Cấp độ hiện tại</label><input type="number" name="level.currentLevel" value={formData.level.currentLevel} onChange={handleChange} /></div>
                  <div className="form-group"><label>Ngày đạt Level 1</label><input type="date" name="level.level1Date" value={formData.level.level1Date} onChange={handleChange} /></div>
                  <div className="form-group"><label>Ngày đạt Level 2</label><input type="date" name="level.level2Date" value={formData.level.level2Date} onChange={handleChange} /></div>
                  <div className="form-group"><label>Ngày đạt Level 3</label><input type="date" name="level.level3Date" value={formData.level.level3Date} onChange={handleChange} /></div>
                  <div className="form-group"><label>Ngày đạt Level 4</label><input type="date" name="level.level4Date" value={formData.level.level4Date} onChange={handleChange} /></div>
                  <div className="form-group"><label>Ngày đạt Level 5</label><input type="date" name="level.level5Date" value={formData.level.level5Date} onChange={handleChange} /></div>
              </div>
          </fieldset>

          <fieldset>
            <legend>Tình trạng làm việc</legend>
            <div className="form-grid">
                <div className="form-group">
                    <label>Tình trạng</label>
                    <select name="tinhTrangLamViec.tinhTrang" value={formData.tinhTrangLamViec.tinhTrang} onChange={handleChange}>
                        <option value="Đang làm việc">Đang làm việc</option>
                        <option value="Nghỉ phép">Nghỉ phép</option>
                        <option value="Nghỉ sinh">Nghỉ sinh</option>
                        <option value="Tạm hoãn hợp đồng">Tạm hoãn hợp đồng</option>
                        <option value="Chờ nghỉ việc">Chờ nghỉ việc</option>
                        <option value="Đã nghỉ việc">Đã nghỉ việc</option>
                    </select>
                </div>
                {formData.tinhTrangLamViec.tinhTrang === 'Đã nghỉ việc' ? (
                    <>
                        <div className="form-group">
                            <label>Ngày nghỉ việc</label>
                            <input type="date" name="tinhTrangLamViec.ngayNghiViec" value={formData.tinhTrangLamViec.ngayNghiViec || ''} onChange={handleChange} />
                        </div>
                        <div className="form-group col-span-2">
                            <label>Lý do nghỉ việc</label>
                            <input type="text" name="tinhTrangLamViec.lyDoNghiViec" value={formData.tinhTrangLamViec.lyDoNghiViec || ''} onChange={handleChange} placeholder="Nhập lý do nghỉ..." />
                        </div>
                    </>
                ) : (
                    <>
                        {formData.tinhTrangLamViec.tinhTrang !== 'Đang làm việc' && (
                            <div className="form-group">
                                <label>Ngày bắt đầu nghỉ</label>
                                <input type="date" name="tinhTrangLamViec.ngayBatDauNghi" value={formData.tinhTrangLamViec.ngayBatDauNghi || ''} onChange={handleChange} />
                            </div>
                        )}
                        {['Nghỉ phép', 'Nghỉ sinh', 'Tạm hoãn hợp đồng'].includes(formData.tinhTrangLamViec.tinhTrang) && (
                            <div className="form-group">
                                <label>Dự kiến đi làm lại</label>
                                <input type="date" name="tinhTrangLamViec.duKienDiLam" value={formData.tinhTrangLamViec.duKienDiLam || ''} onChange={handleChange} />
                            </div>
                        )}
                    </>
                )}
            </div>
          </fieldset>

          <fieldset>
                <legend>Kết quả đánh giá MBO</legend>
                <div className="form-grid">
                    <div className="form-group"><label>Quý 1</label><input type="text" name="mbo.q1" value={formData.mbo.q1} onChange={handleChange} /></div>
                    <div className="form-group"><label>Quý 2</label><input type="text" name="mbo.q2" value={formData.mbo.q2} onChange={handleChange} /></div>
                    <div className="form-group"><label>Quý 3</label><input type="text" name="mbo.q3" value={formData.mbo.q3} onChange={handleChange} /></div>
                    <div className="form-group"><label>Quý 4</label><input type="text" name="mbo.q4" value={formData.mbo.q4} onChange={handleChange} /></div>
                </div>
          </fieldset>
          
          <div className="modal-actions">
            <button type="button" onClick={onClose} className="btn btn-outline">Hủy</button>
            <button type="submit" className="btn btn-primary">Lưu thay đổi</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditEmployeeModal;

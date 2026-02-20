
import React, { useState, useMemo } from 'react';
import { Employee } from '../types';
import { universalDateParser, determineManager } from '../utils/helpers';

interface MultiFilterProps {
  employees: Employee[];
  onFilterChange: (filters: Record<string, string>) => void;
}

const MultiFilter: React.FC<MultiFilterProps> = ({ employees, onFilterChange }) => {
  const [filters, setFilters] = useState<Record<string, string>>({
    chucDanh: '',
    capBac: '',
    bac: '',
    khuVuc: '',
    tinhTrangLamViec: '',
    caLamViec: '',
    namVaoLam: '',
    nguoiQuanLy: '',
  });

  const filterOptions = useMemo(() => {
    const options: { [key: string]: Set<string> } = {
      chucDanh: new Set(),
      capBac: new Set(),
      bac: new Set(),
      khuVuc: new Set(),
      tinhTrangLamViec: new Set(),
      caLamViec: new Set(),
      namVaoLam: new Set(),
      nguoiQuanLy: new Set(),
    };
    
    employees.forEach(emp => {
      if(emp.chucDanh) options.chucDanh.add(emp.chucDanh);
      if(emp.capBac) options.capBac.add(emp.capBac);
      // Fix: Convert bac (string | number | null) to string before adding to Set<string>
      if(emp.bac !== null && emp.bac !== undefined && emp.bac !== '') options.bac.add(String(emp.bac));
      if(emp.khuVuc) options.khuVuc.add(emp.khuVuc);
      if(emp.tinhTrangLamViec?.tinhTrang) options.tinhTrangLamViec.add(emp.tinhTrangLamViec.tinhTrang);
      if(emp.caLamViec) options.caLamViec.add(emp.caLamViec);
      
      // Extract Year from Start Date
      if (emp.ngayBatDau) {
          const date = universalDateParser(emp.ngayBatDau);
          if (date) {
              options.namVaoLam.add(date.getFullYear().toString());
          }
      }

      // Extract Manager
      const managerName = determineManager(emp, employees);
      if (managerName && managerName !== '-') {
          options.nguoiQuanLy.add(managerName);
      }
    });

    return {
      chucDanh: Array.from(options.chucDanh).sort(),
      capBac: Array.from(options.capBac).sort(),
      bac: Array.from(options.bac).sort(),
      khuVuc: Array.from(options.khuVuc).sort(),
      tinhTrangLamViec: Array.from(options.tinhTrangLamViec).sort(),
      caLamViec: Array.from(options.caLamViec).sort(),
      namVaoLam: Array.from(options.namVaoLam).sort().reverse(), // Sort years descending
      nguoiQuanLy: Array.from(options.nguoiQuanLy).sort(),
    };
  }, [employees]);

  const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    const newFilters = { ...filters, [name]: value };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const clearFilters = () => {
    const clearedFilters = {
      chucDanh: '',
      capBac: '',
      bac: '',
      khuVuc: '',
      tinhTrangLamViec: '',
      caLamViec: '',
      namVaoLam: '',
      nguoiQuanLy: '',
    };
    setFilters(clearedFilters);
    onFilterChange(clearedFilters);
  };

  return (
    <div className="p-5 bg-white border border-gray-200 rounded-xl shadow-sm space-y-4">
      <div className="flex items-center justify-between mb-2">
           <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Bộ lọc nâng cao</h4>
           {(Object.values(filters).some(Boolean)) && (
               <button onClick={clearFilters} className="text-xs text-red-500 hover:text-red-700 font-medium hover:underline">
                   Xóa tất cả
               </button>
           )}
      </div>
      {/* Updated Grid for 8 items */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        <div className="form-group">
          <label htmlFor="khuVuc" className="text-xs font-medium text-gray-500 mb-1 block">Tổ / Phòng</label>
          <select id="khuVuc" name="khuVuc" value={filters.khuVuc} onChange={handleFilterChange} className="w-full text-sm border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500">
            <option value="">Tất cả</option>
            {filterOptions.khuVuc.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="chucDanh" className="text-xs font-medium text-gray-500 mb-1 block">Chức danh</label>
          <select id="chucDanh" name="chucDanh" value={filters.chucDanh} onChange={handleFilterChange} className="w-full text-sm border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500">
            <option value="">Tất cả</option>
            {filterOptions.chucDanh.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="nguoiQuanLy" className="text-xs font-medium text-gray-500 mb-1 block">Người quản lý</label>
          <select id="nguoiQuanLy" name="nguoiQuanLy" value={filters.nguoiQuanLy} onChange={handleFilterChange} className="w-full text-sm border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500">
            <option value="">Tất cả</option>
            {filterOptions.nguoiQuanLy.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
         <div className="form-group">
          <label htmlFor="namVaoLam" className="text-xs font-medium text-gray-500 mb-1 block">Năm vào làm</label>
          <select id="namVaoLam" name="namVaoLam" value={filters.namVaoLam} onChange={handleFilterChange} className="w-full text-sm border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500">
            <option value="">Tất cả</option>
            {filterOptions.namVaoLam.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="capBac" className="text-xs font-medium text-gray-500 mb-1 block">Cấp bậc</label>
          <select id="capBac" name="capBac" value={filters.capBac} onChange={handleFilterChange} className="w-full text-sm border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500">
            <option value="">Tất cả</option>
            {filterOptions.capBac.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="bac" className="text-xs font-medium text-gray-500 mb-1 block">Bậc</label>
          <select id="bac" name="bac" value={filters.bac} onChange={handleFilterChange} className="w-full text-sm border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500">
            <option value="">Tất cả</option>
            {filterOptions.bac.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="tinhTrangLamViec" className="text-xs font-medium text-gray-500 mb-1 block">Trạng thái</label>
          <select id="tinhTrangLamViec" name="tinhTrangLamViec" value={filters.tinhTrangLamViec} onChange={handleFilterChange} className="w-full text-sm border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500">
            <option value="">Tất cả</option>
            {filterOptions.tinhTrangLamViec.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="caLamViec" className="text-xs font-medium text-gray-500 mb-1 block">Ca làm việc</label>
          <select id="caLamViec" name="caLamViec" value={filters.caLamViec} onChange={handleFilterChange} className="w-full text-sm border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500">
            <option value="">Tất cả</option>
            {filterOptions.caLamViec.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
};

export default MultiFilter;

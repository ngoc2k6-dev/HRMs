
import { Employee, LeaveRequest, ShiftSchedule } from '../types';

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};

export const removeVietnameseTones = (str: string): string => {
    if (!str) return '';
    let result = str;
    result = result.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, "a");
    result = result.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, "e");
    result = result.replace(/ì|í|ị|ỉ|ĩ/g, "i");
    result = result.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, "o");
    result = result.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, "u");
    result = result.replace(/ỳ|ý|ỵ|ỷ|ỹ/g, "y");
    result = result.replace(/đ/g, "d");
    result = result.replace(/À|Á|Ạ|Ả|Ã|Â|Ầ|Ấ|Ậ|Ẩ|Ẫ|Ă|Ằ|Ắ|Ặ|Ẳ|Ẵ/g, "A");
    result = result.replace(/È|É|Ẹ|Ẻ|Ẽ|Ê|Ề|Ế|Ệ|Ể|Ễ/g, "E");
    result = result.replace(/Ì|Í|Ị|Ỉ|Ĩ/g, "I");
    result = result.replace(/Ò|Ó|Ọ|Ỏ|Õ|Ô|Ồ|Ố|Ộ|Ổ|Ỗ|Ơ|Ờ|Ớ|Ợ|Ở|Ỡ/g, "O");
    result = result.replace(/Ù|Ú|Ụ|Ủ|Ũ|Ư|Ừ|Ứ|Ự|Ử|Ữ/g, "U");
    result = result.replace(/Ỳ|Ý|Ỵ|Ỷ|Ỹ/g, "Y");
    result = result.replace(/Đ/g, "D");
    return result.normalize('NFD').replace(/[\u0300-\u036f]/g, "");
};

const excelSerialToJSDate = (serial: number): Date => {
  // Excel tính từ 30/12/1899. Lấy phần nguyên để bỏ qua phần giờ thập phân
  const utc_days = Math.floor(serial - 25569);
  const utc_value = utc_days * 86400;
  const date_info = new Date(utc_value * 1000);
  return new Date(date_info.getUTCFullYear(), date_info.getUTCMonth(), date_info.getUTCDate());
};

export const universalDateParser = (dateValue: string | Date | number | undefined | null): Date | null => {
  if (dateValue === null || dateValue === undefined || dateValue === '') return null;
  
  // Nếu là số hoặc chuỗi số (trường hợp ngày hết hạn trong ảnh)
  const numericVal = typeof dateValue === 'string' ? parseFloat(dateValue) : (typeof dateValue === 'number' ? dateValue : NaN);
  if (!isNaN(numericVal) && numericVal > 30000 && numericVal < 60000) {
    return excelSerialToJSDate(numericVal);
  }

  if (typeof dateValue === 'string' && ['n/a', 'null', '-', ''].includes(dateValue.toLowerCase().trim())) return null;
  
  let date: Date;
  if (dateValue instanceof Date) {
    date = new Date(dateValue.getFullYear(), dateValue.getMonth(), dateValue.getDate());
  } else if (typeof dateValue === 'string') {
    if (dateValue.includes('T')) {
        const d = new Date(dateValue);
        return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    }
    const parts = dateValue.split(' ')[0].split(/[-/.]/);
    if (parts.length === 3) {
      let year, month, day;
      if (parts[0].length === 4) {
        year = parseInt(parts[0], 10); month = parseInt(parts[1], 10); day = parseInt(parts[2], 10);
      } else {
        day = parseInt(parts[0], 10); month = parseInt(parts[1], 10); year = parseInt(parts[2], 10);
      }
      if (!isNaN(year) && !isNaN(month) && !isNaN(day)) date = new Date(year, month - 1, day);
      else {
        const d = new Date(dateValue);
        if (isNaN(d.getTime())) return null;
        date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      }
    } else {
      const d = new Date(dateValue);
      if (isNaN(d.getTime())) return null;
      date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }
  } else return null;
  
  date.setHours(0, 0, 0, 0);
  return isNaN(date.getTime()) ? null : date;
}

export const formatDate = (dateValue: string | Date | number | undefined | null): string => {
  const date = universalDateParser(dateValue);
  if (!date) return 'N/A';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return (year < 1900 || year > 2100) ? 'N/A' : `${day}-${month}-${year}`;
};

export const formatDateYYYYMMDD = (dateValue: string | Date | number | undefined | null): string => {
    const date = universalDateParser(dateValue);
    if (!date) return 'N/A';
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${year}/${month}/${day}`;
};

export const getDialableNumber = (phone: string | number | undefined | null): string => {
    if (!phone) return '';
    let cleaned = String(phone).replace(/\D/g, '');
    if (cleaned.startsWith('84')) cleaned = '0' + cleaned.substring(2);
    if (cleaned.length === 9 && !cleaned.startsWith('0')) cleaned = '0' + cleaned;
    return cleaned;
}

export const formatPhoneNumber = (phone: string | number | undefined | null): string => {
    const cleaned = getDialableNumber(phone);
    if (!cleaned) return '-';
    if (cleaned.length === 10) return cleaned.replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3');
    if (cleaned.length === 11) return cleaned.replace(/(\d{4})(\d{3})(\d{4})/, '$1 $2 $3');
    return cleaned || '-';
};

export const getTodayYYYYMMDD = (): string => {
    const now = new Date();
    const cutoffHour = 7;
    const cutoffMinute = 55;
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    let workingDate = new Date(now);
    if (currentHour < cutoffHour || (currentHour === cutoffHour && currentMinute < cutoffMinute)) {
        workingDate.setDate(workingDate.getDate() - 1);
    }
    return `${workingDate.getFullYear()}-${String(workingDate.getMonth() + 1).padStart(2, '0')}-${String(workingDate.getDate()).padStart(2, '0')}`;
};

export const formatToYYYYMMDD = (dateValue: string | Date | number | undefined | null): string => {
   const date = universalDateParser(dateValue);
   if (!date) return '';
   return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export const calculateTenure = (startDate: string | Date | number | undefined | null, endDate?: string | Date | number | undefined | null): string => {
  const start = universalDateParser(startDate);
  if (!start) return 'N/A';
  
  const end = universalDateParser(endDate) || new Date();
  
  if (start > end) return 'Chưa bắt đầu';
  
  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  
  if (months < 0 || (months === 0 && end.getDate() < start.getDate())) {
    years--; months += 12;
  }
  
  if (end.getDate() < start.getDate() && months === 0) months = 11;
  else if (end.getDate() < start.getDate()) months --;
  
  return `${years} năm ${months} tháng`;
};

export const calculateSeniority = (startDate: string | Date | number | undefined | null): string => {
  return calculateTenure(startDate);
};

export const calculateAverageSeniority = (employees: Employee[]): string => {
  if (employees.length === 0) return 'N/A';
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let totalMonths = 0;
  let includedEmployees = 0;
  employees.forEach(employee => {
    const start = universalDateParser(employee.ngayBatDau);
    if (start && start <= today) {
      const monthDiff = (today.getFullYear() * 12 + today.getMonth()) - (start.getFullYear() * 12 + start.getMonth());
      totalMonths += monthDiff;
      includedEmployees++;
    }
  });
  if (includedEmployees === 0) return 'N/A';
  const avgMonths = totalMonths / includedEmployees;
  const avgYears = Math.floor(avgMonths / 12);
  const remainingMonths = Math.round(avgMonths % 12);
  return (avgYears === 0 && remainingMonths === 0) ? "Dưới 1 tháng" : `${avgYears} năm ${remainingMonths} tháng`;
};

export const isContractExpiringSoon = (employee: Employee, days: number = 30): boolean => {
  const startDate = universalDateParser(employee.ngayBatDau);
  if (!startDate) return false;
  const oneYearLater = new Date(startDate.getTime());
  oneYearLater.setFullYear(oneYearLater.getFullYear() + 1);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const thresholdDate = new Date(today.getTime());
  thresholdDate.setDate(thresholdDate.getDate() + days);
  return oneYearLater > today && oneYearLater <= thresholdDate;
};

export const calculateLeaveDays = (startDateStr: string, endDateStr: string, isHalfDay: boolean): number => {
    const start = universalDateParser(startDateStr);
    const end = universalDateParser(endDateStr);
    if (!start || !end || end < start) return 0;
    if (start.getTime() === end.getTime() && isHalfDay) return 0.5;
    let count = 0;
    const current = new Date(start.getTime());
    while (current <= end) {
        const dayOfWeek = current.getDay();
        if (dayOfWeek !== 0 && dayOfWeek !== 6) count++;
        current.setDate(current.getDate() + 1);
    }
    return count;
};

export const isCurrentlyOnLeave = (employeeId: string, allRequests: LeaveRequest[]): boolean => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return allRequests.some(req => {
        if (req.employeeId === employeeId && req.status === 'Đã duyệt') {
            const start = universalDateParser(req.startDate);
            const end = universalDateParser(req.endDate);
            return start && end && today >= start && today <= end;
        }
        return false;
    });
};

export const getWeekAndYearForDate = (d: Date): { year: number; weekNumber: number } => {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  date.setDate(date.getDate() + 4 - (date.getDay() || 7));
  const year = date.getFullYear();
  const yearStart = new Date(year, 0, 1);
  const weekNo = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return { year, weekNumber: weekNo };
};

export const getTotalWeeksInYear = (year: number): number => {
    const date = new Date(year, 11, 28);
    return getWeekAndYearForDate(date).weekNumber;
};

export const getCurrentShifts = (schedules: ShiftSchedule[]): { shiftA: string; shiftB: string; source: string } => {
  const today = new Date();
  const { year: currentYear, weekNumber: currentWeek } = getWeekAndYearForDate(today);
  const foundSchedule = schedules.find(s => s.year === currentYear && s.weekNumber === currentWeek);
  if (foundSchedule) {
    return { shiftA: foundSchedule.shiftA, shiftB: foundSchedule.shiftB, source: `Lịch đặt cho Năm ${currentYear}, Tuần ${currentWeek}` };
  }
  const cycleStartDate = new Date('2024-01-01');
  const diffTime = today.getTime() - cycleStartDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  const weekNumber = Math.floor(diffDays / 7);
  const isFirstHalfOfCycle = (Math.floor(weekNumber / 2) % 2) === 0;
  return isFirstHalfOfCycle ? { shiftA: 'Ngày', shiftB: 'Đêm', source: 'Chu kỳ 2 tuần mặc định' } : { shiftA: 'Đêm', shiftB: 'Ngày', source: 'Chu kỳ 2 tuần mặc định' };
};

export const getDatesForWeek = (year: number, weekNumber: number): { start: Date; end: Date } => {
    const janFirst = new Date(year, 0, 1);
    const days = (weekNumber - 1) * 7;
    const startDate = new Date(janFirst.getTime());
    startDate.setDate(janFirst.getDate() + days - (janFirst.getDay() || 7) + 1);
    const endDate = new Date(startDate.getTime());
    endDate.setDate(startDate.getDate() + 6);
    return { start: startDate, end: endDate };
};

export const formatWeekDateRange = (dates: { start: Date; end: Date }): string => {
    return `${dates.start.getDate()}/${dates.start.getMonth() + 1} - ${dates.end.getDate()}/${dates.end.getMonth() + 1}`;
};

export const determineManager = (target: Employee, allEmployees: Employee[]): string => {
    if (['Part Leader', 'Korean Manager', 'Manager'].includes(target.chucDanh)) return '-';
    const bossRoles = ['Leader', 'Sub Part Leader', 'Part Leader'];
    const candidates = allEmployees.filter(e => e.khuVuc === target.khuVuc && e.ID_NhanVien !== target.ID_NhanVien && bossRoles.includes(e.chucDanh));
    if (candidates.length === 0) return '-';
    if (target.chiTiet) {
        const directBoss = candidates.find(c => c.chiTiet === target.chiTiet);
        if (directBoss) return directBoss.hoTen;
    }
    const leader = candidates.find(c => c.chucDanh === 'Leader');
    if (leader) return leader.hoTen;
    const spl = candidates.find(c => c.chucDanh === 'Sub Part Leader');
    if (spl) return spl.hoTen;
    return candidates[0].hoTen;
};

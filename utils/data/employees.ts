import { Employee } from '../../types';

export const DEPARTMENT_SHEET_URLS: Record<string, string> = {
  "Sub EQM": "https://docs.google.com/spreadsheets/d/e/2PACX-1vQPtGfvjjA0Ntf9NwAWYcmRN-ckBgh0yb964E0k4ciQJDT8LuDfLuBYNEk_7LL08f_L_7wax-5jY_Fu/pub?gid=0&single=true&output=csv",
  "Sub Assy": "https://docs.google.com/spreadsheets/d/e/2PACX-1vQPtGfvjjA0Ntf9NwAWYcmRN-ckBgh0yb964E0k4ciQJDT8LuDfLuBYNEk_7LL08f_L_7wax-5jY_Fu/pub?gid=2004795415&single=true&output=csv",
  "IQC": "https://docs.google.com/spreadsheets/d/e/2PACX-1vQPtGfvjjA0Ntf9NwAWYcmRN-ckBgh0yb964E0k4ciQJDT8LuDfLuBYNEk_7LL08f_L_7wax-5jY_Fu/pub?gid=1267669448&single=true&output=csv",
  "BV Thu Cuc": "https://docs.google.com/spreadsheets/d/e/2PACX-1vQPtGfvjjA0Ntf9NwAWYcmRN-ckBgh0yb964E0k4ciQJDT8LuDfLuBYNEk_7LL08f_L_7wax-5jY_Fu/pub?gid=827736434&single=true&output=csv"
};

// Đường link để load dữ liệu chấm công (Dán link CSV của tab tương ứng vào đây)
export const ABSENT_SHEET_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQPtGfvjjA0Ntf9NwAWYcmRN-ckBgh0yb964E0k4ciQJDT8LuDfLuBYNEk_7LL08f_L_7wax-5jY_Fu/pub?gid=1642785578&single=true&output=csv";
export const OT_SHEET_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQPtGfvjjA0Ntf9NwAWYcmRN-ckBgh0yb964E0k4ciQJDT8LuDfLuBYNEk_7LL08f_L_7wax-5jY_Fu/pub?gid=441849944&single=true&output=csv";

export const initialEmployeeState: Employee = {
  "ID_NhanVien": "",
  "hoTen": "",
  "boPhan": "Sub EQM",
  "avatarBase64": "",
  "gioiTinh": "Nam",
  "capBac": "",
  "bac": "",
  "chucDanh": "",
  "khuVuc": "",
  "chiTiet": "",
  "caLamViec": "Hành chính",
  "ngayBatDau": "",
  "ngaySinh": "",
  "soDienThoai": "",
  "soCCCD": "",
  "trinhDoHocVan": "",
  "truong": "",
  "quocTich": "Việt Nam",
  "loaiHopDong": "Dài hạn",
  "ngayHetHanHopDong": "Không thời hạn",
  "chungChi": "",
  "moTaCongViec": "",
  "gioDaoTaoNoiBo": 0,
  "nguoiThan": {
    "hoTen": "",
    "quanHe": "",
    "soDienThoai": ""
  },
  "queQuan": {
    "thonXom": "",
    "xa": "",
    "tinh": ""
  },
  "diaChiThuongTru": {
    "thonXom": "",
    "xa": "",
    "tinh": ""
  },
  "phuongTienDiLam": {
    "diemDonXe": "",
    "tuyenXe": ""
  },
  "tinhTrangLamViec": {
    "tinhTrang": "Đang làm việc",
    "ngayNghiViec": "",
    "lyDoNghiViec": "",
    "ngayBatDauNghi": "",
    "duKienDiLam": ""
  },
  "level": {
    "currentLevel": 1,
    "level1Date": "",
    "level2Date": "",
    "level3Date": "",
    "level4Date": "",
    "level5Date": ""
  },
  "mbo": {
    "q1": "",
    "q2": "",
    "q3": "",
    "q4": ""
  },
  "keHoachThangTien": "",
  "annualLeaveBalance": 12,
  "shoeSize": "",
  "uniformSize": "",
  "maritalStatus": ""
};

export const INITIAL_DATA: Employee[] = [
  {
    ...initialEmployeeState,
    "ID_NhanVien": "3140108",
    "hoTen": "QUẢN TRỊ VIÊN SUB EQM",
    "boPhan": "Sub EQM",
    "chucDanh": "Admin Manager",
    "khuVuc": "Management Office",
    "caLamViec": "Hành chính",
    "ngayBatDau": "2022-03-10",
    "ngaySinh": "1998-11-25",
    "soDienThoai": "0314010800",
    "level": { ...initialEmployeeState.level, currentLevel: 5 }
  }
];

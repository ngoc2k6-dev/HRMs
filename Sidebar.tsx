
import React from 'react';
import { Page, UserRole, Language } from './types';

interface SidebarProps {
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
  userRole: UserRole;
  isOpen?: boolean;
  onClose?: () => void;
  // Fix: Add missing language prop
  language: Language;
}

const NavItem: React.FC<{
    page: Page;
    label: string;
    icon: React.ReactNode;
    currentPage: Page;
    onClick: (page: Page) => void;
}> = ({ page, label, icon, currentPage, onClick }) => (
    <li className={currentPage === page ? 'active' : ''}>
        <button onClick={() => onClick(page)}>
            <span className="icon">{icon}</span>
            <span className="label">{label}</span>
        </button>
    </li>
);

const Sidebar: React.FC<SidebarProps> = ({ currentPage, setCurrentPage, userRole, isOpen, onClose, language }) => {

    const iconProps = {
        className:"w-5 h-5",
        strokeWidth: 2
    };

    const allNavItems = [
      { page: Page.DASHBOARD, label: 'Dashboard', icon: <svg {...iconProps} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg> },
      { page: Page.ORG_CHART, label: 'Sơ đồ tổ chức', icon: <svg {...iconProps} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" /></svg> },
      { page: Page.EMPLOYEE_LIST, label: 'Danh sách nhân viên', icon: <svg {...iconProps} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283-.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg> },
      { page: Page.LEAVE_MANAGEMENT, label: 'Quản lý Nghỉ phép', icon: <svg {...iconProps} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0h18M-4.5 12h22.5" /></svg> },
      { page: Page.SHIFT_MANAGEMENT, label: 'Quản lý Lịch Ca', icon: <svg {...iconProps} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg> },
      { page: Page.LOG_ABSENCE, label: 'Ghi nhận Nghỉ phép', icon: <svg {...iconProps} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25v13.5m-7.5-13.5v13.5" /></svg> },
      { page: Page.ADD_EMPLOYEE, label: 'Thêm nhân viên', icon: <svg {...iconProps} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg> },
      { page: Page.PROJECT_MANAGEMENT, label: 'Quản lý Dự án', icon: <svg {...iconProps} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg> },
    ];

    const visibleNavItems = userRole === 'admin' 
      ? allNavItems 
      : allNavItems.filter(item => item.page !== Page.LOG_ABSENCE && item.page !== Page.ADD_EMPLOYEE && item.page !== Page.SHIFT_MANAGEMENT && item.page !== Page.ORG_CHART);

  return (
    <aside 
      className={`sidebar ${isOpen ? 'open' : ''}`}
      style={{ 
        transform: isOpen ? 'translateX(0)' : undefined 
      }}
    >
      <div className="sidebar-header flex justify-between items-center">
        <h2>HEV_Sub EQM</h2>
        {/* Close button only visible on mobile when sidebar is open */}
        <button onClick={onClose} className="lg:hidden text-white p-2">
           <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
           </svg>
        </button>
      </div>
      <nav className="sidebar-nav">
        <ul>
            <div className="nav-group">
                <h3 className="nav-group-title">Nghiệp vụ</h3>
                {visibleNavItems.map(item => (
                    <NavItem key={item.page} {...item} currentPage={currentPage} onClick={setCurrentPage} />
                ))}
            </div>
        </ul>
      </nav>
    </aside>
  );
};

export default Sidebar;


import React from 'react';
import { Page, Language } from '../types';
import { translations } from '../utils/translations';

interface BottomNavProps {
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
  language: Language;
}

const BottomNavItem: React.FC<{
    page: Page;
    label: string;
    icon: React.ReactNode;
    currentPage: Page;
    onClick: (page: Page) => void;
}> = ({ page, label, icon, currentPage, onClick }) => (
    <button 
      onClick={() => onClick(page)}
      className={`nav-item flex-1 ${currentPage === page ? 'active' : ''}`}
    >
      <span className="icon">{icon}</span>
      <span className="label">{label}</span>
    </button>
);


const BottomNav: React.FC<BottomNavProps> = ({ currentPage, setCurrentPage, language }) => {
  const t = translations[language];
  const iconProps = {
        className:"w-6 h-6 mx-auto mb-1",
        strokeWidth: 2
    };

    const navItems = [
      { page: Page.DASHBOARD, label: t.dashboard, icon: <svg {...iconProps} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg> },
      { page: Page.EMPLOYEE_LIST, label: t.employee_list, icon: <svg {...iconProps} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283-.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg> },
      { page: Page.ADD_EMPLOYEE, label: t.add_employee, icon: <svg {...iconProps} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg> },
    ];

  return (
    <nav className="bottom-nav">
      {navItems.map(item => (
        <BottomNavItem key={item.page} {...item} currentPage={currentPage} onClick={setCurrentPage} />
      ))}
    </nav>
  );
};

export default BottomNav;

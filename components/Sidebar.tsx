
import React, { useState, useEffect, useMemo } from 'react';
import { Page, UserRole, Language, Employee } from '../types';
import { translations } from '../utils/translations';

interface SidebarProps {
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
  userRole: UserRole;
  isOpen?: boolean;
  onClose?: () => void;
  language: Language;
  userDept: string;
  onLogout: () => void;
  currentUserId?: string | null;
  employees?: Employee[];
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
            <div className={`${className} bg-slate-700 flex items-center justify-center text-slate-300 font-bold text-xs uppercase`}>
                {fullName.substring(0, 1).toUpperCase()}
            </div>
        );
    }
    return <img src={imgSrc} alt={fullName} className={className} onError={handleError} />;
};

const NavItem: React.FC<{
    page: Page;
    label: string;
    icon: React.ReactNode;
    currentPage: Page;
    onClick: (page: Page) => void;
    isCollapsed: boolean;
}> = ({ page, label, icon, currentPage, onClick, isCollapsed }) => {
    const isActive = currentPage === page;
    
    return (
        <li className="relative group/item px-3 mb-1">
            <button 
                onClick={() => onClick(page)}
                className={`flex items-center w-full py-3 rounded-xl transition-all duration-300 relative ${
                    isActive 
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40' 
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                } ${isCollapsed ? 'justify-center px-0' : 'px-4'}`}
            >
                <span className={`shrink-0 transition-transform duration-300 ${isActive ? 'scale-110' : ''}`}>
                    {icon}
                </span>
                {!isCollapsed ? (
                    <span className="ml-3 font-semibold text-[13px] uppercase tracking-wider truncate animate-in fade-in slide-in-from-left-2 duration-300">
                        {label}
                    </span>
                ) : (
                    /* Tooltip for collapsed mode */
                    <div className="absolute left-full ml-4 px-3 py-2 bg-slate-800 text-white text-[10px] font-black uppercase tracking-widest rounded-lg opacity-0 pointer-events-none group-hover/item:opacity-100 group-hover/item:translate-x-1 transition-all z-[3000] whitespace-nowrap shadow-2xl border border-white/10">
                        {label}
                    </div>
                )}
            </button>
        </li>
    );
};

const Sidebar: React.FC<SidebarProps> = ({ 
    currentPage, 
    setCurrentPage, 
    userRole, 
    isOpen, 
    onClose, 
    language, 
    userDept, 
    onLogout,
    currentUserId,
    employees = []
}) => {
    const t = translations[language];
    const [isCollapsed, setIsCollapsed] = useState(() => {
        const saved = localStorage.getItem('HRM_SIDEBAR_COLLAPSED');
        return saved === 'true';
    });

    const loggedInEmployee = currentUserId ? employees.find(e => String(e.ID_NhanVien).replace(/\.0$/, '').trim() === currentUserId) : null;

    useEffect(() => {
        const sidebar = document.querySelector('.sidebar');
        const main = document.querySelector('.main-content');
        if (isCollapsed) {
            sidebar?.classList.add('collapsed');
            if (main) (main as HTMLElement).style.marginLeft = '80px';
        } else {
            sidebar?.classList.remove('collapsed');
            if (main) (main as HTMLElement).style.marginLeft = '280px';
        }
        localStorage.setItem('HRM_SIDEBAR_COLLAPSED', String(isCollapsed));
    }, [isCollapsed]);

    const handleNavClick = (page: Page) => {
        setCurrentPage(page);
        if (onClose && window.innerWidth < 1024) onClose();
    };

    const iconProps = { className: "w-5 h-5", strokeWidth: 2.5 };

    const navItems = [
        { page: Page.DASHBOARD, label: t.dashboard, icon: <svg {...iconProps} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg> },
        { page: Page.EMPLOYEE_LIST, label: t.employee_list, icon: <svg {...iconProps} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1H3v-1z" /></svg> },
        { page: Page.LEAVE_MANAGEMENT, label: t.leave_mgmt, icon: <svg {...iconProps} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg> },
        { page: Page.SHIFT_MANAGEMENT, label: t.shift_mgmt, icon: <svg {...iconProps} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> },
        { page: Page.LOG_ABSENCE, label: t.attendance, icon: <svg {...iconProps} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg> },
        { page: Page.CREATE_EMPLOYEE_LIST, label: t.create_list_page, icon: <svg {...iconProps} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 v2M7 7h10" /></svg> },
    ];

    const adminItems = [
        { page: Page.ADD_EMPLOYEE, label: t.add_employee, icon: <svg {...iconProps} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg> },
        { page: Page.MASTER_STORAGE, label: t.master_storage, icon: <svg {...iconProps} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" /></svg> },
    ];

    const restrictedNavItems = useMemo(() => {
        if (currentUserId === '1140057' || currentUserId === '1140112') {
            return navItems.filter(item => [Page.DASHBOARD, Page.EMPLOYEE_LIST, Page.SHIFT_MANAGEMENT, Page.CREATE_EMPLOYEE_LIST].includes(item.page));
        }
        return navItems;
    }, [navItems, currentUserId]);

    const visibleItems = userRole === 'admin' ? [...navItems, ...adminItems] : restrictedNavItems;

    return (
        <aside className={`sidebar shadow-2xl transition-all duration-500 bg-[#0f172a] ${isOpen ? 'open' : ''} ${isCollapsed ? 'collapsed w-20' : 'w-[280px]'}`}>
            
            {/* Collapse Toggle Button */}
            <button 
                onClick={() => setIsCollapsed(!isCollapsed)}
                className="absolute -right-3 top-10 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all z-[2200] hidden lg:flex"
            >
                <svg className={`w-4 h-4 transition-transform duration-500 ${isCollapsed ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
            </button>

            <div className={`flex items-center px-6 py-8 h-[100px] shrink-0 transition-all duration-500 ${isCollapsed ? 'justify-center px-0' : 'justify-between'}`}>
                {!isCollapsed ? (
                    <div className="flex items-center gap-3 animate-in fade-in duration-500">
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-lg">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                        </div>
                        <div>
                            <h1 className="text-lg font-black text-white leading-none uppercase tracking-tighter">Smart<span className="text-blue-400">Staff</span></h1>
                            <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Enterprise OS</span>
                        </div>
                    </div>
                ) : (
                    <div className="w-10 h-10 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-xl font-black animate-in zoom-in duration-300">S</div>
                )}
            </div>

            <nav className="flex-grow overflow-y-auto sidebar-nav py-4 custom-scrollbar">
                <ul>
                    {visibleItems.map(item => (
                        <NavItem key={item.page} {...item} currentPage={currentPage} onClick={handleNavClick} isCollapsed={isCollapsed} />
                    ))}
                </ul>
            </nav>

            <div className="p-4 border-t border-white/5 flex flex-col gap-2 bg-[#0a0f1d]/50">
                <button 
                    onClick={onLogout}
                    className={`flex items-center w-full py-3 rounded-xl transition-all duration-300 text-rose-400 hover:bg-rose-500/10 ${isCollapsed ? 'justify-center px-0' : 'px-4'}`}
                >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                    {!isCollapsed && <span className="ml-3 font-black text-[11px] uppercase tracking-widest animate-in fade-in duration-300">{t.logout}</span>}
                </button>

                <div className={`flex items-center gap-3 p-3 rounded-2xl bg-white/5 border border-white/10 transition-all duration-500 ${isCollapsed ? 'justify-center p-2' : ''}`}>
                    <div className={`rounded-xl overflow-hidden bg-slate-700 shrink-0 border border-white/10 shadow-lg transition-all duration-500 ${isCollapsed ? 'w-10 h-10' : 'w-11 h-11'}`}>
                        {loggedInEmployee ? (
                            <AvatarLoader empId={String(loggedInEmployee.ID_NhanVien)} fullName={loggedInEmployee.hoTen} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400 font-bold uppercase">{userRole.charAt(0)}</div>
                        )}
                    </div>
                    {!isCollapsed && (
                        <div className="min-w-0 flex-grow animate-in fade-in duration-500">
                            <p className="text-[11px] font-black text-white uppercase truncate leading-tight">
                                {loggedInEmployee ? loggedInEmployee.hoTen : (userRole === 'admin' ? t.admin : t.user)}
                            </p>
                            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mt-0.5 truncate">
                                {loggedInEmployee ? loggedInEmployee.ID_NhanVien : (userRole === 'admin' ? 'SYSTEM' : userDept)}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;

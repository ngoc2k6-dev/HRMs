
import React from 'react';
import { UserRole, Language, Employee } from '../types';
import { translations } from '../utils/translations';

interface HeaderProps {
  title: string;
  onLogout: () => void;
  userRole: UserRole;
  onMenuClick?: () => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  isSyncing?: boolean;
  currentUserId?: string | null;
  employees?: Employee[];
}

const Header: React.FC<HeaderProps> = ({ 
    title, 
    userRole, 
    onMenuClick, 
    language, 
    setLanguage, 
    isSyncing
}) => {
  return (
    <header className="header">
      <div className="flex items-center gap-4">
        {onMenuClick && (
           <button onClick={onMenuClick} className="lg:hidden p-2 -ml-2 rounded-full hover:bg-gray-100 text-gray-600">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" /></svg>
           </button>
        )}
        <div className="flex items-center gap-3">
            <h1 className="header-title">{title}</h1>
            {isSyncing && (
                <div className="flex items-center gap-2 px-2 py-1 bg-blue-50 rounded-lg animate-pulse border border-blue-100">
                    <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                    <span className="text-[9px] font-black text-blue-600 uppercase tracking-tighter">Live Syncing...</span>
                </div>
            )}
        </div>
      </div>
      <div className="header-actions">
        <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button onClick={() => setLanguage('vi')} className={`px-2 py-1 text-[10px] font-black rounded transition-all ${language === 'vi' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>VN</button>
            <button onClick={() => setLanguage('ko')} className={`px-2 py-1 text-[10px] font-black rounded transition-all ${language === 'ko' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>KR</button>
        </div>
      </div>
    </header>
  );
};

export default Header;

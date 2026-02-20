import React, { useState, useMemo, useEffect } from 'react';
import { Language } from '../types';
import { translations } from '../utils/translations';

interface LoginScreenProps {
  onLogin: (username: string, password: string, rememberMe: boolean) => void;
  error: string | null;
  language: Language;
  setLanguage: (lang: Language) => void;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin, error, language, setLanguage }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const t = translations[language];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(username, password, rememberMe);
  };

  return (
    <div className={`min-h-screen w-full flex items-center justify-center relative overflow-hidden font-sans bg-[#0f172a]`}>
      
      <>
          <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-600/20 blur-[120px] rounded-full animate-pulse"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-600/20 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '2s' }}></div>
          <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-rose-500/10 blur-[100px] rounded-full"></div>
      </>
      
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.03] pointer-events-none"></div>

      <div className={`relative z-10 w-full max-w-[1100px] h-full md:h-[680px] flex flex-col md:flex-row backdrop-blur-2xl rounded-none md:rounded-[40px] border-none md:border border-white/10 shadow-2xl overflow-hidden m-0 md:m-4 transition-all duration-700 bg-white/5`}>
        
        <div className={`hidden md:flex flex-1 p-12 flex-col justify-between relative overflow-hidden bg-gradient-to-br from-blue-700 via-indigo-800 to-slate-900`}>
            <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
            
            <div className="relative z-10">
                <div className="flex items-center gap-3 mb-2">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-xl rotate-3 bg-white`}>
                        <svg className={`w-7 h-7 text-indigo-700`} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                    </div>
                    <h2 className="text-2xl font-black text-white tracking-tighter uppercase">Smart<span className={'text-blue-400'}>Staff</span></h2>
                </div>
                <div className={`h-1 w-12 rounded-full bg-blue-400`}></div>
            </div>

            <div className="relative z-10 space-y-6">
                <div className="space-y-2">
                    <h1 className="text-5xl font-black text-white leading-tight uppercase tracking-tighter">
                        {language === 'vi' ? 'Quản trị nhân lực' : 'HR Management'}<br/>
                        <span className={'text-blue-400'}>
                            {language === 'vi' ? 'Thế hệ mới' : 'Next-Gen'}
                        </span>
                    </h1>
                </div>

                <p className="text-slate-300 text-lg font-medium leading-relaxed max-w-[340px]">
                    {language === 'vi' 
                        ? 'Giải pháp quản lý nhân sự thông minh, đồng bộ và bảo mật tối đa.' 
                        : 'Smart, synchronized, and highly secure human resource management solution.'}
                </p>
            </div>

            <div className="relative z-10 flex items-center gap-6">
                <div className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em]">Core System v1.2</div>
                <div className="h-px flex-grow bg-white/10"></div>
                <div className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em]">© 2026 HEV EQM</div>
            </div>
        </div>

        <div className="flex-1 p-8 md:p-16 flex flex-col justify-center bg-white/10 md:bg-transparent">
            <div className="md:hidden flex flex-col items-center mb-10">
                <div className={`w-16 h-16 rounded-3xl flex items-center justify-center shadow-2xl mb-4 bg-blue-600 shadow-blue-500/40`}>
                    <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                </div>
                <h2 className="text-2xl font-black text-white tracking-tighter uppercase">Smart<span className={'text-blue-400'}>Staff</span></h2>
            </div>

            <div className="mb-8 text-center md:text-left flex flex-col md:flex-row justify-between items-end">
                <div>
                    <h3 className="text-3xl font-black text-white uppercase tracking-tight mb-2">{t.login_title}</h3>
                    <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">{t.login_sub}</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
                <div className="flex justify-end mb-2">
                    <div className="inline-flex bg-white/5 p-1 rounded-xl border border-white/10 shadow-inner">
                        <button type="button" onClick={() => setLanguage('vi')} className={`px-4 py-1.5 text-[10px] font-black rounded-lg transition-all ${language === 'vi' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>VN</button>
                        <button type="button" onClick={() => setLanguage('ko')} className={`px-4 py-1.5 text-[10px] font-black rounded-lg transition-all ${language === 'ko' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>KR</button>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="group relative">
                        <label className={`text-[10px] font-black uppercase tracking-widest mb-1.5 block ml-1 transition-colors text-slate-500 group-focus-within:text-blue-400`}>{t.username}</label>
                        <div className="relative">
                            <span className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors text-slate-500`}>
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                            </span>
                            <input 
                                type="text" 
                                value={username} 
                                onChange={(e) => setUsername(e.target.value)} 
                                required 
                                className={`w-full bg-white/5 border rounded-2xl py-4 pl-12 pr-4 text-white font-medium focus:outline-none focus:ring-2 transition-all placeholder:text-slate-600 border-white/10 focus:ring-blue-600/50 focus:bg-white/10`}
                                placeholder="Admin / Sub_EQM..."
                            />
                        </div>
                    </div>

                    <div className="group relative">
                        <label className={`text-[10px] font-black uppercase tracking-widest mb-1.5 block ml-1 transition-colors text-slate-500 group-focus-within:text-blue-400`}>{t.password}</label>
                        <div className="relative">
                            <span className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors text-slate-500`}>
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                            </span>
                            <input 
                                type="password" 
                                value={password} 
                                onChange={(e) => setPassword(e.target.value)} 
                                required 
                                className={`w-full bg-white/5 border rounded-2xl py-4 pl-12 pr-4 text-white font-medium focus:outline-none focus:ring-2 transition-all placeholder:text-slate-600 border-white/10 focus:ring-blue-600/50 focus:bg-white/10`}
                                placeholder="••••••••"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-3 px-1">
                        <label className="flex items-center gap-2 cursor-pointer group">
                            <div className="relative flex items-center">
                                <input 
                                    type="checkbox" 
                                    checked={rememberMe} 
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                    className="peer sr-only"
                                />
                                <div className={`w-5 h-5 border-2 rounded-lg transition-all flex items-center justify-center border-slate-600 peer-checked:bg-blue-600 peer-checked:border-blue-600`}>
                                    <svg className="w-3 h-3 text-white scale-0 peer-checked:scale-100 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="4"><path d="M5 13l4 4L19 7" /></svg>
                                </div>
                            </div>
                            <span className={`text-[10px] font-black uppercase tracking-widest transition-colors text-slate-500 group-hover:text-slate-300`}>
                                {language === 'vi' ? 'Ghi nhớ đăng nhập' : '로그인 기억하기'}
                            </span>
                        </label>
                    </div>
                </div>

                {/* Fix: Added the missing closing portion of the error display and submit button */}
                {error && (
                    <div className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-2xl flex items-center gap-3">
                        <svg className="w-5 h-5 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        <span className="text-xs font-bold text-rose-500 uppercase tracking-widest">{error}</span>
                    </div>
                )}

                <button 
                    type="submit" 
                    className={`w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl shadow-xl shadow-blue-500/20 transition-all active:scale-95 uppercase tracking-[0.2em] text-sm`}
                >
                    {t.login_btn}
                </button>
            </form>
        </div>
      </div>
    </div>
  );
};

// Fix: Added the missing default export
export default LoginScreen;

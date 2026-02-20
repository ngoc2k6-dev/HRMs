
import React, { useState } from 'react';

interface ConfirmationModalProps {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  requirePassword?: boolean;
  adminPassword?: string; // Mặc định là 'admin123' nếu không truyền
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ 
  message, 
  onConfirm, 
  onCancel, 
  requirePassword = false,
  adminPassword = 'admin123' 
}) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);

  const handleConfirm = () => {
    if (requirePassword) {
      if (password === adminPassword) {
        onConfirm();
      } else {
        setError(true);
        setTimeout(() => setError(false), 500);
      }
    } else {
      onConfirm();
    }
  };

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className={`bg-white dark:bg-slate-900 w-full max-w-md rounded-[40px] shadow-[0_32px_64px_-12px_rgba(0,0,0,0.2)] border border-slate-100 dark:border-slate-800 overflow-hidden animate-in zoom-in duration-300 ${error ? 'animate-shake' : ''}`}>
        <div className="p-8 md:p-10 flex flex-col items-center text-center">
            {/* Icon cảnh báo thẩm mỹ */}
            <div className="w-20 h-20 bg-rose-50 dark:bg-rose-900/20 rounded-3xl flex items-center justify-center mb-8 rotate-3">
                <svg className="w-10 h-10 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
            </div>

            <h3 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-4">Xác nhận hành động</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm font-bold leading-relaxed mb-8">
                {message}
            </p>

            {requirePassword && (
                <div className="w-full space-y-2 mb-8">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block text-left ml-2">Mật khẩu xác thực Admin</label>
                    <div className="relative group">
                        <input 
                            autoFocus
                            type="password"
                            value={password}
                            onChange={(e) => { setPassword(e.target.value); setError(false); }}
                            onKeyDown={(e) => e.key === 'Enter' && handleConfirm()}
                            placeholder="••••••••"
                            className={`w-full bg-slate-50 dark:bg-white/5 border-2 rounded-2xl py-4 px-5 text-center font-mono text-lg tracking-[0.5em] focus:outline-none transition-all ${error ? 'border-rose-500 bg-rose-50' : 'border-slate-100 dark:border-slate-800 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10'}`}
                        />
                        {error && <p className="text-[10px] font-black text-rose-500 uppercase mt-2 tracking-tighter">Sai mật khẩu. Vui lòng kiểm tra lại!</p>}
                    </div>
                </div>
            )}

            <div className="grid grid-cols-2 gap-4 w-full">
                <button 
                    onClick={onCancel}
                    className="py-4 px-6 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all active:scale-95"
                >
                    Hủy bỏ
                </button>
                <button 
                    onClick={handleConfirm}
                    className="py-4 px-6 bg-slate-900 dark:bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-500/20 hover:bg-black transition-all active:scale-95"
                >
                    {requirePassword ? 'Xác nhận ngay' : 'Đồng ý'}
                </button>
            </div>
        </div>
      </div>
      <style>{`
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            20%, 60% { transform: translateX(-6px); }
            40%, 80% { transform: translateX(6px); }
        }
        .animate-shake { animation: shake 0.4s cubic-bezier(.36,.07,.19,.97) both; }
      `}</style>
    </div>
  );
};

export default ConfirmationModal;

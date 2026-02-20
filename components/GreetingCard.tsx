
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Employee, Language } from '../types';
import { translations } from '../utils/translations';
import { toPng } from 'html-to-image';
import { universalDateParser, formatDate } from '../utils/helpers';

interface GreetingCardProps {
    isOpen: boolean;
    onClose: () => void;
    employee: Employee | null;
    type: 'birthday' | 'anniversary';
    language: Language;
}

// 1. Cố định biến Font để sử dụng thống nhất trong toàn bộ inline styles
const INTER_FONT = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

const IconDownload = ({ size = 18 }: { size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
);

const IconShare = ({ size = 18 }: { size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
);

const Sparkle = ({ style }: { style: React.CSSProperties }) => (
    <div className="absolute pointer-events-none" style={style}>
        <svg width="12" height="12" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 0L6.12257 3.87743L10 5L6.12257 6.12257L5 10L3.87743 6.12257L0 5L3.87743 3.87743L5 0Z" fill="white" fillOpacity="0.9" />
        </svg>
    </div>
);

const BirthdayDecor = ({ color }: { color: string }) => (
    <div className="absolute inset-0 pointer-events-none opacity-20">
        <svg width="100%" height="100%" viewBox="0 0 400 800" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="50" cy="100" r="30" fill={color} />
            <path d="M50 130 Q50 160 30 180" stroke={color} strokeWidth="1" fill="none" />
            <circle cx="350" cy="150" r="40" fill={color} />
            <path d="M350 190 Q350 230 380 250" stroke={color} strokeWidth="1" fill="none" />
            <rect x="190" y="700" width="8" height="40" rx="2" fill={color} />
            <path d="M194 685 Q194 695 198 695 Q190 695 194 685" fill="#fbbf24" />
            <rect x="210" y="710" width="8" height="30" rx="2" fill={color} />
            <path d="M214 700 Q214 705 218 705 Q210 705 214 700" fill="#fbbf24" />
        </svg>
    </div>
);

const AnniversaryDecor = ({ color }: { color: string }) => (
    <div className="absolute inset-0 pointer-events-none opacity-20">
        <svg width="100%" height="100%" viewBox="0 0 400 800" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M30 50 L35 65 L50 65 L38 75 L43 90 L30 80 L17 90 L22 75 L10 65 L25 65 Z" fill={color} />
            <path d="M370 120 L375 135 L390 135 L378 145 L383 160 L370 150 L357 160 L362 145 L350 135 L365 135 Z" fill={color} />
            <path d="M0 750 Q100 700 200 750 T400 750" stroke={color} strokeWidth="4" fill="none" strokeDasharray="10 5" />
            <path d="M0 770 Q100 720 200 770 T400 770" stroke={color} strokeWidth="2" fill="none" />
        </svg>
    </div>
);

const GreetingCard: React.FC<GreetingCardProps> = ({ isOpen, onClose, employee, type, language }) => {
    const [isProcessing, setIsProcessing] = useState(false);
    const [tempAvatar, setTempAvatar] = useState<string | null>(null);
    const [randomWish, setRandomWish] = useState("");
    const cardContentRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const t = translations[language];

    const isBday = type === 'birthday';
    const isFemale = employee?.gioiTinh === 'Nữ';
    
    const themeColor = isFemale ? '#fb7185' : '#3b82f6';
    const themeBgLoang1 = isFemale ? 'bg-rose-200' : 'bg-blue-200';
    const themeBgLoang2 = isFemale ? 'bg-pink-300' : 'bg-indigo-300';
    const cardBaseBg = isFemale ? '#fff1f2' : '#eff6ff';

    const cleanId = employee?.ID_NhanVien.toString().replace(/\.0$/, '') || '';

    const ageOrYears = useMemo(() => {
        if (!employee) return 0;
        const now = new Date();
        const date = universalDateParser(isBday ? employee.ngaySinh : employee.ngayBatDau);
        if (!date) return 0;
        const diff = now.getFullYear() - date.getFullYear();
        return Math.max(0, diff);
    }, [employee, type]);

    const birthdayWishes = [
        "Sinh nhật ấm áp, vạn sự như ý nhé!",
        "Chúc bạn tuổi mới rạng rỡ và luôn hạnh phúc!",
        "Mừng sinh nhật vui vẻ, gặt hái thêm nhiều thành công!",
        "Chúc bạn luôn giữ vững nụ cười và tinh thần lạc quan!",
        "Tuổi mới bình an, may mắn và luôn rạng ngời."
    ];

    const anniversaryWishes = [
        "Cảm ơn sự đồng hành tuyệt vời của bạn!",
        "Chúc mừng kỷ niệm ngày gia nhập công ty!",
        "Bạn là một phần không thể thiếu của gia đình chúng ta.",
        "Mừng hành trình gắn bó đầy ý nghĩa của bạn!",
        "Chúc bạn mãi giữ lửa đam mê trong công việc!"
    ];

    useEffect(() => {
        if (isOpen) {
            const list = isBday ? birthdayWishes : anniversaryWishes;
            setRandomWish(list[Math.floor(Math.random() * list.length)]);
            setTempAvatar(employee?.avatarBase64 || null);
        }
    }, [isOpen, type, employee]);

    const generateHighResImage = async () => {
        if (!cardContentRef.current) return null;
        try {
            // Đảm bảo font đã được tải
            await document.fonts.ready;
            const exportWidth = 600;
            const exportHeight = 840;

            return await toPng(cardContentRef.current, {
                cacheBust: true,
                pixelRatio: 3, 
                backgroundColor: cardBaseBg,
                width: exportWidth,
                height: exportHeight,
                style: {
                    transform: 'scale(1)',
                    transformOrigin: 'top left',
                    width: `${exportWidth}px`,
                    height: `${exportHeight}px`,
                    margin: '0',
                    padding: '0',
                    borderRadius: '48px', // Cố định bo góc khi render canvas
                    overflow: 'hidden'    // Cố định bo góc khi render canvas
                }
            });
        } catch (err) {
            console.error("Lỗi render ảnh:", err);
            return null;
        }
    };

    const handleSaveImage = async () => {
        setIsProcessing(true);
        try {
            const dataUrl = await generateHighResImage();
            if (!dataUrl) return;
            const link = document.createElement('a');
            link.download = `${type}_${employee?.hoTen.replace(/\s+/g, '_')}.png`;
            link.href = dataUrl;
            link.click();
        } catch (err) { console.error('Lưu thiệp lỗi:', err); } finally { setIsProcessing(false); }
    };

    const handleShare = async () => {
        setIsProcessing(true);
        try {
            const dataUrl = await generateHighResImage();
            if (!dataUrl) return;
            const response = await fetch(dataUrl);
            const blob = await response.blob();
            const file = new File([blob], `Greeting.png`, { type: 'image/png' });
            if (navigator.share) {
                await navigator.share({ files: [file], title: isBday ? 'Chúc Mừng' : 'Kỷ Niệm' });
            } else {
                alert('Vui lòng chọn Tải ảnh.');
            }
        } catch (err) { console.error('Chia sẻ lỗi:', err); } finally { setIsProcessing(false); }
    };

    if (!isOpen || !employee) return null;

    return (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-500 text-slate-900 overflow-y-auto no-print">
            {/* NHÚNG FONT: Bạn có thể thay đổi font 'Playball' hoặc 'Dancing Script' tại đây */}
            <style dangerouslySetInnerHTML={{ __html: `
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;800;900&family=Dancing+Script:wght@700&family=Playball&display=swap');
                .card-font-fix * { font-family: ${INTER_FONT} !important; }
                .title-font { font-family: 'Playball', cursive !important; }
                .dancing-script { font-family: 'Dancing Script', cursive !important; }
            `}} />

            <div className="flex flex-col gap-6 w-full max-w-[480px] animate-scale-in py-8">
                
                {/* --- RENDER CARD CONTENT --- */}
                <div 
                    ref={cardContentRef}
                    className="relative w-full h-[820px] shadow-2xl flex flex-col items-center pt-12 px-10 pb-8 drop-shadow-2xl transition-all duration-700 card-font-fix"
                    style={{ 
                        fontFamily: INTER_FONT,
                        backgroundColor: cardBaseBg,
                        borderRadius: '48px',
                        overflow: 'hidden'
                    }}
                >
                    {/* Watercolor Blobs */}
                    <div className={`absolute top-[-15%] left-[-15%] w-[80%] h-[50%] blur-[120px] opacity-60 rounded-full ${themeBgLoang1}`}></div>
                    <div className={`absolute bottom-[-10%] right-[-15%] w-[70%] h-[40%] blur-[100px] opacity-50 rounded-full ${themeBgLoang2}`}></div>
                    <div className={`absolute top-[25%] right-[-5%] w-[40%] h-[30%] blur-[80px] opacity-30 rounded-full ${isFemale ? 'bg-orange-100' : 'bg-cyan-100'}`}></div>

                    {/* Decor Elements */}
                    {isBday ? <BirthdayDecor color={themeColor} /> : <AnniversaryDecor color={themeColor} />}

                    {/* Sparkles */}
                    <Sparkle style={{ top: '15%', left: '20%', opacity: 0.8 }} />
                    <Sparkle style={{ top: '10%', right: '25%', opacity: 0.6, transform: 'scale(0.7)' }} />
                    <Sparkle style={{ bottom: '22%', left: '12%', opacity: 0.5 }} />
                    <Sparkle style={{ top: '45%', right: '10%', opacity: 0.7, transform: 'scale(1.2)' }} />
                    <Sparkle style={{ bottom: '38%', right: '18%', opacity: 0.4 }} />

                    {/* Title Section */}
                    <div className="text-center mb-8 relative z-10">
                        <p 
                            style={{ 
                                fontSize: '20px', 
                                fontWeight: 900, 
                                letterSpacing: '0.3em', 
                                color: '#94a3b8',
                                textTransform: 'uppercase',
                                fontFamily: INTER_FONT,
                                marginBottom: '4px'
                            }}
                        >
                            HAPPY
                        </p>
                        <h1 className="text-7xl font-normal leading-tight tracking-normal title-font" style={{ 
                            color: themeColor
                        }}>
                            {isBday ? 'Birthday' : 'Anniversary'}
                        </h1>
                    </div>

                    {/* Avatar with Custom Frame */}
                    <div className="relative mb-8 group z-10" onClick={() => fileInputRef.current?.click()}>
                        <div className={`w-44 h-44 rounded-full border-[12px] border-white shadow-2xl overflow-hidden flex items-center justify-center cursor-pointer transition-all duration-500 group-hover:scale-105 group-hover:rotate-3 ${isFemale ? 'bg-rose-50' : 'bg-blue-50'}`}>
                            {tempAvatar ? (
                                <img src={tempAvatar} className="w-full h-full object-cover" alt="" />
                            ) : (
                                <span className="text-7xl font-black text-slate-200" style={{ fontFamily: INTER_FONT, fontWeight: 900 }}>{employee.hoTen.charAt(0)}</span>
                            )}
                        </div>
                        <div className={`absolute bottom-2 right-2 w-16 h-16 rounded-full border-[5px] border-white shadow-xl flex flex-col items-center justify-center text-white transition-transform duration-500 group-hover:scale-110`} style={{ backgroundColor: themeColor }}>
                            <span className="text-xl font-black leading-none" style={{ fontFamily: INTER_FONT, fontWeight: 900 }}>{ageOrYears.toString().replace('.0', '')}</span>
                            <span className="text-[8px] font-bold uppercase" style={{ fontFamily: INTER_FONT, fontWeight: 700 }}>{isBday ? 'Tuổi' : 'Năm'}</span>
                        </div>
                    </div>

                    {/* Name Section */}
                    <div className="w-full mb-8 relative z-10 flex justify-center px-4" style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
                        <h2 
                            style={{ 
                                fontFamily: INTER_FONT,
                                fontWeight: 900,
                                fontSize: 'clamp(18px, 4.5vw, 28px)',
                                whiteSpace: 'nowrap',
                                textAlign: 'center',
                                textTransform: 'uppercase',
                                color: '#1e293b',
                                letterSpacing: '0.05em'
                            }}
                        >
                            {employee.hoTen}
                        </h2>
                    </div>

                    {/* Meta Info & Wish */}
                    <div className="text-center space-y-4 mb-10 w-full z-10 px-4">
                        <p style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.25em', fontFamily: INTER_FONT }}>
                            {employee.chucDanh} • {cleanId}
                        </p>
                        <div className="px-6 flex items-center justify-center min-h-[64px]">
                            <p className="text-xl italic text-slate-600 leading-relaxed font-serif text-center opacity-90">
                                "{randomWish}"
                            </p>
                        </div>
                    </div>

                    {/* Footer Stats Grid */}
                    <div className="grid grid-cols-2 w-full gap-6 text-center px-8 mb-10 z-10">
                        <div className={`p-4 rounded-[24px] ${isFemale ? 'bg-rose-100/40' : 'bg-blue-100/40'}`}>
                            <p style={{ fontSize: '10px', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: INTER_FONT, marginBottom: '4px' }}>
                                {isBday ? 'Ngày sinh' : 'Ngày vào làm'}
                            </p>
                            <p style={{ fontSize: '16px', fontWeight: 900, color: '#1e293b', fontFamily: INTER_FONT }}>
                                {isBday ? formatDate(employee.ngaySinh) : formatDate(employee.ngayBatDau)}
                            </p>
                        </div>
                        <div className={`p-4 rounded-[24px] ${isFemale ? 'bg-rose-100/40' : 'bg-blue-100/40'}`}>
                            <p style={{ fontSize: '10px', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: INTER_FONT, marginBottom: '4px' }}>Khu vực</p>
                            <p style={{ fontSize: '16px', fontWeight: 900, color: '#1e293b', fontFamily: INTER_FONT }}>{employee.khuVuc}</p>
                        </div>
                    </div>

                    {/* Signature Section */}
                    <div className="mt-auto mb-6 text-center z-10" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                        <p 
                            style={{ 
                                fontFamily: INTER_FONT,
                                fontSize: '11px',
                                fontWeight: 400,
                                textTransform: 'uppercase',
                                letterSpacing: '0.2em',
                                color: '#94a3b8'
                            }}
                        >
                            Trân trọng
                        </p>
                        <p 
                            className="dancing-script"
                            style={{ 
                                fontSize: '36px',
                                fontWeight: 700,
                                color: '#1e293b',
                                lineHeight: '1.1'
                            }}
                        >
                            Sub EQM Family
                        </p>
                    </div>

                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => {
                        if (e.target.files?.[0]) {
                            const r = new FileReader();
                            r.onload = (ev) => setTempAvatar(ev.target?.result as string);
                            r.readAsDataURL(e.target.files[0]);
                        }
                    }} />
                </div>

                {/* Control Buttons */}
                <div className="grid grid-cols-3 gap-4 px-2 no-print">
                    <button onClick={handleSaveImage} disabled={isProcessing} className="bg-white text-slate-900 py-4 rounded-full font-black uppercase text-[11px] tracking-widest hover:bg-slate-50 flex items-center justify-center gap-2 shadow-2xl border border-slate-100 disabled:opacity-50 transition-all hover:scale-105 active:scale-95">
                        {isProcessing ? <div className="w-4 h-4 border-2 border-slate-200 border-t-slate-800 animate-spin rounded-full"></div> : <><IconDownload size={14}/> {t.save_card}</>}
                    </button>
                    <button onClick={handleShare} disabled={isProcessing} className="bg-blue-600 text-white py-4 rounded-full font-black uppercase text-[11px] tracking-widest hover:bg-blue-700 flex items-center justify-center gap-2 shadow-2xl shadow-blue-500/20 transition-all hover:scale-105 active:scale-95">
                        <IconShare size={14} /> {t.share_card}
                    </button>
                    <button onClick={onClose} className="bg-slate-900 text-white py-4 rounded-full font-black uppercase text-[11px] tracking-widest hover:bg-black shadow-2xl shadow-slate-900/40 transition-all hover:scale-105 active:scale-95">
                        {t.close}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default GreetingCard;

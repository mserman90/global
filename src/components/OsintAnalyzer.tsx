import React, { useState } from 'react';
import { Activity, X, TerminalSquare, RefreshCcw } from 'lucide-react';

interface OsintAnalyzerProps {
  isOpen: boolean;
  onClose: () => void;
  themeClasses: any;
}

export const OsintAnalyzer: React.FC<OsintAnalyzerProps> = ({ isOpen, onClose, themeClasses }) => {
  const [inputText, setInputText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [statusText, setStatusText] = useState("Backend: Bağlantı durumu bilinmiyor");
  const [result, setResult] = useState<any>(null);

  if (!isOpen) return null;

  const analyzeFallback = (text: string) => {
    const stems = text.split(/\s+/).map(w => w.replace(/[^\wа-яА-Яçğşöüı]/ig, '')).filter(w => w.length > 3).map(w => w.slice(0, Math.max(4, w.length - 2)));
    const cyrillic = (text.match(/[а-яА-Я]/g) || []).length;
    const turkish = (text.match(/[çğşöüıÇĞŞÖÜİ]/g) || []).length;
    const basicLatin = (text.match(/[a-zA-Z]/g) || []).length - turkish; // roughly
    
    const total = Math.max(1, cyrillic + turkish + basicLatin);
    return {
      stems: [...new Set(stems)].slice(0, 20),
      lang_counts: {
        ru: cyrillic,
        tr: turkish * 2 + (basicLatin * 0.1), // rough heuristic
        en: basicLatin * 0.4,
        other: total * 0.1
      },
      is_military_event: /tcg|tatbikat|frigate|navy|warship|destroyer|submarine|учения|эсминцы|gemi|donanma|denizalp/i.test(text)
    };
  };

  const handleAnalyze = async () => {
    const text = inputText.trim();
    if (!text) {
      setStatusText("Lütfen analiz için metin girin.");
      setResult(null);
      return;
    }

    setIsAnalyzing(true);
    setStatusText("Analiz ediliyor… (Offline Heuristics)");

    // Simulate backend delay or fallback processing
    setTimeout(() => {
      try {
        // We use our local fallback algorithm exactly.
        const data = analyzeFallback(text);
        setResult(data);
        setStatusText("Analiz tamamlandı. (Local Stemming)");
      } catch (err) {
        console.error(err);
        setStatusText("Dahili bir hata oluştu.");
      } finally {
        setIsAnalyzing(false);
      }
    }, 800);
  };

  const getLangPercentages = () => {
    if (!result || !result.lang_counts) return { tr: 0, en: 0, ru: 0, other: 0 };
    const { tr, en, ru, other } = result.lang_counts;
    const total = (tr || 0) + (en || 0) + (ru || 0) + (other || 0) || 1;
    return {
      tr: Math.round(((tr || 0) * 100) / total),
      en: Math.round(((en || 0) * 100) / total),
      ru: Math.round(((ru || 0) * 100) / total),
      other: Math.max(0, 100 - Math.round(((tr || 0) * 100) / total) - Math.round(((en || 0) * 100) / total) - Math.round(((ru || 0) * 100) / total)),
    };
  };

  const pct = getLangPercentages();

  return (
    <div className="absolute top-0 right-0 h-full w-[100vw] md:w-[850px] max-w-full z-[9999] p-2 flex flex-col pointer-events-none">
      <div className="flex-1 w-full bg-slate-950/95 backdrop-blur-xl border border-slate-700/50 shadow-[0_0_80px_rgba(15,23,42,0.8)] rounded-2xl pointer-events-auto overflow-hidden animate-in slide-in-from-right duration-300">
        
        {/* Exact Original CSS Embed */}
        <style dangerouslySetInnerHTML={{__html: `
          .osint-stemmer-panel {
            --bg: #020617;
            --bg-panel: #020617;
            --bg-chip: #0f172a;
            --fg: #e5e7eb;
            --fg-muted: #9ca3af;
            --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
          }
          
          .osint-stemmer-panel .shell {
            display: grid;
            grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
            height: 100%;
          }

          @media (max-width: 768px) {
            .osint-stemmer-panel .shell { grid-template-columns: minmax(0, 1fr); overflow-y: auto; }
          }
          
          .osint-stemmer-panel .panel-left {
            padding: 24px;
            border-right: 1px solid rgba(30,64,175,0.55);
            position: relative;
            background: radial-gradient(circle at top left, rgba(30,64,175,0.2), transparent 55%);
            display: flex;
            flex-direction: column;
            resize: horizontal;
            overflow: auto;
          }
          
          .osint-stemmer-panel .panel-right {
            padding: 24px;
            position: relative;
            background: radial-gradient(circle at bottom, rgba(15,23,42,0.9), #020617 65%);
            display: flex;
            flex-direction: column;
            resize: vertical;
            overflow: auto;
          }

          .osint-stemmer-panel h1 {
            font-size: 18px;
            margin: 0 0 4px;
            letter-spacing: 0.18em;
            text-transform: uppercase;
            color: #e5e7eb;
            display: flex;
            align-items: center;
            gap: 8px;
          }

          .osint-stemmer-panel .logo-dot {
            width: 9px;
            height: 9px;
            border-radius: 999px;
            background: radial-gradient(circle, #22c55e 0, #166534 55%, #000 100%);
            box-shadow: 0 0 8px rgba(34,197,94,0.8);
          }
          
          .osint-stemmer-panel .tag {
            font-size: 10px;
            letter-spacing: 0.16em;
            text-transform: uppercase;
            padding: 4px 9px;
            border-radius: 999px;
            border: 1px solid rgba(148,163,184,0.3);
            background: radial-gradient(circle at top left, rgba(148,163,184,0.1), rgba(15,23,42,1));
            color: #cbd5f5;
            display: inline-flex;
            align-items: center;
            gap: 6px;
          }

          .osint-stemmer-panel .tag-dot {
            width: 7px;
            height: 7px;
            border-radius: 999px;
            background: radial-gradient(circle, #38bdf8 0, #0ea5e9 60%, #0369a1 100%);
            box-shadow: 0 0 8px rgba(56,189,248,0.9);
          }

          .osint-stemmer-panel textarea {
            width: 100%;
            flex-grow: 1;
            min-height: 120px;
            resize: none;
            border-radius: 16px;
            border: 1px solid rgba(51,65,85,0.9);
            padding: 14px;
            background: radial-gradient(circle at top, #020617, #020617);
            color: var(--fg);
            font-size: 13px;
            line-height: 1.5;
            outline: none;
            box-shadow: 0 0 0 1px rgba(15,23,42,0.9), inset 0 0 15px rgba(15,23,42,1), 0 18px 70px rgba(15,23,42,0.95);
          }

          .osint-stemmer-panel .btn-primary {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 8px 16px;
            border-radius: 999px;
            border: 1px solid rgba(59,130,246,0.7);
            background: radial-gradient(circle at top, rgba(37,99,235,0.9), rgba(30,64,175,1));
            color: #e5e7eb;
            font-size: 12px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.15em;
            cursor: pointer;
            box-shadow: 0 0 0 1px rgba(15,23,42,1), 0 12px 40px rgba(37,99,235,0.75);
            transition: all 0.16s ease-out;
          }
          
          .osint-stemmer-panel .btn-primary:hover {
            transform: translateY(-1px);
            box-shadow: 0 0 0 1px rgba(37,99,235,0.9), 0 15px 50px rgba(59,130,246,0.95);
          }

          .osint-stemmer-panel .status-pill {
            font-size: 10px;
            padding: 5px 10px;
            border-radius: 999px;
            border: 1px solid rgba(148,163,184,0.4);
            background: rgba(15,23,42,0.8);
            color: var(--fg-muted);
            display: inline-flex;
            align-items: center;
            gap: 6px;
          }

          .osint-stemmer-panel .chip {
            font-size: 10px;
            padding: 4px 8px;
            border-radius: 999px;
            border: 1px solid rgba(51,65,85,0.95);
            background: radial-gradient(circle at top left, rgba(15,23,42,1), rgba(15,23,42,0.9));
            color: #e5e7eb;
            display: inline-flex;
            align-items: center;
            gap: 6px;
          }
          
          .osint-stemmer-panel .chip-pill {
            font-size: 9px;
            padding: 2px 6px;
            border-radius: 999px;
            background: rgba(15,23,42,0.9);
            border: 1px solid rgba(148,163,184,0.6);
            color: #cbd5f5;
          }

          .osint-stemmer-panel .lang-bar-track {
            flex: 1;
            height: 8px;
            border-radius: 999px;
            background: rgba(15,23,42,1);
            border: 1px solid rgba(30,64,175,0.5);
            overflow: hidden;
            display: flex;
          }

          .osint-stemmer-panel .stems-box {
            border-radius: 16px;
            border: 1px solid rgba(30,64,175,0.7);
            background: radial-gradient(circle at top, rgba(15,23,42,1), rgba(15,23,42,0.98));
            padding: 12px;
            flex-grow: 1;
            overflow: auto;
            color: #cbd5f5;
            box-shadow: 0 0 0 1px rgba(15,23,42,1), inset 0 0 20px rgba(15,23,42,1), 0 24px 80px rgba(15,23,42,1);
          }

          .osint-stemmer-panel .military-flag {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 4px 8px;
            border-radius: 999px;
            border: 1px solid rgba(59,130,246,0.75);
            background: radial-gradient(circle at top, rgba(15,23,42,1), rgba(15,23,42,0.98));
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 0.16em;
            color: #bfdbfe;
          }
        `}} />

        <div className="osint-stemmer-panel h-full w-full font-sans">
          {/* Header to close panel */}
          <div className="absolute top-2 right-2 flex items-center gap-2 z-50">
            <button onClick={onClose} title="Kapat" className="p-2 bg-slate-800/80 hover:bg-red-500/80 rounded border-slate-700 text-slate-300 transition-colors border">
               <X className="w-5 h-5"/>
            </button>
          </div>

          <div className="shell z-10 relative">
            {/* LEFT PANEL */}
            <div className="panel-left">
              <h1>
                <span className="logo-dot"></span>
                AQUARECON
              </h1>
              <div className="text-[11px] tracking-widest uppercase text-slate-400 mb-4 opacity-80">TR‑EN‑RU OSINT STEMMER NODE</div>

              <div className="flex flex-wrap gap-2 mb-3">
                <div className="tag"><span className="tag-dot"></span>MULTILINGUAL STEM</div>
                <div className="tag"><span className="tag-dot"></span>JS HEURISTIC FALLBACK</div>
                <div className="tag"><span className="tag-dot"></span>NAVAL EVENT FLAGS</div>
              </div>

              <label className="text-[10px] tracking-widest uppercase text-slate-400 mb-1.5 block">Ham Haber / OSINT Metni</label>
              <textarea 
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Örnek:
TCG Anadolu Karadeniz'de büyük bir deniz tatbikatına katıldı.
The frigates are operating in the Eastern Mediterranean.
Российские эсминцы участвуют в военно-морских учениях..."
              />

              <div className="flex justify-between items-center mt-4">
                <button onClick={handleAnalyze} title="Analiz Et" disabled={isAnalyzing} className="p-3 border rounded-lg bg-[#1e293b] hover:bg-[#334155] border-[#334155] border-t-[#475569] shadow-lg transition-all" style={{ opacity: isAnalyzing ? 0.7 : 1 }}>
                  {isAnalyzing ? <RefreshCcw className="w-5 h-5 animate-spin text-green-400" /> : <Activity className="w-5 h-5 text-green-400" />}
                </button>
                <div className="status-pill truncate max-w-[200px]">
                  <span className={`w-2 h-2 rounded-full ${!result && !isAnalyzing ? 'bg-red-500 shadow-[0_0_10px_rgba(248,113,113,0.95)]' : 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.95)]'}`}></span>
                  <span className="truncate">{statusText}</span>
                </div>
              </div>
              <div className="text-[10px] text-slate-500 mt-2 leading-relaxed opacity-70">
                Bu terminal, <code className="font-mono bg-slate-900 border border-slate-700 px-1 rounded">OSINT</code> metinlerini yerel tarayıcı yetenekleriyle analiz eder ve olası askeri gelişmeleri işaretler.
              </div>
            </div>

            {/* RIGHT PANEL */}
            <div className="panel-right">
              <div className="flex justify-between items-center mb-2 mt-4 md:mt-0">
                <div className="text-[11px] uppercase tracking-widest text-slate-400">Çıktı · Stemler ve Bayraklar</div>
                <div className="military-flag" style={{ opacity: result?.is_military_event ? 1 : 0.5 }}>
                  <span className={`w-2.5 h-2.5 rounded-full ${result?.is_military_event ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.95)]' : 'bg-red-500 shadow-[0_0_10px_rgba(248,113,113,0.95)]'}`}></span>
                  <span>{result?.is_military_event ? 'ASKERİ GEMİ OLAYI: EVET' : 'ASKERİ GEMİ OLAYI: YOK'}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-3 mt-2">
                <div className="chip !border-amber-500/90 bg-amber-900/40">
                   <span className="w-2 h-2 rounded-full bg-slate-400"></span><span>TR</span><span className="chip-pill">{pct.tr}%</span>
                </div>
                <div className="chip !border-green-500/90 bg-green-900/40">
                   <span className="w-2 h-2 rounded-full bg-slate-400"></span><span>EN</span><span className="chip-pill">{pct.en}%</span>
                </div>
                <div className="chip !border-blue-500/90 bg-blue-900/40">
                   <span className="w-2 h-2 rounded-full bg-slate-400"></span><span>RU</span><span className="chip-pill">{pct.ru}%</span>
                </div>
                <div className="chip">
                   <span className="w-2 h-2 rounded-full bg-slate-400"></span><span>OTHER</span><span className="chip-pill">{pct.other}%</span>
                </div>
              </div>

              <div className="flex items-center gap-2 mb-4">
                <span className="text-[10px] tracking-widest uppercase text-slate-400">Dil Tahmini</span>
                <div className="lang-bar-track flex">
                  <div style={{ width: `${pct.tr}%` }} className="h-full bg-gradient-to-r from-orange-500 to-orange-400 transition-all duration-500"></div>
                  <div style={{ width: `${pct.en}%` }} className="h-full bg-gradient-to-r from-green-500 to-green-400 transition-all duration-500"></div>
                  <div style={{ width: `${pct.ru}%` }} className="h-full bg-gradient-to-r from-blue-500 to-blue-400 transition-all duration-500"></div>
                  <div style={{ width: `${pct.other}%` }} className="h-full bg-gradient-to-r from-slate-500 to-slate-400 transition-all duration-500"></div>
                </div>
              </div>

              <div className="stems-box">
                {result && result.stems?.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                    {result.stems.map((stem: string, i: number) => (
                       <span key={i} className="px-1.5 py-0.5 rounded-md bg-slate-900/95 border border-slate-700/95 text-slate-200">
                          {stem}
                       </span>
                    ))}
                  </div>
                ) : (
                  <div className="text-[10px] text-slate-500 opacity-80 h-full flex items-center justify-center text-center px-4">
                    Henüz analiz yapılmadı. Sol panelden metin girip "Analiz Et" tuşuna basın.
                  </div>
                )}
              </div>

              <div className="text-[10px] text-slate-500 mt-2 opacity-70">
                Stemler, TR‑EN‑RU için yerel fallback servisi ile üretilir; sunucu bağantısı kesildiğinde JS motoru devreye girer.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

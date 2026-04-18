import React, { useMemo, useState } from 'react';
import { Activity, WifiOff, RefreshCcw, Cpu, X } from 'lucide-react';
import { safeString } from '../lib/nlp';

interface GlobalOsintProps {
  theme: string;
  themeClasses: any;
  activeModule: string;
  osintLoading: boolean;
  osintError: string | null;
  newsData: any[];
  dataSources: Record<string, any[] | null>;
  loadingStates: Record<string, boolean>;
  analystBrief: string;
  activeAiModel: string;
  loadData: (type: string) => void;
  globalRiskScore: { score: number, level: string, color: string, bg: string };
}

export const GlobalOsint = ({
  theme, themeClasses, activeModule, osintLoading, osintError, newsData, dataSources, loadingStates,
  analystBrief, activeAiModel, loadData, globalRiskScore
}: GlobalOsintProps) => {

  const isDarkMode = theme === 'dark';
  const [closedBoxes, setClosedBoxes] = useState<string[]>([]);

  const closeBox = (boxId: string) => setClosedBoxes(prev => [...prev, boxId]);

  const renderFeedItem = (item: any, index: number) => {
    const uniqueKey = `feed-${activeModule}-${item.id || item.guid || item[0] || index}-${index}`;
    let content;
    let borderLeftColor = isDarkMode ? 'border-l-slate-600' : 'border-l-slate-400';

    if (activeModule === 'finance') {
      const isUp = item.change24h > 0;
      borderLeftColor = isUp ? 'border-l-green-500' : 'border-l-red-500';
      content = (
        <div className="flex justify-between items-center">
          <span className={`font-bold text-xs ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>{safeString(item.name)}</span>
          <div className="text-right">
            <div className={`text-xs font-mono ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>${item.price?.toLocaleString()}</div>
            <div className={`text-[10px] font-mono font-bold ${isUp ? (isDarkMode ? 'text-green-400' : 'text-green-600') : (isDarkMode ? 'text-red-400' : 'text-red-600')}`}>{isUp ? '▲' : '▼'} {Math.abs(item.change24h || 0).toFixed(2)}%</div>
          </div>
        </div>
      );
    } else if (activeModule === 'fiat_rates') {
      borderLeftColor = 'border-l-emerald-500';
      content = (
        <div className="flex justify-between items-center">
           <span className={`font-bold text-xs ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>{safeString(item.name)}</span>
           <span className={`font-mono text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>{item.rate}</span>
        </div>
      );
    } else if (activeModule === 'aviation') {
      borderLeftColor = 'border-l-blue-500';
      content = (
        <>
           <div className="flex justify-between items-center mb-1">
              <span className={`font-bold text-[10px] font-mono ${isDarkMode ? 'text-blue-400' : 'text-blue-700'}`}>{safeString(item[1])?.trim() || 'NO_CALLSIGN'}</span>
              <span className={`text-[9px] font-mono ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>{safeString(item[2])}</span>
           </div>
           <div className={`flex justify-between text-[10px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              <span>Alt: {item[7] ? `${Math.round(item[7])}m` : 'N/A'}</span>
              <span>Spd: {item[9] ? `${Math.round(item[9]*3.6)}km/h` : 'N/A'}</span>
           </div>
        </>
      );
    } else if (activeModule === 'infrastructure') {
      borderLeftColor = 'border-l-purple-500';
      content = (
        <>
           <h4 className={`font-bold text-xs mb-1 ${isDarkMode ? 'text-purple-400' : 'text-purple-700'}`}>{safeString(item.title)}</h4>
           <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${isDarkMode ? 'bg-purple-900/30 text-purple-300' : 'bg-purple-100 text-purple-700'}`}>{safeString(item.categories?.[0]?.title)}</span>
           <a href={item.properties?.url} target="_blank" rel="noopener noreferrer" className="block mt-2 text-[10px] text-blue-500 hover:underline">Ağ Verisini İncele →</a>
        </>
      );
    } else if (activeModule === 'space') {
      borderLeftColor = 'border-l-pink-500';
      content = (
        <>
           <div className="flex justify-between items-start mb-1">
              <h4 className={`font-bold text-[10px] font-mono ${isDarkMode ? 'text-pink-400' : 'text-pink-700'}`}>{safeString(item.title)}</h4>
              <span className={`text-[9px] font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>{safeString(item.status)}</span>
           </div>
           {item.date && <span className={`text-[9px] font-mono ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>{new Date(item.date).toLocaleString('tr-TR')}</span>}
        </>
      );
    } else if (activeModule === 'health') {
      borderLeftColor = 'border-l-rose-500';
      content = (
        <>
           <h4 className={`font-bold text-xs mb-2 ${isDarkMode ? 'text-rose-400' : 'text-rose-700'}`}>{safeString(item.title)}</h4>
           <div className="flex gap-2">
              <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold ${isDarkMode ? 'bg-rose-900/30 text-rose-300' : 'bg-rose-100 text-rose-700'}`}>Aktif: {item.cases?.toLocaleString()}</span>
              <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold ${isDarkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-200 text-slate-600'}`}>Kritik: {item.critical?.toLocaleString()}</span>
           </div>
        </>
      );
    } else if (activeModule === 'meteo') {
      borderLeftColor = 'border-l-sky-500';
      content = (
        <>
           <h4 className={`font-bold text-xs mb-1 ${isDarkMode ? 'text-sky-400' : 'text-sky-700'}`}>{safeString(item.title)}</h4>
           <div className="flex gap-2 mt-1">
              <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold ${isDarkMode ? 'bg-sky-900/30 text-sky-300' : 'bg-sky-100 text-sky-700'}`}>Sıcaklık: {item.temp}°C</span>
              <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold ${isDarkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-200 text-slate-600'}`}>Rüzgar: {item.wind} km/h</span>
           </div>
        </>
      );
    } else if (activeModule === 'naval_osint') {
      borderLeftColor = item.isMilitary ? 'border-l-amber-500' : 'border-l-purple-500';
      content = (
        <div className="flex flex-col h-full">
           <div className="flex items-start justify-between mb-2">
             <span className={`text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded ${item.isMilitary ? (isDarkMode ? 'bg-amber-900/40 text-amber-400' : 'bg-amber-100 text-amber-700') : (isDarkMode ? 'bg-purple-900/40 text-purple-400' : 'bg-purple-100 text-purple-700')}`}>
                {item.isMilitary ? 'MILITARY INTEL' : 'MARITIME OSINT'}
             </span>
             {item.date && <span className={`text-[9px] font-mono ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>{new Date(item.date).toLocaleDateString()}</span>}
           </div>
           <h4 className={`font-bold text-[11px] mb-2 leading-snug ${isDarkMode ? 'text-slate-300' : 'text-slate-800'}`}>{safeString(item.title)}</h4>
           
           <div className="mt-auto flex flex-wrap gap-2 items-center">
              {item.locationName && (
                 <span className={`text-[9px] px-1.5 py-0.5 border rounded font-mono ${isDarkMode ? 'border-slate-700 text-slate-400' : 'border-slate-200 text-slate-600'}`}>Loc: {item.locationName}</span>
              )}
              {item.sentiment !== 0 && (
                 <span className={`text-[9px] px-1.5 py-0.5 border rounded font-mono ${item.sentiment < -0.1 ? (isDarkMode ? 'border-red-900/50 text-red-400' : 'border-red-200 text-red-600') : (isDarkMode ? 'border-green-900/50 text-green-400' : 'border-green-200 text-green-600')}`}>
                   {item.sentiment < -0.1 ? 'ELEVATED RISK' : 'STABLE'}
                 </span>
              )}
           </div>
        </div>
      );
    } else {
      if (activeModule === 'earthquakes') borderLeftColor = 'border-l-orange-500';
      else if (activeModule === 'cyber') borderLeftColor = 'border-l-red-500';

      const title = item.title || item.properties?.title;
      const date = item.pubDate || (item.properties?.time ? new Date(item.properties.time).toLocaleString('tr-TR') : null);
      
      content = (
        <div className="flex flex-col h-full">
           <h4 className={`font-bold text-[11px] mb-1.5 leading-snug ${activeModule==='cyber' ? (isDarkMode ? 'text-red-300' : 'text-red-700') : (isDarkMode ? 'text-slate-300' : 'text-slate-800')}`}>{safeString(title)}</h4>
           {date && <p className={`text-[9px] mb-2 font-mono ${isDarkMode ? 'text-slate-500' : 'text-slate-500'}`}>{safeString(date)}</p>}
           <div className="flex flex-wrap gap-1 mt-auto">
              {item.categories?.slice(0,2).map((c: any, i: number) => (
                 <span key={`cat-${i}`} className={`text-[9px] px-1.5 py-0.5 rounded uppercase border ${isDarkMode ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>{safeString(c.title || c)}</span>
              ))}
              {item.properties?.mag && <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold ${isDarkMode ? 'bg-orange-900/30 text-orange-400' : 'bg-orange-100 text-orange-600'}`}>Mag: {item.properties.mag}</span>}
           </div>
        </div>
      );
    }

    return (
      <div key={uniqueKey} className={`p-3 rounded border-y border-r border-l-4 transition-colors ${borderLeftColor} ${isDarkMode ? 'bg-slate-950/50 border-slate-800/50 hover:bg-slate-800/80' : 'bg-white border-slate-200 hover:bg-slate-50 shadow-sm'}`}>
         {content}
      </div>
    );
  };

  return (
    <div className={`flex-1 flex flex-col gap-3 overflow-hidden p-1`}>
          
      <div className="shrink-0 flex flex-col sm:flex-row gap-3 min-h-0 sm:h-48">
          
          {/* Veri Özeti Paneli */}
          {!closedBoxes.includes('summary') && (
          <div className={`w-full sm:w-3/5 min-h-[120px] sm:h-full relative rounded-xl border overflow-auto resize transition-colors duration-300 group shadow-lg ${isDarkMode ? 'bg-slate-900/30 border-slate-800/80' : 'bg-slate-100 border-slate-300'}`}>
            <button onClick={() => closeBox('summary')} className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 p-1 bg-red-500 hover:bg-red-600 rounded text-white z-50">
               <X className="w-4 h-4"/>
            </button>
            <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.03)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none"></div>
            <div className="flex items-center justify-between mb-4 relative z-10 mr-6">
                <h2 className={`font-black tracking-widest uppercase ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>GLOBAL OSINT AĞ BİLGİSİ</h2>
                <Activity className={`w-5 h-5 ${isDarkMode ? 'text-blue-500' : 'text-blue-600'} animate-pulse`} />
            </div>
            
            <div className="flex-1 flex flex-col justify-center relative z-10">
                {osintError && !osintLoading ? (
                  <div className="flex flex-col items-center">
                      <WifiOff className={`w-8 h-8 mb-2 ${isDarkMode ? 'text-red-900/50' : 'text-red-500/30'}`} />
                      <p className={`text-xs text-center font-mono ${isDarkMode ? 'text-slate-500' : 'text-slate-600'}`}>{osintError}</p>
                  </div>
                ) : osintLoading ? (
                  <div className="flex flex-col items-center">
                      <div className="w-8 h-8 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-2"></div>
                      <p className={`text-xs font-mono tracking-widest ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>AĞ TARANIYOR...</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                      <div className={`p-3 rounded border flex flex-col justify-center ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                        <span className={`block text-[10px] uppercase font-bold tracking-wider mb-1 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Aktif Haber Düğümü</span>
                        <span className={`text-2xl font-black font-mono leading-none ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>{newsData.length}</span>
                      </div>
                      <div className={`p-3 rounded border flex flex-col justify-center ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                        <span className={`block text-[10px] uppercase font-bold tracking-wider mb-1 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Risk Sinyalleri</span>
                        <span className={`text-2xl font-black font-mono leading-none ${isDarkMode ? 'text-orange-400' : 'text-orange-600'}`}>
                            {newsData.filter(n => n.sentiment && n.sentiment < -0.2).length}
                        </span>
                      </div>
                  </div>
                )}
            </div>
          </div>
          )}

          {/* AI Analisti */}
          {!closedBoxes.includes('ai') && (
          <div className={`w-full sm:w-2/5 p-4 rounded-xl border flex flex-col relative overflow-auto resize transition-colors group shadow-lg ${isDarkMode ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'}`}>
              <button onClick={() => closeBox('ai')} className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 p-1 bg-red-500 hover:bg-red-600 rounded text-white z-50">
                 <X className="w-4 h-4"/>
              </button>
              <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
              <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between mb-3 pl-2 pr-6 gap-2">
                  <div className="flex items-center gap-2">
                      <Cpu className={`w-4 h-4 ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`} />
                      <span className={`text-[10px] font-bold uppercase tracking-widest font-mono ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>Sentetik Taktik Analist</span>
                  </div>
                  <div className={`text-[9px] font-mono px-2 py-0.5 rounded border truncate max-w-full ${isDarkMode ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-100 text-slate-500 border-slate-300'}`}>
                      M: <strong className={isDarkMode ? 'text-slate-200' : 'text-slate-700'}>{activeAiModel}</strong>
                  </div>
              </div>
              <p className={`text-xs font-mono leading-relaxed pl-2 flex-1 custom-scrollbar ${isDarkMode ? 'text-blue-300' : 'text-blue-800'}`}>
                  <span className="font-bold mr-2 text-blue-500">{'>'}</span>
                  {analystBrief}
                  {!loadingStates[activeModule] && <span className="inline-block w-1.5 h-3.5 bg-blue-500 ml-1 animate-pulse align-middle"></span>}
              </p>
          </div>
          )}
      </div>

      {/* ALT: Veri Akışı Grid */}
      {!closedBoxes.includes('grid') && (
      <div className={`flex-1 min-h-[200px] rounded-xl border flex flex-col overflow-auto resize-y transition-colors group relative ${isDarkMode ? 'bg-slate-900/40 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
          <button onClick={() => closeBox('grid')} className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 bg-red-500 hover:bg-red-600 rounded text-white z-50">
             <X className="w-4 h-4"/>
          </button>
          <div className={`px-4 py-3 border-b flex items-center justify-between ${isDarkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}>
              <span className={`text-xs font-bold uppercase tracking-widest flex items-center gap-2 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                <Activity className="w-4 h-4 text-blue-500" />
                Aktif Ham Veri Akışı
              </span>         
              <span className={`text-[10px] pr-6 font-mono px-2 py-1 rounded border ${isDarkMode ? 'bg-blue-900/30 text-blue-400 border-blue-800/50' : 'bg-blue-50 text-blue-600 border-blue-200'}`}>
                {activeModule === 'naval_osint' ? newsData.length : (Array.isArray(dataSources[activeModule]) ? dataSources[activeModule].length : 0)} KAYIT
              </span>
          </div>
          
          <div className="flex-1 p-3 overflow-y-auto custom-scrollbar">
            {activeModule === 'naval_osint' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 content-start">
                  {osintLoading ? (
                    <div className="col-span-full h-full flex flex-col items-center justify-center py-10">
                      <RefreshCcw className="w-8 h-8 text-blue-500 animate-spin mb-4" />
                      <span className={`font-mono text-xs tracking-widest ${isDarkMode ? 'text-blue-400' : 'text-blue-700'}`}>AĞ TARANIYOR...</span>
                    </div>
                  ) : newsData.length === 0 ? (
                    <div className="col-span-full h-full flex flex-col items-center justify-center py-10">
                      <WifiOff className={`w-12 h-12 mb-4 ${isDarkMode ? 'text-red-900/50' : 'text-red-500/30'}`} />
                      <h3 className={`font-bold tracking-widest mb-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>AĞ BEKLENİYOR</h3>
                      <button onClick={() => loadData(activeModule)} title="Yeniden Sına" className={`mt-4 p-2 border rounded-lg flex items-center justify-center transition-colors ${isDarkMode ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 shadow-sm'}`}>
                         <RefreshCcw className="w-5 h-5" />
                      </button>
                    </div>
                  ) : (
                    newsData.map((item, index) => renderFeedItem(item, index))
                  )}
              </div>
            ) : loadingStates[activeModule] ? (
                <div className="h-full flex flex-col items-center justify-center">
                  <RefreshCcw className="w-8 h-8 text-blue-500 animate-spin mb-4" />
                  <span className={`font-mono text-xs tracking-widest ${isDarkMode ? 'text-blue-400' : 'text-blue-700'}`}>VERİLER ÇEKİLİYOR...</span>
                </div>
            ) : !Array.isArray(dataSources[activeModule]) || dataSources[activeModule].length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center">
                  <WifiOff className={`w-12 h-12 mb-4 ${isDarkMode ? 'text-red-900/50' : 'text-red-500/30'}`} />
                  <h3 className={`font-bold tracking-widest mb-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>SİNYAL KAYBI</h3>
                  <p className="text-xs text-center max-w-md opacity-70 mb-4">Bu modülde veri doğrulanamadı. Kurgusal veri protokolü gereği akış kesildi.</p>
                  <button onClick={() => loadData(activeModule)} title="Yeniden Sına" className={`p-2 border rounded-lg flex items-center justify-center transition-colors ${isDarkMode ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 shadow-sm'}`}>
                      <RefreshCcw className="w-5 h-5" />
                  </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 content-start">
                  {dataSources[activeModule].map((item, index) => renderFeedItem(item, index))}
                </div>
            )}
          </div>
      </div>
      )}
    </div>
  );
};

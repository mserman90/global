import React, { useState, useEffect, useRef } from 'react';
import { Play, Square, Volume2, Search, Radio as RadioIcon, Waves, Globe, X } from 'lucide-react';
import { useNetworkManager } from '../hooks/useNetwork';

export const SigintRadio = ({ theme, themeClasses }: { theme: string, themeClasses: any }) => {
  const { fetchJsonWithProxy } = useNetworkManager();
  const [stations, setStations] = useState<any[]>([]);
  const [countries, setCountries] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [closedBoxes, setClosedBoxes] = useState<string[]>([]);

  const closeBox = (id: string) => setClosedBoxes(prev => [...prev, id]);
  
  // Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTag, setActiveTag] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('');
  const radioBaseUrlRef = useRef<string>('https://de1.api.radio-browser.info');
  const radioResolvedRef = useRef<boolean>(false);
  
  const getRadioApiUrl = async () => {
    if (radioResolvedRef.current) return radioBaseUrlRef.current;
    try {
      const servers = await fetchJsonWithProxy('https://all.api.radio-browser.info/json/servers');
      if (servers && Array.isArray(servers) && servers.length > 0) {
        const randomServer = servers[Math.floor(Math.random() * servers.length)];
        radioBaseUrlRef.current = `https://${randomServer.name}`;
        radioResolvedRef.current = true;
      }
    } catch(e) {
      console.error("Failed to dynamically resolve RadioBrowser nodes, defaulting.", e);
    }
    return radioBaseUrlRef.current;
  };

  // Playback States
  const [activeStation, setActiveStation] = useState<any | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [volume, setVolume] = useState(0.5);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const isDarkMode = theme === 'dark';

  const tags = [
    { id: 'scanner', label: 'Polis/İtfaiye (Scanner)' },
    { id: 'news', label: 'Haber Bültenleri' },
    { id: 'aviation', label: 'Havacılık (Aviation)' },
    { id: 'marine', label: 'Denizcilik (Marine)' },
    { id: 'weather', label: 'Hava Durumu' }
  ];

  // Fetch countries for the dropdown
  useEffect(() => {
    const fetchCountries = async () => {
      try {
        const baseUrl = await getRadioApiUrl();
        const data = await fetchJsonWithProxy(`${baseUrl}/json/countries?order=stationcount&reverse=true&limit=50`);
        if (data && Array.isArray(data)) {
          setCountries(data);
        }
      } catch (e) {
        console.error("Failed to fetch countries", e);
      }
    };
    fetchCountries();
  }, [fetchJsonWithProxy]);

  const fetchStations = async (tag: string, search: string = '', country: string = '') => {
    setLoading(true);
    setPlaybackError(null);
    try {
      const baseUrl = await getRadioApiUrl();
      const params = new URLSearchParams({
        limit: '100',
        hidebroken: 'true',
        is_https: 'true', // Ensure streams work securely
        order: 'clickcount',
        reverse: 'true'
      });
      if (search) params.append('name', search);
      if (tag) params.append('tagList', tag);
      if (country) params.append('countrycode', country);

      const url = `${baseUrl}/json/stations/search?${params.toString()}`;
      const data = await fetchJsonWithProxy(url);
      
      if (data && Array.isArray(data)) {
          setStations(data);
      } else {
          setStations([]);
      }
    } catch (e) {
      console.error("Radio fetch error:", e);
      setStations([]);
      setPlaybackError("İstasyonlar aranırken bağlantı hatası veya CORS sorunu oluştu.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTag || selectedCountry || searchQuery) {
        fetchStations(activeTag, searchQuery, selectedCountry);
    } else {
        // Default load
        fetchStations('scanner', '', '');
    }
  }, [activeTag, selectedCountry]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchStations(activeTag, searchQuery, selectedCountry);
  };

  const playStation = (station: any) => {
    if (activeStation?.stationuuid === station.stationuuid) {
        if (isPlaying) {
            audioRef.current?.pause();
            setIsPlaying(false);
            setIsBuffering(false);
        } else {
            setIsBuffering(true);
            setPlaybackError(null);
            audioRef.current?.play().catch(e => {
                setPlaybackError("Bağlantı koptu veya yayın çevrimdışı.");
                setIsPlaying(false);
                setIsBuffering(false);
            });
        }
        return;
    }
    
    setActiveStation(station);
    setIsPlaying(false);
    setIsBuffering(true);
    setPlaybackError(null);
    
    setTimeout(() => {
        if (audioRef.current) {
            audioRef.current.src = station.url_resolved;
            audioRef.current.play()
                .catch(e => {
                    console.error("Audio playback failed", e);
                    setPlaybackError("Bu yayına şu anda ulaşılamıyor. Başka bir istasyon deneyin.");
                    setIsPlaying(false);
                    setIsBuffering(false);
                });
        }
    }, 50);
  };

  const stopAudio = () => {
    if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        setIsPlaying(false);
        setIsBuffering(false);
        setPlaybackError(null);
        setActiveStation(null);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (audioRef.current) audioRef.current.volume = val;
  };

  // Audio Events
  const onAudioPlay = () => { setIsPlaying(true); setIsBuffering(false); setPlaybackError(null); };
  const onAudioWaiting = () => { setIsBuffering(true); };
  const onAudioPlaying = () => { setIsPlaying(true); setIsBuffering(false); };
  const onAudioError = () => { 
      setPlaybackError("Sinyal kaybedildi. Hedef istasyon yanıt vermiyor."); 
      setIsPlaying(false); 
      setIsBuffering(false); 
  };

  return (
    <div className={`flex flex-col h-full rounded-xl border flex-1 overflow-hidden transition-colors ${themeClasses.panelBg}`}>
        <audio 
            ref={audioRef} 
            onPlay={onAudioPlay} 
            onWaiting={onAudioWaiting} 
            onPlaying={onAudioPlaying} 
            onError={onAudioError}
        />
        
        {/* Üst Kısım: Arama ve Kontroller */}
        {!closedBoxes.includes('search') && (
        <div className={`p-4 border-b flex flex-col gap-4 shrink-0 resize-y overflow-auto relative group ${themeClasses.headerBg}`}>
            <button onClick={() => closeBox('search')} className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 p-1 bg-red-500 hover:bg-red-600 rounded text-white z-50">
               <X className="w-4 h-4"/>
            </button>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pr-6">
                <h2 className={`text-lg font-bold tracking-wider flex items-center gap-2 ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>
                    <RadioIcon size={20} /> SIGINT RADIO INTERCEPT
                </h2>
                <div className={`text-[10px] uppercase font-mono px-2 py-1 rounded border self-start sm:self-auto ${isBuffering ? 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50 blink' : isPlaying ? 'bg-green-500/20 text-green-500 border-green-500/50' : playbackError ? 'bg-red-500/20 text-red-500 border-red-500/50' : 'bg-slate-500/20 text-slate-500 border-slate-500/50'}`}>
                    {isBuffering ? 'BUFFERING...' : isPlaying ? 'ACTIVE INTERCEPT' : playbackError ? 'SIGNAL LOST' : 'STANDBY'}
                </div>
            </div>

            <div className="flex flex-col md:flex-row gap-3">
                <div className="flex gap-2 overflow-x-auto custom-scrollbar pb-1 shrink-0">
                    <button
                        onClick={() => setActiveTag('')}
                        className={`px-3 py-1.5 rounded-sm text-[10px] font-bold uppercase transition-all whitespace-nowrap border ${
                            activeTag === '' ? themeClasses.buttonActive : themeClasses.buttonInactive
                        }`}
                    >
                        TÜMÜ
                    </button>
                    {tags.map(t => (
                        <button
                            key={t.id}
                            onClick={() => setActiveTag(t.id)}
                            className={`px-3 py-1.5 rounded-sm text-[10px] font-bold uppercase transition-all whitespace-nowrap border ${
                                activeTag === t.id ? themeClasses.buttonActive : themeClasses.buttonInactive
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
                
                <div className={`flex items-center border rounded px-2 shrink-0 ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'}`}>
                   <Globe size={14} className={themeClasses.textMuted} />
                   <select 
                     value={selectedCountry}
                     onChange={(e) => setSelectedCountry(e.target.value)}
                     className={`bg-transparent outline-none text-xs font-mono py-1.5 ml-1 cursor-pointer w-32 truncate ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}
                   >
                     <option value="">Tüm Ülkeler</option>
                     {countries.map(c => (
                        <option key={c.iso_3166_1} value={c.iso_3166_1}>{c.name} ({c.stationcount})</option>
                     ))}
                   </select>
                </div>
            </div>

            <form onSubmit={handleSearch} className="flex gap-2">
                <div className={`flex-1 flex items-center border rounded px-3 py-1.5 transition-colors ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'}`}>
                    <Search size={14} className={themeClasses.textMuted} />
                    <input 
                        type="text" 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="İstasyon, Şehir veya Çağrı Kodu Ara (Örn: NYPD, BBC, TRT...)" 
                        className={`bg-transparent outline-none flex-1 ml-2 text-xs font-mono ${isDarkMode ? 'text-slate-200 placeholder-slate-600' : 'text-slate-800 placeholder-slate-400'}`}
                    />
                </div>
                <button type="submit" title="Sorgula" className={`flex items-center justify-center px-4 py-1.5 rounded-lg border transition-colors ${themeClasses.buttonInactive}`}>
                    <Search size={16} />
                </button>
            </form>
        </div>
        )}

        {/* Orta Kısım: Player ve Görselleştirici */}
        {!closedBoxes.includes('player') && (
        <div className={`p-4 border-b flex flex-col md:flex-row items-center gap-6 shrink-0 md:h-28 resize-y overflow-auto relative group ${isDarkMode ? 'bg-slate-900/50' : 'bg-slate-50/50'}`}>
            <button onClick={() => closeBox('player')} className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 p-1 bg-red-500 hover:bg-red-600 rounded text-white z-50">
               <X className="w-4 h-4"/>
            </button>
            <div className="flex items-center justify-center gap-2 w-full md:w-auto">
                <button 
                  onClick={() => {
                    if (audioRef.current && isPlaying) {
                        audioRef.current.pause();
                        setIsPlaying(false);
                    } else if (activeStation) {
                        playStation(activeStation);
                    }
                  }} 
                  disabled={!activeStation}
                  title={isPlaying ? "Durdur Geçici (Pause)" : "Oynat (Play)"}
                  className={`shrink-0 w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all ${
                     !activeStation ? 'opacity-30 cursor-not-allowed border-slate-500 text-slate-500' :
                     isBuffering ? 'border-yellow-500 bg-yellow-500/20 text-yellow-500 animate-pulse' :
                     isPlaying ? 'border-blue-500 bg-blue-500/20 text-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.3)]' : 
                     'border-slate-500 bg-slate-500/20 text-slate-500 hover:border-slate-400 hover:text-slate-400'
                  }`}
                >
                  {isBuffering ? <div className="w-5 h-5 rounded-full border-2 border-yellow-500/30 border-t-yellow-500 animate-spin" /> : isPlaying ? <Waves size={20} className="animate-pulse" /> : <Play size={20} className="ml-1" />}
                </button>
                <button 
                  onClick={stopAudio} 
                  disabled={!activeStation}
                  title="Yayını Kes (Stop)"
                  className={`shrink-0 w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all ${
                     !activeStation ? 'opacity-30 cursor-not-allowed border-slate-500 text-slate-500' : 'border-red-500 bg-red-500/20 text-red-500 hover:border-red-400 hover:text-red-400'
                  }`}
                >
                  <Square size={14} />
                </button>
            </div>

            <div className="flex-1 flex flex-col justify-center text-center md:text-left w-full md:w-auto overflow-hidden">
                <div className={`text-[10px] uppercase font-mono font-bold mb-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Dinlenen Frekans / Kanal</div>
                <div className={`text-lg font-black truncate max-w-full ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                    {activeStation ? activeStation.name : '— BAĞLANTI YOK —'}
                </div>
                {activeStation && (
                    <div className={`text-[9px] font-mono truncate max-w-[90vw] md:max-w-sm mt-0.5 opacity-80 ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`} title={activeStation.url_resolved}>
                        <span className="font-bold opacity-60">URL:</span> {activeStation.url_resolved}
                    </div>
                )}
                {playbackError && (
                    <div className="text-[10px] text-red-500 font-bold mt-1 bg-red-500/10 px-2 py-0.5 rounded w-max mx-auto md:mx-0">
                        {playbackError}
                    </div>
                )}
                <div className="flex items-center justify-center md:justify-start gap-2 mt-2 w-full md:max-w-[200px]">
                    <Volume2 size={14} className={themeClasses.textMuted} />
                    <input 
                       type="range" min="0" max="1" step="0.01" 
                       value={volume} onChange={handleVolumeChange} 
                       className="flex-1 h-1 bg-slate-500 rounded appearance-none cursor-pointer"
                    />
                </div>
            </div>

            {/* Spektrum Animasyonu Simülasyonu */}
            <div className={`shrink-0 w-full md:w-32 h-16 flex items-end justify-between gap-1 p-2 rounded border ${isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-200 border-slate-300'} hidden sm:flex`}>
                {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                   <div 
                      key={i} 
                      className={`w-full bg-blue-500 rounded-t opacity-80 ${isPlaying ? 'animate-[bounce_1s_ease-in-out_infinite]' : 'h-1'}`} 
                      style={isPlaying ? { animationDelay: `${i * 0.1}s`, height: `${20 + Math.random() * 60}%` } : {}}
                   />
                ))}
            </div>
        </div>
        )}

        {/* Alt Kısım: İstasyon Listesi */}
        {!closedBoxes.includes('list') && (
        <div className="flex-1 overflow-auto custom-scrollbar p-3 resize-y relative group">
            <button onClick={() => closeBox('list')} className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 p-1 bg-red-500 hover:bg-red-600 rounded text-white z-50">
               <X className="w-4 h-4"/>
            </button>
             {loading ? (
                <div className="h-full flex flex-col items-center justify-center">
                  <div className="w-8 h-8 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-4"></div>
                  <span className={`font-mono text-xs tracking-widest ${isDarkMode ? 'text-blue-400' : 'text-blue-700'}`}>FREKANSLAR TARANIYOR...</span>
                </div>
             ) : stations.length === 0 ? (
                <div className={`h-full flex flex-col items-center justify-center text-center ${themeClasses.textMuted}`}>
                  <Waves size={32} className="opacity-30 mb-2" />
                  <p className="text-xs font-mono">Hiçbir radyo yayını bulunamadı.<br/>Arama kriterlerinizi değiştirin.</p>
                </div>
             ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-2">
                   {stations.map(station => (
                       <div 
                          key={station.stationuuid} 
                          onClick={() => playStation(station)}
                          className={`p-3 border rounded cursor-pointer transition-all flex flex-col gap-1
                             ${activeStation?.stationuuid === station.stationuuid 
                                ? (isDarkMode ? 'bg-blue-900/30 border-blue-500' : 'bg-blue-50 border-blue-400') 
                                : (isDarkMode ? 'bg-slate-900/50 border-slate-800 hover:border-slate-600' : 'bg-white border-slate-200 hover:border-slate-300')
                             }
                          `}
                       >
                          <div className={`font-bold text-xs truncate ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                             {station.name}
                          </div>
                          <div className={`text-[10px] font-mono flex items-center justify-between ${themeClasses.textMuted}`}>
                             <span>{station.countryCode || station.country || 'N/A'}</span>
                             <span>{station.tags ? station.tags.split(',')[0] : 'genel'}</span>
                          </div>
                       </div>
                   ))}
                </div>
             )}
        </div>
        )}
    </div>
  );
};

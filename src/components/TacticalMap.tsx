import React, { useState, useEffect } from 'react';
import { Target, ChevronLeft, ChevronRight, ChevronDown, AlertTriangle, Radio, EyeOff, Crosshair, Wind, Layers, X } from 'lucide-react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';

const MAP_LAYERS = {
  MARINE: {
    name: 'OSM Maritime',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    overlayUrl: 'https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png',
    attribution: 'Map &copy; OpenStreetMap | Seamarks &copy; OpenSeaMap'
  },
  NIGHT: {
    name: 'Earth at Night (VIIRS)',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_CityLights_2012/default//GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpg',
    attribution: 'NASA GIBS'
  },
  TOPO: {
    name: 'Blue Marble Topography',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default//GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
    attribution: 'NASA GIBS'
  },
  SATELLITE: {
    name: 'Terra True Color (MODIS)',
    url: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/current/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg',
    attribution: 'NASA GIBS'
  }
};

// Map overlay layer handles positioning of custom React components directly on top of Leaflet
const TacticalOverlay = ({ liveData, pinnedAnomalyIds, togglePinnedAnomaly, theme, themeClasses, osintEvents }: any) => {
  const map = useMap();
  const [positions, setPositions] = useState<Record<string, { x: number, y: number }>>({});

  useEffect(() => {
    const updatePositions = () => {
      const newPos: Record<string, { x: number, y: number }> = {};
      
      if (liveData?.vessels) {
        liveData.vessels.forEach((v: any) => {
          const pt = map.latLngToContainerPoint(new L.LatLng(v.coords[0], v.coords[1]));
          newPos['v_' + v.id] = { x: pt.x, y: pt.y };
        });
      }
      
      if (liveData?.anomalies) {
        liveData.anomalies.forEach((a: any) => {
          const pt = map.latLngToContainerPoint(new L.LatLng(a.lkp[0], a.lkp[1]));
          newPos['a_' + a.id] = { x: pt.x, y: pt.y };
        });
      }
      
      if (liveData?.ciipTargets) {
        liveData.ciipTargets.forEach((t: any) => {
          if (t.coords) {
            const pt = map.latLngToContainerPoint(new L.LatLng(t.coords[0], t.coords[1]));
            newPos['c_' + t.id] = { x: pt.x, y: pt.y };
          }
        });
      }
      
      if (osintEvents) {
        osintEvents.forEach((evt: any) => {
          if (evt.coordinates) {
            const pt = map.latLngToContainerPoint(new L.LatLng(evt.coordinates[0], evt.coordinates[1]));
            newPos['o_' + evt.id] = { x: pt.x, y: pt.y };
          }
        });
      }
      
      setPositions(newPos);
    };

    updatePositions();
    map.on('move', updatePositions);
    map.on('zoom', updatePositions);
    return () => {
      map.off('move', updatePositions);
      map.off('zoom', updatePositions);
    };
  }, [map, liveData, osintEvents]);

  // Anomaly styling formulas
  const getAnomalyStyles = (threat: string) => {
    const t = threat?.toLowerCase() || 'high';
    if (t === 'low') return { border: 'border-yellow-500', text: 'text-yellow-500', shadow: 'shadow-[0_0_10px_rgba(234,179,8,0.3)]', softBg: 'bg-yellow-500/20', ping: 'border-yellow-500/40', darkBg: 'bg-yellow-950/90', darkBorder: 'border-yellow-900', lightBorder: 'border-yellow-200' };
    if (t === 'elevated') return { border: 'border-orange-500', text: 'text-orange-500', shadow: 'shadow-[0_0_10px_rgba(249,115,22,0.3)]', softBg: 'bg-orange-500/20', ping: 'border-orange-500/40', darkBg: 'bg-orange-950/90', darkBorder: 'border-orange-900', lightBorder: 'border-orange-200' };
    if (t === 'critical') return { border: 'border-rose-500', text: 'text-rose-500', shadow: 'shadow-[0_0_10px_rgba(244,63,94,0.3)]', softBg: 'bg-rose-500/20', ping: 'border-rose-500/40', darkBg: 'bg-rose-950/90', darkBorder: 'border-rose-900', lightBorder: 'border-rose-200' };
    return { border: 'border-red-500', text: 'text-red-500', shadow: 'shadow-[0_0_10px_rgba(239,68,68,0.3)]', softBg: 'bg-red-500/20', ping: 'border-red-500/40', darkBg: 'bg-red-950/90', darkBorder: 'border-red-900', lightBorder: 'border-red-200' };
  };

  const getAnomalyIcon = (type: string) => {
    const t = type?.toLowerCase() || '';
    if (t.includes('gnss') || t.includes('spoofing') || t.includes('interference')) return <Radio size={14} className="animate-pulse" />;
    if (t.includes('gap') || t.includes('dark')) return <EyeOff size={14} className="animate-[pulse_1s_ease-in-out_infinite]" />;
    if (t.includes('asbm')) return <Crosshair size={14} className="animate-spin" style={{ animationDuration: '3s' }} />;
    if (t.includes('uav') || t.includes('swarm')) return <Wind size={14} className="animate-ping" style={{ animationDuration: '2s' }} />;
    return <AlertTriangle size={14} className="animate-bounce" />;
  };

  return (
    <div className="absolute inset-0 z-[1000] pointer-events-none">
      {/* Ticari Gemiler ve Hava Unsurları */}
      {liveData.vessels?.map((vessel: any) => {
        const pos = positions['v_' + vessel.id];
        if (!pos) return null;
        
        const isAir = vessel.type === 'AirContact';

        return (
          <div key={vessel.id} className="absolute flex flex-col items-center group pointer-events-auto cursor-pointer z-30" style={{ top: pos.y, left: pos.x, transform: 'translate(-50%, -50%)', rotate: `${vessel.heading || 0}deg` }}>
             {isAir ? (
                // Plane Icon
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.8)]" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.5l-1 1.5c-.2.2-.1.6.2.8L9 11l-4 4-2.5-.5c-.3-.1-.7 0-.9.2l-.6.6c-.2.2-.1.5.1.7L4 18l2 2.9c.2.2.5.3.7.1l.6-.6c.2-.2.3-.6.2-.9L7 17l4-4 2 6.1c.2.3.6.4.8.2l1.5-1c.3-.2.6-.6.5-1.1z"/>
                </svg>
             ) : (
                // Vessel Icon
                <div className={`w-3 h-3 bg-blue-500 rounded-sm rotate-45 border border-white shadow-[0_0_8px_rgba(59,130,246,0.8)]`} />
             )}
            <div className={`absolute top-full mt-2 px-2 py-1 border text-[9px] font-mono rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 flex flex-col text-left ${themeClasses.tooltip}`} style={{ rotate: `-${vessel.heading || 0}deg` }}>
              <span className="font-bold border-b border-current pb-0.5 mb-0.5">{vessel.name}</span>
              {isAir && <span>ALT: {vessel.altitude} m</span>}
              <span>SPD: {vessel.speed != null ? `${vessel.speed} kn` : 'N/A'}</span>
              <span>HDG: {vessel.heading != null ? `${vessel.heading}°` : 'N/A'}</span>
            </div>
          </div>
        );
      })}

      {/* Sinyal Anomalileri ve Hedefler */}
      {liveData.anomalies?.map((anom: any) => {
        const pos = positions['a_' + anom.id];
        if (!pos) return null;
        const isPinned = pinnedAnomalyIds.includes(anom.id);
        const style = getAnomalyStyles(anom.threat);

        return (
          <div key={anom.id} className="absolute flex items-center justify-center pointer-events-auto cursor-pointer group z-40" style={{ top: pos.y, left: pos.x, transform: 'translate(-50%, -50%)' }} onClick={() => togglePinnedAnomaly(anom.id)}>
            <div className={`absolute w-24 h-24 border ${style.ping} rounded-full animate-ping`} />
            <div className={`w-6 h-6 ${style.softBg} border-2 ${style.border} rounded flex items-center justify-center backdrop-blur-sm shadow-lg`}>
              <div className={`${style.text}`}>
                {getAnomalyIcon(anom.type)}
              </div>
            </div>
            <div className={`absolute top-8 px-2 py-1.5 border ${style.text} text-[10px] font-mono rounded transition-opacity whitespace-nowrap z-50 ${isPinned ? `opacity-100 ${style.shadow}` : 'opacity-0 group-hover:opacity-100'} ${theme === 'dark' ? `${style.darkBg} ${style.darkBorder}` : `bg-white/90 ${style.lightBorder}`}`}>
              <div className={isPinned ? `font-bold border-b border-current pb-1 mb-1 flex justify-between items-center gap-4` : "flex items-center gap-2"}>
                <span>{anom.type}</span>
                {isPinned && <span className={`px-1 rounded text-[8px] uppercase border font-bold ${style.softBg}`}>{anom.threat}</span>}
              </div>
              {isPinned && (
                <div className="text-left flex flex-col gap-0.5">
                  <div>ID: {anom.targetMMSI}</div>
                  <div>LKP: {anom.lkp[0].toFixed(4)}N, {anom.lkp[1].toFixed(4)}E</div>
                  <div>DUR: {anom.duration}</div>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {/* NOAA Sensörleri / Objeler */}
      {liveData.ciipTargets?.filter((t: any) => t.coords).map((target: any) => {
        const pos = positions['c_' + target.id];
        if (!pos) return null;
        return (
          <div key={target.id} className="absolute flex items-center justify-center pointer-events-auto cursor-pointer group" style={{ top: pos.y, left: pos.x, transform: 'translate(-50%, -50%)' }}>
             <div className="w-4 h-4 rounded-full border border-teal-500 flex items-center justify-center shadow-[0_0_10px_rgba(20,184,166,0.5)] bg-teal-500/20 backdrop-blur-sm">
               <div className="w-1.5 h-1.5 bg-teal-400 rounded-full animate-pulse" />
             </div>
             <div className={`absolute top-6 px-1 border text-teal-500 text-[9px] font-mono rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-20 ${theme === 'dark' ? 'bg-teal-950/90 border-teal-900' : 'bg-white/90 border-teal-200'}`}>
               <div className="font-bold border-b border-teal-500/50 pb-0.5 mb-0.5">{target.id}</div>
               <div>{target.signal}</div>
             </div>
          </div>
        );
      })}

      {/* OSINT / NLP Events */}
      {osintEvents?.map((evt: any) => {
        const pos = positions['o_' + evt.id];
        if (!pos) return null;
        return (
          <div key={evt.id} className="absolute flex flex-col items-center group pointer-events-auto cursor-pointer z-40" style={{ top: pos.y, left: pos.x, transform: 'translate(-50%, -50%)' }}>
             <div className={`w-4 h-4 rounded-sm border rotate-45 flex items-center justify-center transition-all ${evt.isMilitary ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.8)]' : 'bg-purple-500/20 border-purple-400 shadow-[0_0_12px_rgba(168,85,247,0.8)]'}`}>
               <div className={`w-1.5 h-1.5 rounded-full z-50 ${evt.isMilitary ? 'bg-amber-400 animate-ping' : 'bg-purple-400'}`} />
             </div>
             
             {/* Animasyonlu Ping Halkası */}
             {evt.isMilitary && (
               <div className="absolute w-8 h-8 border border-amber-500/50 rounded-full animate-ping z-0" />
             )}

             <div className={`absolute top-full mt-2 px-2 py-1 border text-[9px] font-mono rounded opacity-0 group-hover:opacity-100 transition-opacity z-50 flex flex-col text-left ${themeClasses.tooltip} w-[180px] overflow-hidden`}>
               <span className={`font-bold border-b border-current pb-0.5 mb-0.5 ${evt.isMilitary ? 'text-amber-400' : 'text-purple-400'}`}>
                 {evt.isMilitary ? 'MILITARY INTEL' : 'OSINT REPORT'}
               </span>
               <span className="font-bold truncate" title={evt.title}>{evt.title}</span>
               <span className="mt-1 opacity-80 decoration-dotted underline">LOC: {evt.locationName}</span>
               <span className="opacity-80">DATE: {new Date(evt.date).toLocaleDateString()}</span>
             </div>
          </div>
        )
      })}
    </div>
  );
};

// Center update listener for tracking map pans
const MapCenterTracker = ({ onCenterChange }: { onCenterChange: (lat: number, lng: number) => void }) => {
  const map = useMap();
  useEffect(() => {
    const handleMoveEnd = () => {
       const center = map.getCenter();
       onCenterChange(center.lat, center.lng);
    };
    map.on('move', handleMoveEnd);
    return () => { map.off('move', handleMoveEnd); };
  }, [map, onCenterChange]);
  return null;
};

// Map auto-panner when activeRegion changes
const MapAutoPanner = ({ center }: { center: [number, number] }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: true, duration: 1.5 });
  }, [center, map]);
  return null;
};

interface TacticalMapProps {
  theme: string;
  themeClasses: any;
  activeRegion: any;
  liveData: any;
  pinnedAnomalyIds: string[];
  togglePinnedAnomaly: (id: string) => void;
  osintEvents?: any[];
  regions?: any[];
  setActiveRegion?: (region: any) => void;
}

export const TacticalMap = ({
  theme, themeClasses, activeRegion, liveData, pinnedAnomalyIds, togglePinnedAnomaly, osintEvents, regions, setActiveRegion
}: TacticalMapProps) => {

  const [activeLayer, setActiveLayer] = useState<keyof typeof MAP_LAYERS>('MARINE');
  const [currentCenter, setCurrentCenter] = useState<[number, number]>(activeRegion.coords);
  const [isLayerMenuOpen, setIsLayerMenuOpen] = useState(false);

  return (
    <div className={`flex-1 relative overflow-hidden flex items-center justify-center rounded-xl border z-10 ${themeClasses.mapBg} ${themeClasses.panelBg}`}>
        {/* Layer Selector Dropdown */}
        <div className="absolute top-4 right-4 z-[400]">
          <button 
            onClick={() => setIsLayerMenuOpen(!isLayerMenuOpen)}
            title={`Harita Katmanları (${MAP_LAYERS[activeLayer].name})`}
            className={`flex items-center justify-center p-2.5 bg-black/70 hover:bg-black/80 backdrop-blur-md border border-slate-700/50 rounded-lg shadow-xl text-white transition-all`}
          >
            <Layers size={18} className="text-blue-400" />
          </button>
          
          {isLayerMenuOpen && (
            <div className="absolute right-0 mt-2 flex flex-col bg-black/80 backdrop-blur-xl border border-slate-700/50 rounded shadow-2xl min-w-[200px] overflow-auto resize-y z-[500] group max-h-[60vh]">
              <button onClick={() => setIsLayerMenuOpen(false)} className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 p-1 bg-red-500 hover:bg-red-600 rounded text-white z-50">
                <X size={12} />
              </button>
              <div className="p-2 border-b border-slate-700/50 text-[9px] text-slate-400 font-bold tracking-widest uppercase pr-6">Harita Katmanları</div>
              {(Object.keys(MAP_LAYERS) as Array<keyof typeof MAP_LAYERS>).map(key => (
                 <button
                    key={key}
                    onClick={() => { setActiveLayer(key); setIsLayerMenuOpen(false); }}
                    className={`px-4 py-3 text-left text-[10px] font-mono font-bold uppercase transition-all flex items-center justify-between ${
                      activeLayer === key 
                        ? 'bg-blue-600/30 text-blue-400 border-l-2 border-blue-500' 
                        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white border-l-2 border-transparent'
                    }`}
                 >
                    {MAP_LAYERS[key].name}
                 </button>
              ))}
              {regions && setActiveRegion && (
                <>
                  <div className="p-2 border-t border-b border-slate-700/50 text-[9px] text-slate-400 font-bold tracking-widest uppercase mt-1">İzleme Bölgeleri</div>
                  {regions.map(r => (
                     <button
                        key={r.id}
                        onClick={() => { setActiveRegion(r); setIsLayerMenuOpen(false); }}
                        className={`px-4 py-3 text-left text-[10px] font-mono font-bold uppercase transition-all flex items-center justify-between ${
                          activeRegion.id === r.id 
                            ? 'bg-green-600/30 text-green-400 border-l-2 border-green-500' 
                            : 'text-slate-300 hover:bg-slate-800/80 hover:text-white border-l-2 border-transparent'
                        }`}
                     >
                        {r.name}
                     </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>

        {/* Canlı Koordinat İzleyici ve Bilgi Bandı */}
        <div className={`absolute bottom-4 right-4 px-3 py-1.5 border rounded backdrop-blur-md flex items-center gap-4 z-[400] ${themeClasses.tooltip}`}>
           <span className="text-[10px] font-mono uppercase text-blue-500 font-bold flex items-center gap-1">
             <Target size={12} /> LKP Tracking
           </span>
           <span className="text-[10px] font-mono">
             LAT: {currentCenter[0].toFixed(4)}N
           </span>
           <span className="text-[10px] font-mono">
             LNG: {currentCenter[1].toFixed(4)}E
           </span>
        </div>

        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[400] pointer-events-none">
          <div className={`border backdrop-blur px-4 py-1.5 rounded-full shadow-lg flex items-center gap-3 ${themeClasses.tooltip}`}>
             <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
             <span className="text-[10px] font-mono uppercase tracking-widest font-bold">
               Region Active: {activeRegion.name}
             </span>
          </div>
        </div>

        {/* Radar Halkaları ve Nişangahlar (Crosshairs - Sabit Merkezi Ekran) */}
        <div className={`absolute pointer-events-none w-[800px] h-[800px] border ${themeClasses.radarBorder} rounded-full z-[100] flex items-center justify-center`}>
          <div className={`absolute w-[600px] h-[600px] border ${themeClasses.radarBorder} rounded-full border-dashed opacity-50`} />
          <div className={`absolute w-[400px] h-[400px] border ${themeClasses.radarBorder} rounded-full opacity-50`} />
          <div className={`absolute w-[200px] h-[200px] border ${themeClasses.radarBorder} rounded-full border-dashed opacity-50`} />
          
          <div className={`absolute w-full h-[1px] ${themeClasses.radarBorder} bg-current opacity-20`} />
          <div className={`absolute h-full w-[1px] ${themeClasses.radarBorder} bg-current opacity-20`} />

          <div className={`absolute top-2 text-[10px] font-mono ${themeClasses.textVeryMuted}`}>000°</div>
          <div className={`absolute right-2 text-[10px] font-mono ${themeClasses.textVeryMuted}`}>090°</div>
          <div className={`absolute bottom-2 text-[10px] font-mono ${themeClasses.textVeryMuted}`}>180°</div>
          <div className={`absolute left-2 text-[10px] font-mono ${themeClasses.textVeryMuted}`}>270°</div>
        </div>

        {/* Dönen Radar Tarayıcı (Sweep) */}
        <div className={`absolute pointer-events-none w-[800px] h-[800px] rounded-full animate-[spin_5s_linear_infinite] z-[100] radar-sweep border opacity-50 ${themeClasses.radarBorder}`}></div>

        {/* Leaflet Map Container */}
        <MapContainer 
           center={activeRegion.coords} 
           zoom={6} 
           className="w-full h-full z-0"
           zoomControl={false}
           attributionControl={true}
        >
           {/* Base Layer */}
           <TileLayer 
              key={`${activeLayer}-base`}
              url={MAP_LAYERS[activeLayer].url} 
              attribution={MAP_LAYERS[activeLayer].attribution}
           />
           {/* Overlay Layer (e.g. OpenSeaMap seamarks) */}
           {MAP_LAYERS[activeLayer].overlayUrl && (
              <TileLayer 
                 key={`${activeLayer}-overlay`}
                 url={MAP_LAYERS[activeLayer].overlayUrl} 
              />
           )}
           <MapAutoPanner center={activeRegion.coords} />
           <MapCenterTracker onCenterChange={(lat, lng) => setCurrentCenter([lat, lng])} />
           <TacticalOverlay 
              liveData={liveData} 
              pinnedAnomalyIds={pinnedAnomalyIds} 
              togglePinnedAnomaly={togglePinnedAnomaly}
              theme={theme}
              themeClasses={themeClasses}
              osintEvents={osintEvents}
           />
        </MapContainer>
    </div>
  );
};

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  AlertTriangle, Activity, Newspaper, LineChart, Plane, Shield, Anchor, Cpu, Map as MapIcon, Globe, Lock, Thermometer, Database, Sun, Moon, Rocket, Stethoscope, CloudLightning, DollarSign, ShieldAlert, Factory, Target, Radio as RadioIcon, Menu, ChevronLeft, ChevronRight, ChevronDown, TerminalSquare, X
} from 'lucide-react';
import { useNetworkManager } from './hooks/useNetwork';
import { TacticalMap } from './components/TacticalMap';
import { GlobalOsint } from './components/GlobalOsint';
import { SigintRadio } from './components/SigintRadio';
import { OsintAnalyzer } from './components/OsintAnalyzer';
import { API_ENDPOINTS, PROXY_SERVICES, NAVAL_RSS_FEEDS } from './lib/constants';
import { processTextForOSINT } from './lib/nlp';

export default function App() {
  // === TEMA VE ARAYÜZ DURUMLARI ===
  const [theme, setTheme] = useState('light');
  const [activeTabs, setActiveTabs] = useState<string[]>(['tactical_map', 'naval_osint']);
  const [isAnalyzerOpen, setIsAnalyzerOpen] = useState(false);

  const toggleTab = (tabId: string) => {
    setActiveTabs(prev => {
      if (prev.includes(tabId)) {
        return prev.filter(t => t !== tabId);
      } else {
        return [...prev, tabId];
      }
    });
  };
  
  // === HARİTA VE CANLI VERİ DURUMLARI ===
  const [activeRegion, setActiveRegion] = useState({ 
    id: 'baltic', name: 'Baltık Denizi (Canlı AIS)', coords: [59.3, 22.0] as [number, number], zoom: 6 
  });
  const [liveData, setLiveData] = useState<{ vessels: any[], anomalies: any[], ciipTargets: any[] }>({
    vessels: [], anomalies: [], ciipTargets: []
  });
  const [intelNews, setIntelNews] = useState<any[]>([]);
  const [pinnedAnomalyIds, setPinnedAnomalyIds] = useState<string[]>([]);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  // === OSINT GRID DURUMLARI ===
  const [dataSources, setDataSources] = useState<Record<string, any[] | null>>({});
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});
  const [newsData, setNewsData] = useState<any[]>([]);
  const [osintLoading, setOsintLoading] = useState(false);
  const [osintError, setOsintError] = useState<string | null>(null);
  
  // === AI ANALİST DURUMLARI ===
  const [analystBriefs, setAnalystBriefs] = useState<Record<string, string>>({});
  const typingRefs = useRef<Record<string, NodeJS.Timeout>>({});

  // === HOOKS ===
  const { fetchWithBackoff, fetchJsonWithProxy, fetchRssWithFallback, fetchWithAiFallbackChain, quota, apiStatus, activeAiModel } = useNetworkManager();

  const isDarkMode = theme === 'dark';

  // === MENÜ YAPILANDIRMASI ===
  const TABS = [
    { id: 'tactical_map', icon: <Anchor className="w-5 h-5" />, label: 'Taktik Deniz Resmi', source: 'SYGM', variant: ['GLOBAL'] },
    { id: 'radio', icon: <RadioIcon className="w-5 h-5" />, label: 'SININT & Radyo', source: 'Radio-Browser', variant: ['GLOBAL', 'TECH'] },
    { id: 'naval_osint', icon: <Globe className="w-5 h-5" />, label: 'Maritime & Geopolitics OSINT', source: 'Aggregated RSS Feeds', variant: ['GLOBAL'] },
    { id: 'geopolitics', icon: <Newspaper className="w-5 h-5" />, label: 'Jeopolitik İstihbarat', source: 'BBC Global', variant: ['GLOBAL'] },
    { id: 'cyber', icon: <Shield className="w-5 h-5" />, label: 'Siber Tehdit Ağı', source: 'Hacker News RSS', variant: ['GLOBAL', 'TECH'] },
    { id: 'tech', icon: <Cpu className="w-5 h-5" />, label: 'Teknoloji & Yapay Zeka', source: 'TechCrunch', variant: ['GLOBAL', 'TECH'] },
    { id: 'finance', icon: <LineChart className="w-5 h-5" />, label: 'Kripto & Makro', source: 'CoinGecko API', variant: ['GLOBAL', 'FINANCE'] },
    { id: 'fiat_rates', icon: <DollarSign className="w-5 h-5" />, label: 'Küresel Kurlar', source: 'Frankfurter API', variant: ['GLOBAL', 'FINANCE'] },
    { id: 'infrastructure', icon: <Database className="w-5 h-5" />, label: 'Altyapı (BGP Routing)', source: 'BGPView API', variant: ['GLOBAL', 'TECH'] },
    { id: 'aviation', icon: <Plane className="w-5 h-5" />, label: 'Küresel Havacılık', source: 'OpenSky ADS-B', variant: ['GLOBAL'] },
    { id: 'space', icon: <Rocket className="w-5 h-5" />, label: 'Uzay & Yörünge', source: 'OpenNotify / SpaceX', variant: ['GLOBAL', 'TECH'] },
    { id: 'health', icon: <Stethoscope className="w-5 h-5" />, label: 'Küresel Sağlık', source: 'Disease.sh API', variant: ['GLOBAL', 'CLIMATE'] },
    { id: 'wildfire', icon: <Activity className="w-5 h-5" />, label: 'İklim & Yangın', source: 'NASA EONET', variant: ['GLOBAL', 'CLIMATE'] },
    { id: 'meteo', icon: <CloudLightning className="w-5 h-5" />, label: 'Bölgesel Meteoroloji', source: 'Open-Meteo', variant: ['GLOBAL', 'CLIMATE'] },
    { id: 'earthquakes', icon: <MapIcon className="w-5 h-5" />, label: 'Sismik Aktivite', source: 'USGS API', variant: ['GLOBAL', 'CLIMATE'] },
    { id: 'gdacs', icon: <Factory className="w-5 h-5" />, label: 'Küresel Afet Uyarısı', source: 'GDACS', variant: ['GLOBAL', 'CLIMATE'] },
    { id: 'refugee', icon: <AlertTriangle className="w-5 h-5" />, label: 'İnsani Kriz Akışı', source: 'ReliefWeb', variant: ['GLOBAL', 'CLIMATE'] }
  ];

  // === TAKTİK HARİTA VERİ YÜKLEME ===
  useEffect(() => {
    if (!activeTabs.includes('tactical_map')) return; // Optimizasyon

    let isCancelled = false;
    const loadScenarioData = async () => {
      try {
        const rssData = await fetchWithBackoff('https://api.rss2json.com/v1/api.json?rss_url=https://news.usni.org/feed');
        if (!isCancelled && rssData && rssData.status === 'ok' && rssData.items) {
           setIntelNews(rssData.items.slice(0, 4));
        }
      } catch (e) {
        // ignore
      }

      let vessels: any[] = [];
      let anomalies: any[] = [];
      let ciipTargets: any[] = [];

      try {
          // 0. Hava Resmi (OpenSky Network) - Bounding Box
          const lat = activeRegion.coords[0];
          const lon = activeRegion.coords[1];
          const lamin = lat - 4;
          const lomin = lon - 4;
          const lamax = lat + 4;
          const lomax = lon + 4;
          
          console.log("Hava Radar verisi çekiliyor (OpenSky)...");
          const airRes = await fetch(`https://opensky-network.org/api/states/all?lamin=${lamin}&lomin=${lomin}&lamax=${lamax}&lomax=${lomax}`, { cache: 'no-store' }).catch(() => null);
          if (airRes && airRes.ok) {
              const airData = await airRes.json().catch(() => null);
              if (airData && airData.states) {
                  const planes = airData.states.map((s: any) => ({
                      id: `AIR-${s[0]}`,
                      name: `Flight ${s[1]?.trim() || s[0]}`,
                      type: 'AirContact',
                      coords: [s[6], s[5]], // lat, lon
                      speed: s[9] ? Math.round(s[9] * 1.94384) : 0, // m/s to knots
                      heading: s[10] ? Math.round(s[10]) : 0,
                      altitude: s[7] ? Math.round(s[7]) : 0 // meters
                  })).filter((p: any) => p.coords[0] && p.coords[1]);
                  
                  vessels = [...vessels, ...planes];
              }
          }
      } catch(e) { console.warn("Hava radarı başarısız", e); }

      try {
         // 1. Digitraffic Finland - Live AIS (Baltic Sea)
         if (activeRegion.id === 'baltic' || activeRegion.coords[0] > 50) { 
             console.log("Deniz Radarı çekiliyor (Digitraffic)...");
             const res = await fetch('https://meri.digitraffic.fi/api/v1/locations/latest', { cache: 'no-store' }).catch(() => null);
             if (res && res.ok) {
                const aisData = await res.json().catch(() => null);
                if (aisData && aisData.features) {
                   const ships = aisData.features.filter((f: any) => f.geometry && f.properties).map((f: any) => ({
                       id: `SHIP-${f.properties.mmsi}`,
                       name: `VESSEL-${f.properties.mmsi}`,
                       type: 'Merchant',
                       coords: [f.geometry.coordinates[1], f.geometry.coordinates[0]], // lat, lon
                       speed: f.properties.sog,
                       heading: f.properties.cog
                   }));
                   // Sadece seçili alana nispeten yakın olan gemileri filtreleyelim
                   const currentShips = ships.filter((s:any) => 
                        Math.abs(s.coords[0] - activeRegion.coords[0]) < 10 && 
                        Math.abs(s.coords[1] - activeRegion.coords[1]) < 10
                   );
                   vessels = [...vessels, ...currentShips.slice(0, 300)]; 
                }
             }
         }
      } catch(e) { console.warn("Deniz radarı (AIS) başarısız", e); }

      try {
         // 2. NOAA NDBC Global Buoys
         console.log("Okyanus sensörleri çekiliyor (NOAA)...");
         const ndbcRes = await fetch('https://api.allorigins.win/raw?url=' + encodeURIComponent('https://www.ndbc.noaa.gov/data/latest_obs/latest_obs.txt'), { cache: 'no-store' }).catch(() => null);
         if (ndbcRes && ndbcRes.ok) {
             const contentString = await ndbcRes.text().catch(() => null);
             if (contentString) {
               const lines = contentString.split('\n');
               let buoyCount = 0;
               for (const line of lines) {
                   if (!line || line.startsWith('#')) continue;
                   const parts = line.trim().split(/\s+/);
                   if (parts.length < 18) continue;
                   
                   const id = parts[0];
                   const lat = parseFloat(parts[1]);
                   const lon = parseFloat(parts[2]);
                   
                   if (isNaN(lat) || isNaN(lon)) continue;
                   
                   const dLat = Math.abs(lat - activeRegion.coords[0]);
                   const dLon = Math.abs(lon - activeRegion.coords[1]);
                   if (dLat > 25 || dLon > 25) continue;
                   
                   buoyCount++;
                   if (buoyCount > 200) break; 
                   
                   const wspd = parseFloat(parts[9]);
                   const wvht = parseFloat(parts[11]);
                   
                   const signalStatus = (!isNaN(wspd) && !isNaN(wvht)) ? `WND: ${wspd}m/s WAV: ${wvht}m` : 'ONLINE';
                   
                   ciipTargets.push({
                       id: `NDBC-${id}`,
                       type: 'NOAA Ocean Sensor',
                       coords: [lat, lon],
                       depth: 'Surface',
                       signal: signalStatus
                   });
                   
                   if ((!isNaN(wspd) && wspd > 15) || (!isNaN(wvht) && wvht > 4)) {
                       anomalies.push({
                           id: `storm-${id}`,
                           type: 'Meteo Hazard Warning',
                           threat: (wspd > 20 || wvht > 6) ? 'critical' : 'elevated',
                           targetMMSI: `BUOY-${id}`,
                           lkp: [lat, lon],
                           duration: 'LIVE'
                       });
                   }
               }
             }
         }
      } catch(e) { console.warn("NOAA verisi başarısız", e) }

      if (!isCancelled) {
          // Eğer API'ler boş döndüyse, en azından radarın çalıştığını göstermek için dummy veriler ekle
          if (vessels.length === 0 && ciipTargets.length === 0 && anomalies.length === 0) {
              const baseLat = activeRegion.coords[0];
              const baseLon = activeRegion.coords[1];
              vessels.push(
                { id: 'v-mock-1', name: 'MOCK VESSEL ALPHA', type: 'Merchant', coords: [baseLat + 0.5, baseLon + 0.5], heading: 45, speed: 12 },
                { id: 'v-mock-2', name: 'MOCK FLIGHT ZERO', type: 'AirContact', coords: [baseLat - 0.2, baseLon - 0.8], heading: 120, speed: 450, altitude: 8000 }
              );
              ciipTargets.push({ id: 'c-mock-1', type: 'NOAA Sensor', coords: [baseLat - 0.6, baseLon + 0.4], signal: 'WND: 12m/s' });
          }

          setLiveData({ vessels, anomalies, ciipTargets });
      }
    };

    loadScenarioData();
    const interval = setInterval(loadScenarioData, 30000);
    return () => {
        isCancelled = true;
        clearInterval(interval);
    };
  }, [activeRegion.id, activeRegion.coords[0], activeRegion.coords[1], fetchWithBackoff, activeTabs.includes('tactical_map')]);

  const togglePinnedAnomaly = (id: string) => {
    setPinnedAnomalyIds(prev => prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]);
  };

  const saveMapView = () => {
    const data = {
      activeRegion,
      pinnedAnomalyIds
    };
    try {
      localStorage.setItem('aquapax_saved_view', JSON.stringify(data));
      setSaveStatus('Saved');
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (e) {
      console.error('Failed to save map view', e);
    }
  };

  const loadMapView = () => {
    try {
      const saved = localStorage.getItem('aquapax_saved_view');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.activeRegion) setActiveRegion(parsed.activeRegion);
        if (parsed.pinnedAnomalyIds) setPinnedAnomalyIds(parsed.pinnedAnomalyIds);
        setSaveStatus('Loaded');
        setTimeout(() => setSaveStatus(null), 2000);
      } else {
        setSaveStatus('No Save');
        setTimeout(() => setSaveStatus(null), 2000);
      }
    } catch (e) {
      console.error('Failed to load map view', e);
    }
  };

  // === OSINT GRID VERI YÜKLEME ===
  const loadGridData = useCallback(async (type: string) => {
    if (type === 'tactical_map') return;
    if (type === 'naval_osint') {
       fetchGlobalOSINT();
       return;
    }
    
    setLoadingStates(prev => ({ ...prev, [type]: true }));
    try {
      let data = null;
      switch (type) {
        case 'wildfire':
          const eonetData = await fetchJsonWithProxy(API_ENDPOINTS.NASA_EONET);
          if (eonetData?.events) data = eonetData.events.filter((e: any) => e.categories?.some((c: any) => c.id === 'wildfires' || c.id === 'severeStorms'));
          break;
        case 'earthquakes':
          const eqData = await fetchJsonWithProxy(API_ENDPOINTS.USGS_EARTHQUAKES);
          if (eqData?.features) data = eqData.features.slice(0, 30);
          break;
        case 'gdacs':
          const gdacsData = await fetchRssWithFallback(API_ENDPOINTS.GDACS_RSS);
          if (gdacsData?.items) data = gdacsData.items.slice(0, 15);
          break;
        case 'refugee':
          const rssData = await fetchRssWithFallback(API_ENDPOINTS.RELIEF_RSS);
          if (rssData?.items) data = rssData.items.slice(0, 15);
          break;
        case 'geopolitics':
          const newsDataRes = await fetchRssWithFallback(API_ENDPOINTS.GLOBAL_NEWS_RSS);
          if (newsDataRes?.items) data = newsDataRes.items.slice(0, 20);
          break;
        case 'finance':
          const cryptoData = await fetchJsonWithProxy(API_ENDPOINTS.CRYPTO_MARKET);
          if (cryptoData && typeof cryptoData === 'object') {
            data = Object.keys(cryptoData).map(key => ({
              id: key, name: key.toUpperCase(), price: cryptoData[key]?.usd, change24h: cryptoData[key]?.usd_24h_change
            }));
          }
          break;
        case 'fiat_rates':
          const fiatData = await fetchJsonWithProxy(API_ENDPOINTS.FIAT_EXCHANGE);
          if (fiatData?.rates) {
             data = Object.keys(fiatData.rates).slice(0, 15).map(currency => ({
                id: currency, name: `USD / ${currency}`, rate: fiatData.rates[currency]
             }));
          }
          break;
        case 'aviation':
          const aviationData = await fetchJsonWithProxy(API_ENDPOINTS.GLOBAL_AVIATION);
          if (aviationData?.states) data = aviationData.states.slice(0, 50); 
          break;
        case 'cyber':
          const cyberData = await fetchRssWithFallback(API_ENDPOINTS.CYBER_THREATS_RSS);
          if (cyberData?.items) data = cyberData.items.slice(0, 15);
          break;
        case 'tech':
          const techData = await fetchRssWithFallback(API_ENDPOINTS.TECH_NEWS_RSS);
          if (techData?.items) data = techData.items.slice(0, 15);
          break;
        case 'infrastructure':
          const infraData = await fetchJsonWithProxy(API_ENDPOINTS.INFRASTRUCTURE);
          if (infraData?.data) {
            data = [{ id: 'ASN-15169', title: `BGP Route: ${infraData.data.name}`, categories: [{title: `AS${infraData.data.asn} / ${infraData.data.country_code}`}], properties: { url: infraData.data.website } }];
          }
          break;
        case 'space':
          const issData = await fetchJsonWithProxy(API_ENDPOINTS.SPACE_ISS);
          const spacexData = await fetchJsonWithProxy(API_ENDPOINTS.SPACEX_LAUNCH);
          let spaceCombined = [];
          if (issData?.iss_position) {
             spaceCombined.push({ id: 'iss', type: 'satellite', title: 'Uluslararası Uzay İstasyonu (ISS)', status: 'Yörüngede Aktif' });
          }
          if (spacexData?.name) {
             spaceCombined.push({ id: 'spacex', type: 'launch', title: `SpaceX Fırlatma: ${spacexData.name}`, date: spacexData.date_utc, status: 'Geri Sayım' });
          }
          data = spaceCombined.length > 0 ? spaceCombined : null;
          break;
        case 'health':
          const healthData = await fetchJsonWithProxy(API_ENDPOINTS.GLOBAL_HEALTH);
          if (Array.isArray(healthData)) {
             data = healthData.slice(0, 20).map(country => ({
                id: country.countryInfo?.iso3 || country.country, title: country.country,
                cases: country.active, critical: country.critical
             }));
          }
          break;
        default:
          data = null;
      }
      
      if (data && Array.isArray(data) && data.length > 0) {
        data = data.map(item => {
           if (typeof item !== 'object') return item;
           const fullText = `${item.title || item.name || ''} ${item.description || ''}`;
           const nlpResult = processTextForOSINT(fullText);
           return { ...item, sentiment: item.sentiment !== undefined ? item.sentiment : nlpResult.sentiment, locationName: item.locationName || nlpResult.matchedLocation };
        });
      } else {
        data = null;
      }
      setDataSources(prev => ({ ...prev, [type]: data }));
    } catch (error) {
      setDataSources(prev => ({ ...prev, [type]: null }));
    } finally {
      setLoadingStates(prev => ({ ...prev, [type]: false }));
    }
  }, [fetchJsonWithProxy, fetchRssWithFallback]);

  useEffect(() => { 
    activeTabs.forEach(tab => loadGridData(tab)); 
  }, [activeTabs, loadGridData]);

  // === SOL ALT PANEL (GLOBAL OSINT) ===
  const fetchGlobalOSINT = useCallback(async () => {
    setOsintLoading(true);
    setOsintError(null);
    let aggregatedData: any[] = [];
    
    // Rastgele 2 denizcilik feed'i alıp global haberlere ekle ki kotaya ve performansa takılmadan karışık veri gelsin.
    const randomNavalFeeds = [...NAVAL_RSS_FEEDS].sort(() => 0.5 - Math.random()).slice(0, 2);
    const endpointsToFetch = [API_ENDPOINTS.GLOBAL_NEWS_RSS, API_ENDPOINTS.ME_NEWS_RSS, API_ENDPOINTS.GDACS_RSS, API_ENDPOINTS.RELIEF_RSS, ...randomNavalFeeds];

    try {
      const uniqueIds = new Set();
      for (const rssUrl of endpointsToFetch) {
        let success = false;
        let proxyIndex = 0;

        while (!success && proxyIndex < PROXY_SERVICES.length) {
          try {
            const proxyUrl = PROXY_SERVICES[proxyIndex](rssUrl);
            const data = await fetchWithBackoff(proxyUrl);
            
            let items: any[] = [];
            if (data && data.status === 'ok' && Array.isArray(data.items)) {
              items = data.items.slice(0, 5); // take top 5 from each feed to not overload
            } else if (data && typeof data === 'string' && data.includes('<rss')) {
               const parser = new DOMParser();
               const xmlDoc = parser.parseFromString(data, "text/xml");
               items = Array.from(xmlDoc.querySelectorAll("item")).slice(0, 5).map(item => ({
                  title: item.querySelector("title")?.textContent || '',
                  pubDate: item.querySelector("pubDate")?.textContent || '',
                  description: item.querySelector("description")?.textContent || '',
                  link: item.querySelector("link")?.textContent || item.querySelector("link")?.getAttribute("href") || ''
               }));
            }

            if (items.length > 0) {
              const enriched = items.map((item, i) => {
                 const fullText = `${item.title} ${item.description || ''}`;
                 const nlpResult = processTextForOSINT(fullText);
                 return {
                    id: item.guid || item.link || `osint-${Date.now()}-${i}`,
                    title: item.title, date: item.pubDate,
                    sentiment: nlpResult.sentiment || 0,
                    coordinates: nlpResult.coords, locationName: nlpResult.matchedLocation,
                    isMilitary: nlpResult.isMilitary
                 };
              }).filter(item => item.coordinates !== null); 

              enriched.forEach(item => {
                 if (!uniqueIds.has(item.id)) {
                    uniqueIds.add(item.id);
                    aggregatedData.push(item);
                 }
              });
              success = true;
            } else { proxyIndex++; }
          } catch (err) { proxyIndex++; }
        }
      }

      if (aggregatedData.length === 0) throw new Error("Uzamsal veri bulunamadı.");
      setNewsData(aggregatedData.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    } catch (err) {
      setOsintError("Veri mevcut değil."); 
    } finally {
      setOsintLoading(false);
    }
  }, [fetchWithBackoff]);

  useEffect(() => {
    fetchGlobalOSINT();
    const interval = setInterval(fetchGlobalOSINT, 300000); 
    return () => clearInterval(interval);
  }, [fetchGlobalOSINT]);

  // === KÜRESEL RİSK SKORU ===
  const globalRiskScore = useMemo(() => {
    let score = 0;
    if (Array.isArray(dataSources['earthquakes'])) score += dataSources['earthquakes'].filter(e => e.properties?.mag > 5).length * 2;
    if (Array.isArray(dataSources['finance'])) score += dataSources['finance'].filter(f => f.change24h < -5).length * 3;
    if (Array.isArray(dataSources['cyber']) && dataSources['cyber'].length > 0) score += 15;
    
    let level = 'NORMAL';
    let color = isDarkMode ? 'text-green-400' : 'text-green-600';
    let bg = isDarkMode ? 'bg-green-900/30 border-green-500/50' : 'bg-green-100 border-green-300';
    if (score > 10 && score <= 25) { level = 'ELEVATED'; color = isDarkMode ? 'text-yellow-400' : 'text-yellow-600'; bg = isDarkMode ? 'bg-yellow-900/30 border-yellow-500/50' : 'bg-yellow-100 border-yellow-300'; }
    if (score > 25) { level = 'CRITICAL'; color = isDarkMode ? 'text-red-400' : 'text-red-600'; bg = isDarkMode ? 'bg-red-900/30 border-red-500/50' : 'bg-red-100 border-red-300'; }
    
    return { score: Math.min(score, 100), level, color, bg };
  }, [dataSources, isDarkMode]);

  // === AI ANALİST SİMÜLASYONU ===
  useEffect(() => {
    let isMounted = true;
    activeTabs.forEach(tabId => {
      if (tabId === 'tactical_map' || tabId === 'radio' || loadingStates[tabId]) return;
      const currentData = dataSources[tabId];
      if (typingRefs.current[tabId]) clearInterval(typingRefs.current[tabId]);
      
      if (!currentData || !Array.isArray(currentData) || currentData.length === 0) {
        setAnalystBriefs(prev => ({...prev, [tabId]: `[GÜVENLİK PROTOKOLÜ] ${tabId.toUpperCase()} düğümüne erişim sağlanamadı. Kurgusal veri üretimi yasaklandı. Veri akışı kesik.`}));
        return;
      }

      const generateBrief = async () => {
        setAnalystBriefs(prev => ({...prev, [tabId]: "AI Ağına Bağlanılıyor..."}));
        const aiResponseText = await fetchWithAiFallbackChain(tabId, currentData);
        
        if (isMounted) {
          setAnalystBriefs(prev => ({...prev, [tabId]: ""}));
          let i = 0;
          typingRefs.current[tabId] = setInterval(() => {
            setAnalystBriefs(prev => ({...prev, [tabId]: prev[tabId] ? prev[tabId] + aiResponseText.charAt(i) : aiResponseText.charAt(0)}));
            i++;
            if (i >= aiResponseText.length && typingRefs.current[tabId]) clearInterval(typingRefs.current[tabId]);
          }, 15);
        }
      };

      generateBrief();
    });

    return () => { 
      isMounted = false; 
      Object.keys(typingRefs.current).forEach(k => clearInterval(typingRefs.current[k])); 
    };
  }, [dataSources, activeTabs, loadingStates, fetchWithAiFallbackChain]);

  // === TEMA SINIFLARI ===
  const themeClasses = {
    mainBg: isDarkMode ? 'bg-[#05050a] text-slate-200' : 'bg-slate-50 text-slate-800',
    panelBg: isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
    headerBg: isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200',
    textMuted: isDarkMode ? 'text-slate-400' : 'text-slate-600',
    textVeryMuted: isDarkMode ? 'text-slate-500' : 'text-slate-400',
    buttonActive: isDarkMode ? 'bg-blue-900/50 border-blue-500 text-blue-200' : 'bg-blue-100 border-blue-400 text-blue-800',
    buttonInactive: isDarkMode ? 'bg-slate-800/50 border-slate-700 text-slate-400 hover:bg-slate-700' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100',
    cardRed: isDarkMode ? 'bg-red-950/20 border-red-900/50 hover:bg-red-950/40' : 'bg-red-50 border-red-200 hover:bg-red-100',
    cardPurple: isDarkMode ? 'bg-purple-950/20 border-purple-900/50' : 'bg-purple-50 border-purple-200',
    tooltip: isDarkMode ? 'bg-slate-900/80 border-slate-700 text-slate-300' : 'bg-white/90 border-slate-200 text-slate-800',
    mapBg: isDarkMode ? 'bg-[#020617]' : 'bg-[#ffffff]',
    radarColor: isDarkMode ? 'rgba(59,130,246,0.3)' : 'rgba(37,99,235,0.2)',
    radarBorder: isDarkMode ? 'border-blue-500/20' : 'border-blue-400/30',
    toggleBtn: isDarkMode ? 'bg-slate-800/90 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-white/90 border-slate-300 text-slate-600 hover:bg-slate-100'
  };

  const regions = [
    { id: 'baltic', name: 'Baltık Denizi (Canlı AIS)', coords: [59.3, 22.0], zoom: 6 },
    { id: 'dardanelles', name: 'Çanakkale Boğazı', coords: [40.15, 26.40], zoom: 11 },
    { id: 'bosphorus', name: 'İstanbul Boğazı', coords: [41.21, 29.11], zoom: 12 },
    { id: 'hormuz', name: 'Strait of Hormuz', coords: [26.6, 56.3], zoom: 9 },
    { id: 'bab_el_mandeb', name: 'Bab el-Mandeb', coords: [12.6, 43.3], zoom: 10 },
    { id: 'gulf_of_mexico', name: 'Gulf of Mexico (Buoys)', coords: [26.0, -90.0], zoom: 6 }
  ];

  const getTabStatusColor = (tabId: string, isSelected: boolean) => {
    if (tabId === 'tactical_map') return isSelected ? 'text-green-400 drop-shadow-[0_0_5px_rgba(74,222,128,0.8)]' : 'text-green-500';
    if (tabId === 'naval_osint') {
       if (osintLoading) return 'text-blue-500 animate-pulse';
       if (osintError || !newsData || newsData.length === 0) return 'text-red-500 drop-shadow-[0_0_5px_rgba(239,68,68,0.8)]';
       return isSelected ? 'text-green-400 drop-shadow-[0_0_5px_rgba(74,222,128,0.8)]' : 'text-green-500';
    }
    if (tabId === 'radio') {
       return isSelected ? 'text-green-400 drop-shadow-[0_0_5px_rgba(74,222,128,0.8)]' : 'text-green-500';
    }
    if (['aviation', 'climate', 'economic', 'satellite'].includes(tabId)) {
       if (loadingStates[tabId]) return 'text-blue-500 animate-pulse';
       if (!dataSources[tabId] || dataSources[tabId].length === 0) return 'text-red-500 drop-shadow-[0_0_5px_rgba(239,68,68,0.8)]';
       return isSelected ? 'text-green-400 drop-shadow-[0_0_5px_rgba(74,222,128,0.8)]' : 'text-green-500';
    }
    return isDarkMode ? 'text-slate-400' : 'text-slate-600';
  };

  return (
    <div className={`flex flex-col h-screen w-full font-sans overflow-hidden transition-colors duration-300 p-3 ${themeClasses.mainBg}`}>
      <style dangerouslySetInnerHTML={{__html: `.radar-sweep { background: conic-gradient(from 0deg, transparent 70%, ${themeClasses.radarColor} 100%); }`}} />

      {/* ÜST BİLGİ ÇUBUĞU - YATAY SEKMELER */}
      <header className={`shrink-0 flex justify-between items-center p-2 rounded-xl border shadow-sm mb-3 relative transition-colors duration-300 gap-2 ${isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="flex flex-1 items-center gap-2 overflow-x-auto custom-scrollbar pb-1">
          {TABS.map(tab => {
             const isSelected = activeTabs.includes(tab.id);
             return (
               <button 
                  key={tab.id}
                  title={tab.label}
                  onClick={() => toggleTab(tab.id)}
                  className={`shrink-0 flex items-center justify-center p-2 rounded-lg border transition-colors ${isSelected ? (isDarkMode ? 'bg-blue-900/40 border-blue-700' : 'bg-blue-50 border-blue-300') : (isDarkMode ? 'bg-slate-900 border-slate-700 hover:bg-slate-800' : 'bg-slate-50 border-slate-200 hover:bg-slate-100')} ${getTabStatusColor(tab.id, isSelected)}`}
               >
                  {tab.icon}
               </button>
             );
          })}
        </div>
        
        <div className="flex items-center gap-3 shrink-0 ml-2">
          <button onClick={() => setIsAnalyzerOpen(true)} title="NLP Analiz"
             className={`flex items-center justify-center p-2 rounded-lg border transition-colors ${isDarkMode ? 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-blue-400' : 'bg-blue-50 border-blue-200 hover:bg-blue-100 text-blue-600 shadow-sm'}`}>
             <TerminalSquare className="w-5 h-5"/>
          </button>
          <button onClick={() => setTheme(prev => prev === 'light' ? 'dark' : 'light')} title="Temayı Değiştir"
             className={`flex items-center justify-center p-2 rounded-lg border transition-colors ${isDarkMode ? 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-yellow-400' : 'bg-white border-slate-200 hover:bg-slate-100 text-blue-500 shadow-sm'}`}>
             {isDarkMode ? <Moon className="w-5 h-5"/> : <Sun className="w-5 h-5"/>}
          </button>
        </div>
      </header>

      {/* OSINT ANALYZER (SLIDE IN PANEL) */}
      <OsintAnalyzer 
        isOpen={isAnalyzerOpen} 
        onClose={() => setIsAnalyzerOpen(false)}
        themeClasses={themeClasses}
      />

      {/* ANA İÇERİK ALANI */}
      <div className="flex flex-1 gap-3 overflow-x-auto overflow-y-hidden custom-scrollbar pb-2 snap-x snap-mandatory">
         {activeTabs.length === 0 ? (
            <div className={`flex flex-col items-center justify-center flex-1 rounded-xl border snap-center ${themeClasses.panelBg}`}>
               <Globe className={`w-16 h-16 mb-4 ${isDarkMode ? 'text-slate-800' : 'text-slate-300'}`} />
               <p className={themeClasses.textMuted}>Lütfen üst menüden izlemek istediğiniz OSINT katmanlarını seçin.</p>
            </div>
         ) : activeTabs.map(tabId => {
            const tabConfig = TABS.find(t => t.id === tabId);
            if (!tabConfig) return null;
            
            const isSingle = activeTabs.length === 1;
            const widthClass = isSingle ? 'w-full min-w-full flex-1' : (tabId === 'tactical_map' ? 'w-[90vw] md:w-[600px] lg:w-[800px] xl:w-[1000px]' : 'w-[85vw] md:w-[450px] lg:w-[500px] xl:w-[600px]');
            
            return (
               <div key={tabId} className={`shrink-0 flex flex-col h-full rounded-xl overflow-auto resize-x min-w-[300px] max-w-full transition-all duration-300 border snap-center ${widthClass} ${themeClasses.panelBg} relative group`}>
                  {/* Sekme Başlığı (Çoklu Panel için opsiyonel, ama güzel bir belirteç) */}
                  {!isSingle && (
                     <div className={`p-2 border-b flex justify-between items-center ${themeClasses.headerBg}`}>
                        <div className="flex items-center gap-2">
                           <div className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>{tabConfig.icon}</div>
                           <span className={`text-[10px] uppercase font-bold tracking-widest ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>{tabConfig.label}</span>
                        </div>
                        <button onClick={() => toggleTab(tabId)} title="Kapat" className={`p-1 flex items-center justify-center opacity-50 hover:opacity-100 transition-opacity ${isDarkMode ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200' : 'text-slate-600 hover:bg-slate-200 hover:text-slate-800'} rounded`}>
                           <X className="w-4 h-4" />
                        </button>
                     </div>
                  )}

                  <div className="flex-1 relative overflow-hidden flex flex-col">
                     {tabId === 'tactical_map' ? (
                        <div className="flex flex-1 relative overflow-hidden bg-transparent">
                          <TacticalMap 
                            theme={theme} 
                            themeClasses={themeClasses} 
                            activeRegion={activeRegion} 
                            liveData={liveData} 
                            pinnedAnomalyIds={pinnedAnomalyIds} 
                            togglePinnedAnomaly={togglePinnedAnomaly}
                            osintEvents={newsData.filter(n => n.coordinates !== null)}
                            regions={regions}
                            setActiveRegion={setActiveRegion}
                          />
                        </div>
                     ) : tabId === 'radio' ? (
                        <SigintRadio theme={theme} themeClasses={themeClasses} />
                     ) : (
                        <GlobalOsint 
                           theme={theme}
                           themeClasses={themeClasses}
                           activeModule={tabId}
                           osintLoading={osintLoading}
                           osintError={osintError}
                           newsData={newsData}
                           dataSources={dataSources}
                           loadingStates={loadingStates}
                           analystBrief={analystBriefs[tabId] || ''}
                           activeAiModel={activeAiModel}
                           loadData={loadGridData} 
                           globalRiskScore={globalRiskScore}
                        />
                     )}
                  </div>
               </div>
            );
         })}
      </div>
    </div>
  );
}

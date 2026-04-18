import { useState, useCallback } from 'react';
import { PROXY_SERVICES } from '../lib/constants';

export const useNetworkManager = () => {
  const [quota, setQuota] = useState({ used: 0, limit: 1000, ratio: 0 });
  const [apiStatus, setApiStatus] = useState('idle'); // idle, fetching, error, retrying
  const [quotaWarning, setQuotaWarning] = useState(false);
  const [activeAiModel, setActiveAiModel] = useState('Bekliyor');
  
  const fetchWithBackoff = useCallback(async (url: string, options: RequestInit = {}, maxRetries = 3, initialDelay = 1000): Promise<any> => {
    let attempt = 0;
    setApiStatus('fetching');

    while (attempt < maxRetries) {
      try {
        const response = await fetch(url, options);
        
        // IETF Quota Handling
        const remaining = response.headers.get("X-RateLimit-Remaining");
        const limitStr = response.headers.get("X-RateLimit-Limit") || "1000";
        if (remaining) {
           const limit = parseInt(limitStr);
           const used = limit - parseInt(remaining);
           const ratio = used / limit;
           setQuota({ used, limit, ratio });
           if (ratio >= 0.8) {
               setQuotaWarning(true);
               console.warn("!!! KRİTİK KOTA UYARISI: %80'e ulaşıldı.");
           }
        }

        // RFC 6585 - Too Many Requests Handling
        if (response.status === 429) {
          const retryAfter = response.headers.get("Retry-After");
          const baseDelay = retryAfter ? parseInt(retryAfter) * 1000 : Math.pow(2, attempt) * initialDelay;
          const jitter = Math.random() * 200; // Thundering Herd önlemi
          const delay = baseDelay + jitter;
          
          setApiStatus('retrying');
          console.warn(`[RFC 6585] 429 Alındı. ${delay.toFixed(0)}ms bekleniyor... (Deneme ${attempt + 1})`);
          await new Promise(res => setTimeout(res, delay));
          attempt++;
          continue;
        }

        if (!response.ok) throw new Error(`HTTP Error ${response.status}`);
        
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
           const data = await response.json();
           if (data && data.contents) {
             try { return typeof data.contents === 'string' ? JSON.parse(data.contents) : data.contents; } 
             catch(e) { return data.contents; }
           }
           setApiStatus('idle');
           return data;
        }
        
        setApiStatus('idle');
        return await response.text();

      } catch (error) {
        if (attempt === maxRetries - 1) {
          setApiStatus('error');
          throw error;
        }
        const delay = Math.pow(2, attempt) * initialDelay + Math.random() * 200;
        setApiStatus('retrying');
        await new Promise(res => setTimeout(res, delay));
        attempt++;
      }
    }
  }, []);

  const fetchJsonWithProxy = useCallback(async (targetUrl: string) => {
    try {
      return await fetchWithBackoff(targetUrl);
    } catch (error) {
      try {
          return await fetchWithBackoff(`https://api.allorigins.win/get?url=${encodeURIComponent(targetUrl)}`);
      } catch (proxyError) {
          throw error; 
      }
    }
  }, [fetchWithBackoff]);

  const fetchRssWithFallback = useCallback(async (rssUrl: string) => {
    let lastError: any;
    try {
      const data = await fetchWithBackoff(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}`);
      if (data && (data.status === 'ok' || data.items)) return data; 
    } catch (error) { lastError = error; }

    try {
      const xmlString = await fetchWithBackoff(`https://api.allorigins.win/get?url=${encodeURIComponent(rssUrl)}`);
      if (typeof xmlString === 'string' && (xmlString.includes('<rss') || xmlString.includes('<feed'))) {
         const parser = new DOMParser();
         const xmlDoc = parser.parseFromString(xmlString, "text/xml");
         const items = Array.from(xmlDoc.querySelectorAll("item, entry")).map(item => ({
            title: item.querySelector("title")?.textContent || '',
            pubDate: item.querySelector("pubDate, updated, published")?.textContent || '',
            link: item.querySelector("link")?.textContent || item.querySelector("link")?.getAttribute("href") || '',
            categories: Array.from(item.querySelectorAll("category")).map(c => ({ title: c.textContent }))
         }));
         return { items };
      }
    } catch(error) { lastError = error; }

    throw lastError || new Error("RSS Kaynaklarına Bağlanılamadı");
  }, [fetchWithBackoff]);

  const fetchWithAiFallbackChain = useCallback(async (moduleName: string, dataPayload: any[]) => {
    const slimData = (dataPayload || []).slice(0, 4).map(item => ({
      title: item.title || item.properties?.title || item.name || (Array.isArray(item) ? item[1] : 'Unknown'),
      val: item.properties?.mag || item.change24h || item.rate || (Array.isArray(item) ? item[7] : null)
    }));

    const systemPrompt = `Sen kıdemli bir taktiksel OSINT analistisin. Verilen JSON formatındaki canlı sinyalleri incele ve durumu özetleyen, kesin ve profesyonel (askeri brifing tarzında) tam 2 cümlelik Türkçe bir analiz üret. Asla kurgusal veri ekleme.`;
    const prompt = `${systemPrompt}\n\n[MODÜL: ${moduleName}]\n[VERİ]\n${JSON.stringify(slimData)}`;

    setActiveAiModel('Pollinations.ai (Keyless)');
    try {
      const pollUrl = `https://text.pollinations.ai/${encodeURIComponent(prompt)}`;
      const pollRes = await fetchWithBackoff(pollUrl, { method: 'GET' });
      if (typeof pollRes === 'string' && pollRes.length > 10) return pollRes.trim();
    } catch (e) { /* Fallback to next */ }

    // Düşük fallback olarak huggingface text generation veya basit bir otonom hata döndürelim
    setActiveAiModel('Otonom Fallback Hatası');
    return "[SİSTEM UYARISI] Tüm keyless yapay zeka sağlayıcıları ile bağlantı koptu veya rate-limit aşıldı. Taktiksel brifing oluşturulamıyor.";
  }, [fetchWithBackoff]);

  return { 
    fetchWithBackoff, 
    fetchJsonWithProxy, 
    fetchRssWithFallback, 
    fetchWithAiFallbackChain, 
    quota, 
    apiStatus, 
    quotaWarning,
    activeAiModel
  };
};

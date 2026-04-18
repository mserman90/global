import { Globe, LineChart, Cpu, Thermometer } from 'lucide-react';
import React from 'react';

export const API_ENDPOINTS = {
  GLOBAL_NEWS_RSS: 'https://feeds.bbci.co.uk/news/world/rss.xml',
  US_NEWS_RSS: 'https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml',
  EU_NEWS_RSS: 'https://feeds.bbci.co.uk/news/world/europe/rss.xml',
  ASIA_NEWS_RSS: 'https://feeds.bbci.co.uk/news/world/asia/rss.xml',
  ME_NEWS_RSS: 'https://feeds.bbci.co.uk/news/world/middle_east/rss.xml',
  GDACS_RSS: 'https://www.gdacs.org/xml/rss.xml',
  RELIEF_RSS: 'https://reliefweb.int/updates/rss.xml',
  CRYPTO_MARKET: 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether,binancecoin,solana,ripple,cardano&vs_currencies=usd&include_24hr_change=true',
  GLOBAL_AVIATION: 'https://opensky-network.org/api/states/all',
  CYBER_THREATS_RSS: 'https://feeds.feedburner.com/TheHackersNews',
  TECH_NEWS_RSS: 'https://techcrunch.com/feeds/tc/',
  INFRASTRUCTURE: 'https://api.bgpview.io/v1/asn/15169',
  SPACE_ISS: 'http://api.open-notify.org/iss-now.json',
  SPACEX_LAUNCH: 'https://api.spacexdata.com/v4/launches/next',
  GLOBAL_HEALTH: 'https://disease.sh/v3/covid-19/countries?sort=cases',
  METEO_ALERTS: 'https://api.open-meteo.com/v1/forecast?latitude=38.96&longitude=35.24&current=temperature_2m,wind_speed_10m&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m',
  FIAT_EXCHANGE: 'https://api.frankfurter.app/latest?from=USD',
  NASA_EONET: 'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=50',
  USGS_EARTHQUAKES: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson'
};

export const NAVAL_RSS_FEEDS = [
  'https://www.maritime-executive.com/article/rss',
  'https://www.navaltoday.com/feed/',
  'https://www.naval-technology.com/feed/',
  'https://www.navytimes.com/arc/outboundfeeds/rss/?outputType=xml',
  'https://news.usni.org/feed',
  'https://www.navalnews.com/feed',
  'https://www.defensenews.com/arc/outboundfeeds/rss/?outputType=xml',
  'https://www.denizticaretgazetesi.org/rss'
];

export const PROXY_SERVICES = [
  (url: string) => `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(url)}`,
  (url: string) => `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`
];

export const GEO_DICTIONARY: Record<string, [number, number]> = {
  "gaza": [34.466, 31.5], "israel": [34.85, 31.04], "palestine": [35.23, 31.95],
  "ukraine": [31.16, 48.37], "russia": [37.61, 55.75], "moscow": [37.61, 55.75], "kyiv": [30.52, 50.45],
  "taiwan": [120.96, 23.69], "china": [116.4, 39.9], "beijing": [116.4, 39.9],
  "usa": [-95.71, 37.09], "washington": [-77.03, 38.89], "new york": [-74.0, 40.71],
  "iran": [53.68, 32.42], "tehran": [51.38, 35.68], "syria": [38.99, 34.8],
  "yemen": [15.55, 48.51], "lebanon": [35.86, 33.85], "iraq": [33.22, 43.67],
  "uk": [-0.12, 51.5], "london": [-0.12, 51.5], "france": [2.35, 48.85], "paris": [2.35, 48.85],
  "germany": [13.4, 52.52], "berlin": [13.4, 52.52], "japan": [139.69, 35.68], "tokyo": [139.69, 35.68],
  "south korea": [127.97, 35.9], "seoul": [126.97, 37.56], "north korea": [127.51, 40.33],
  "india": [78.96, 20.59], "delhi": [77.2, 28.61], "pakistan": [69.34, 30.37],
  "turkey": [35.24, 38.96], "istanbul": [28.97, 41.0], "ankara": [32.85, 39.93],
  // Denizcilik ve Taktik Lokasyonlar
  "black sea": [43.0, 35.0], "karadeniz": [43.2, 34.8],
  "mediterranean": [35.0, 18.0], "akdeniz": [35.1, 18.5],
  "baltic sea": [57.0, 20.0], "baltık": [57.1, 20.2],
  "red sea": [20.0, 38.0], "kızıldeniz": [20.1, 38.2],
  "aegean sea": [39.0, 25.0], "ege": [38.5, 25.5],
  "persian gulf": [26.0, 52.0], "basra": [26.1, 51.8],
  "south china sea": [12.0, 113.0], "gulf of aden": [12.0, 48.0],
  "indian ocean": [-10.0, 70.0], "pacific ocean": [0.0, -140.0],
  "atlantic ocean": [0.0, -30.0], "dardanelles": [40.15, 26.40], "çanakkale": [40.15, 26.40]
};

export const SENTIMENT_LEXICON = {
  negative: ["war", "attack", "dead", "killed", "crash", "crisis", "warning", "threat", "strike", "missile", "earthquake", "flood", "disaster", "tension", "sanction", "clash", "violence", "protest", "terror", "bomb", "casualty", "emergency"],
  positive: ["peace", "deal", "growth", "success", "recovery", "alliance", "breakthrough", "cure", "award", "celebration", "agreement", "summit", "rescue", "aid", "funding", "diplomacy", "treaty"]
};

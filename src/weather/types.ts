export interface WeatherConfig {
  apiHost?: string;
  developerId?: string;
  projectId: string;
  credentialId: string;
  privateKeyPath: string;
  fontPath?: string;
  location?: {
    query: string;
    adm?: string;
    range?: string;
    nameOverride?: string;
  };
}

export interface QWeatherLocation {
  id: string;
  name: string;
  lat: string;
  lon: string;
  adm1?: string;
  adm2?: string;
  country?: string;
  tz?: string;
}

export interface QWeatherNow {
  obsTime: string;
  temp: string;
  feelsLike: string;
  icon: string;
  text: string;
  windDir: string;
  windScale: string;
  windSpeed: string;
  humidity: string;
  precip: string;
  pressure: string;
  vis: string;
  cloud?: string;
  dew?: string;
}

export interface QWeatherDaily {
  fxDate: string;
  sunrise?: string;
  sunset?: string;
  tempMax: string;
  tempMin: string;
  iconDay: string;
  textDay: string;
  iconNight: string;
  textNight: string;
  windDirDay: string;
  windScaleDay: string;
  windSpeedDay: string;
  humidity: string;
  precip: string;
  pressure: string;
  vis: string;
  uvIndex?: string;
}

export interface QWeatherHourly {
  fxTime: string;
  temp: string;
  icon: string;
  text: string;
  windDir: string;
  windScale: string;
  windSpeed: string;
  humidity: string;
  pop?: string;
  precip: string;
  pressure: string;
  cloud?: string;
  dew?: string;
}

export interface QWeatherHistoricalDaily {
  date: string;
  tempMax: string;
  tempMin: string;
  humidity: string;
  precip: string;
  pressure: string;
}

export interface QWeatherHistoricalHourly {
  time: string;
  temp: string;
  icon: string;
  text: string;
  precip: string;
  windDir: string;
  windScale: string;
  windSpeed: string;
  humidity: string;
  pressure: string;
}

export interface QWeatherMinutely {
  summary: string;
  minutely: Array<{
    fxTime: string;
    precip: string;
    type: string;
  }>;
}

export interface QWeatherAlert {
  id: string;
  senderName?: string;
  issuedTime: string;
  severity?: string | null;
  icon?: string;
  headline: string;
  description: string;
  instruction?: string;
}

export interface WeatherBundle {
  source: "mock" | "live";
  resolvedLocation: QWeatherLocation;
  now: QWeatherNow;
  daily: QWeatherDaily[];
  hourly: QWeatherHourly[];
  historicalDaily: QWeatherHistoricalDaily;
  historicalHourly: QWeatherHistoricalHourly[];
  minutely?: QWeatherMinutely;
  alerts: QWeatherAlert[];
  alertAttributions?: string[];
}

export interface WeatherInsight {
  kind: "alert" | "rain-soon" | "rain-today" | "warming" | "cooling" | "stable";
  headlineZh: string;
  headlineEn: string;
  summaryZh: string;
  summaryEn: string;
  bulletsZh: string[];
  bulletsEn: string[];
  metrics: {
    nowTemp: number;
    feelsLike: number;
    todayMax: number;
    todayMin: number;
    yesterdayMax: number;
    yesterdayMin: number;
    deltaMaxVsYesterday: number;
    deltaMinVsYesterday: number;
    deltaNowVsYesterdayHour?: number;
    maxHourlyPop: number;
    totalPrecipToday: number;
    observedPrecipLastHour: number;
  };
}

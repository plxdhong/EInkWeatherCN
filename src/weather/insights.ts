import type {
  QWeatherHistoricalHourly,
  QWeatherHourly,
  WeatherBundle,
  WeatherInsight,
} from "./types";

const conditionZhMap: Record<string, string> = {
  Sunny: "晴",
  Clear: "晴",
  Cloudy: "多云",
  Overcast: "阴",
  "Light rain": "小雨",
  "Moderate rain": "中雨",
  Rain: "雨",
  Shower: "阵雨",
  Thunderstorm: "雷阵雨",
  Snow: "雪",
  Fog: "雾",
};

function toNumber(value: string | undefined): number {
  return Number.parseFloat(value ?? "0");
}

function toZhCondition(text: string): string {
  return conditionZhMap[text] ?? text;
}

function findClosestHistoricalHour(nowTime: string, historical: QWeatherHistoricalHourly[]): QWeatherHistoricalHourly | undefined {
  const targetHour = new Date(nowTime).getHours();
  return historical.find((entry) => new Date(entry.time.replace(" ", "T")).getHours() === targetHour) ?? historical[0];
}

function maxHourlyPop(hourly: QWeatherHourly[]): number {
  return hourly.reduce((max, entry) => Math.max(max, toNumber(entry.pop)), 0);
}

function earliestRainMinutes(hourly: QWeatherHourly[], baseTime: Date): number | undefined {
  const now = baseTime.getTime();
  for (const item of hourly) {
    if (toNumber(item.pop) >= 40 || toNumber(item.precip) > 0) {
      return Math.max(0, Math.round((new Date(item.fxTime).getTime() - now) / 60000));
    }
  }
  return undefined;
}

function rainSoonFromMinutely(bundle: WeatherBundle, baseTime: Date): number | undefined {
  if (!bundle.minutely?.minutely?.length) {
    return undefined;
  }
  const now = baseTime.getTime();
  for (const item of bundle.minutely.minutely) {
    if (toNumber(item.precip) > 0) {
      return Math.max(0, Math.round((new Date(item.fxTime).getTime() - now) / 60000));
    }
  }
  return undefined;
}

export function buildWeatherInsight(bundle: WeatherBundle): WeatherInsight {
  const today = bundle.daily[0];
  const historicalHour = findClosestHistoricalHour(bundle.now.obsTime, bundle.historicalHourly);
  const baseTime = new Date(bundle.now.obsTime);

  const nowTemp = toNumber(bundle.now.temp);
  const feelsLike = toNumber(bundle.now.feelsLike);
  const todayMax = toNumber(today.tempMax);
  const todayMin = toNumber(today.tempMin);
  const yesterdayMax = toNumber(bundle.historicalDaily.tempMax);
  const yesterdayMin = toNumber(bundle.historicalDaily.tempMin);
  const deltaMaxVsYesterday = todayMax - yesterdayMax;
  const deltaMinVsYesterday = todayMin - yesterdayMin;
  const deltaNowVsYesterdayHour = historicalHour ? nowTemp - toNumber(historicalHour.temp) : undefined;
  const totalPrecipToday = toNumber(today.precip);
  const observedPrecipLastHour = toNumber(bundle.now.precip);
  const hourlyPop = maxHourlyPop(bundle.hourly);
  const minutelyRainIn = rainSoonFromMinutely(bundle, baseTime);
  const hourlyRainIn = earliestRainMinutes(bundle.hourly, baseTime);
  const rainInMinutes = minutelyRainIn ?? hourlyRainIn;
  const rainSoon = rainInMinutes !== undefined && rainInMinutes <= 120;
  const willRainToday = hourlyPop >= 40 || totalPrecipToday > 0.1 || observedPrecipLastHour > 0;
  const hasAlert = bundle.alerts.length > 0;
  const warming = deltaMaxVsYesterday >= 3;
  const cooling = deltaMaxVsYesterday <= -3;

  let kind: WeatherInsight["kind"] = "stable";
  let headlineZh = "今天天气平稳";
  let headlineEn = "STABLE TODAY";

  if (hasAlert) {
    kind = "alert";
    headlineZh = "今天有天气预警";
    headlineEn = "WEATHER ALERT";
  } else if (rainSoon) {
    kind = "rain-soon";
    headlineZh = `短时间内可能下雨`;
    headlineEn = "RAIN SOON";
  } else if (willRainToday) {
    kind = "rain-today";
    headlineZh = "今天有雨，记得带伞";
    headlineEn = "RAIN TODAY";
  } else if (warming) {
    kind = "warming";
    headlineZh = "今天明显升温";
    headlineEn = "WARMER TODAY";
  } else if (cooling) {
    kind = "cooling";
    headlineZh = "今天明显降温";
    headlineEn = "COOLER TODAY";
  }

  const trendWordZh =
    deltaMaxVsYesterday >= 2 ? `最高温比昨天高 ${deltaMaxVsYesterday}°C` : deltaMaxVsYesterday <= -2 ? `最高温比昨天低 ${Math.abs(deltaMaxVsYesterday)}°C` : "最高温和昨天接近";
  const currentCompareZh =
    deltaNowVsYesterdayHour === undefined
      ? "没有同小时历史对比"
      : deltaNowVsYesterdayHour >= 2
        ? `此刻比昨天同一时间暖 ${deltaNowVsYesterdayHour}°C`
        : deltaNowVsYesterdayHour <= -2
          ? `此刻比昨天同一时间冷 ${Math.abs(deltaNowVsYesterdayHour)}°C`
          : "此刻体感和昨天同一时间接近";

  const rainLineZh = hasAlert
    ? bundle.alerts[0].headline
    : rainSoon
      ? bundle.minutely?.summary || `${rainInMinutes}分钟内可能开始下雨`
      : willRainToday
        ? `今天降水概率最高约 ${hourlyPop}%`
        : "今天降雨信号不强";

  const summaryZh = `今天${toZhCondition(bundle.now.text)}，当前 ${nowTemp}°C，体感 ${feelsLike}°C，最高 ${todayMax}°C，最低 ${todayMin}°C。${trendWordZh}。`;
  const summaryEn = `NOW ${bundle.now.text.toUpperCase()} ${nowTemp}C FEELS ${feelsLike}C. HIGH ${todayMax} LOW ${todayMin}.`;

  const bulletsZh = [rainLineZh, trendWordZh, currentCompareZh];

  if (bundle.alerts[0]?.description) {
    bulletsZh.push(bundle.alerts[0].description);
  }

  const bulletsEn = [
    hasAlert
      ? "ALERT ACTIVE"
      : rainSoon
        ? `RAIN IN ABOUT ${rainInMinutes} MIN`
        : willRainToday
          ? `RAIN CHANCE UP TO ${hourlyPop}%`
          : "LOW RAIN RISK",
    deltaMaxVsYesterday > 0 ? `HIGH +${deltaMaxVsYesterday}C VS YDAY` : `HIGH ${deltaMaxVsYesterday}C VS YDAY`,
    deltaNowVsYesterdayHour === undefined
      ? "NO HOURLY HISTORY"
      : deltaNowVsYesterdayHour > 0
        ? `NOW +${deltaNowVsYesterdayHour}C VS YDAY`
        : `NOW ${deltaNowVsYesterdayHour}C VS YDAY`,
  ];

  return {
    kind,
    headlineZh,
    headlineEn,
    summaryZh,
    summaryEn,
    bulletsZh,
    bulletsEn,
    metrics: {
      nowTemp,
      feelsLike,
      todayMax,
      todayMin,
      yesterdayMax,
      yesterdayMin,
      deltaMaxVsYesterday,
      deltaMinVsYesterday,
      deltaNowVsYesterdayHour,
      maxHourlyPop: hourlyPop,
      totalPrecipToday,
      observedPrecipLastHour,
    },
  };
}

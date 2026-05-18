import { DISPLAY_HEIGHT, DISPLAY_WIDTH } from "../render/colors";
import type { QWeatherDaily, QWeatherHourly, WeatherBundle, WeatherInsight } from "./types";

export type WeatherPageMode = "morning" | "evening";
export type WeatherPageModeRequest = WeatherPageMode | "auto";

const theme = {
  paper: "#fbfaf3",
  panel: "#fffdf8",
  panelSoft: "#f6f0e5",
  ink: "#111318",
  muted: "#525a63",
  line: "#9aa3ad",
  faintLine: "#d8d1c4",
  blue: "#245d92",
  blueDark: "#173a61",
  blueSoft: "#dce9f5",
  red: "#c82d2d",
  redSoft: "#f5ded9",
  gold: "#d99a21",
  goldSoft: "#faedc6",
  green: "#43864f",
  greenSoft: "#e2f0df",
  orange: "#de8d26",
  cloud: "#d5dde5",
  cloudDark: "#748191",
  gray: "#777d85",
} as const;

interface AdviceCard {
  icon: "thermo" | "rain" | "wind" | "clothes" | "leaf" | "road" | "alert";
  title: string;
  value: string;
  pill: string;
  accent: string;
  tint: string;
}

interface PeriodForecast {
  label: string;
  range: string;
  text: string;
  temp: string;
}

interface PageModel {
  mode: WeatherPageMode;
  title: string;
  subtitle: string;
  targetLabel: string;
  focusTitle: string;
  compareLabel: string;
  periodTitle: string;
  target: QWeatherDaily;
  baseTempMin: number;
  baseTempMax: number;
  baseText: string;
  targetText: string;
  footer: string;
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function zhConditionText(text: string | undefined): string {
  if (!text) {
    return "多云";
  }

  const map: Record<string, string> = {
    Sunny: "晴",
    Clear: "晴",
    Cloudy: "多云",
    Overcast: "阴",
    Fog: "雾",
    Haze: "霾",
    Mist: "薄雾",
    "Light rain": "小雨",
    "Moderate rain": "中雨",
    "Heavy rain": "大雨",
    "Extreme rain": "暴雨",
    Rain: "雨",
    Shower: "阵雨",
    Thunderstorm: "雷阵雨",
    Snow: "雪",
    "North East": "东北风",
    "North West": "西北风",
    "South East": "东南风",
    "South West": "西南风",
    North: "北风",
    South: "南风",
    East: "东风",
    West: "西风",
  };

  return map[text] ?? text;
}

function conditionFamily(text: string): "sunny" | "partly" | "cloudy" | "rain" | "storm" | "snow" | "fog" {
  const value = text.toLowerCase();
  if (/雷|thunder|storm/.test(value)) {
    return "storm";
  }
  if (/雪|snow|sleet|hail/.test(value)) {
    return "snow";
  }
  if (/雨|rain|drizzle|shower/.test(value)) {
    return "rain";
  }
  if (/雾|霾|fog|mist|haze/.test(value)) {
    return "fog";
  }
  if (/多云|partly/.test(value)) {
    return "partly";
  }
  if (/阴|cloud|overcast/.test(value)) {
    return "cloudy";
  }
  return "sunny";
}

function toNumber(value: string | undefined): number {
  const parsed = Number.parseFloat(value ?? "");
  return Number.isFinite(parsed) ? parsed : 0;
}

function roundNumber(value: number): number {
  return Math.round(value);
}

function maxWindScale(scale: string | undefined): number {
  const matches = (scale ?? "").match(/\d+/g);
  if (!matches?.length) {
    return 0;
  }
  return Math.max(...matches.map((item) => Number.parseInt(item, 10)));
}

function compactText(text: string, maxChars: number): string {
  return text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text;
}

function formatTime(obsTime: string): string {
  const date = new Date(obsTime);
  return new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Shanghai",
  }).format(date);
}

function formatDateParts(obsTime: string): { weekday: string; date: string } {
  const date = new Date(obsTime);
  return {
    weekday: new Intl.DateTimeFormat("zh-CN", { weekday: "long", timeZone: "Asia/Shanghai" }).format(date),
    date: `${date.getMonth() + 1}月${date.getDate()}日`,
  };
}

function formatFxDate(dateText: string): string {
  const date = new Date(`${dateText}T12:00:00+08:00`);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

function dailyConditionText(day: QWeatherDaily): string {
  const dayText = zhConditionText(day.textDay);
  const nightText = zhConditionText(day.textNight);
  return dayText === nightText ? dayText : `${dayText}转${nightText}`;
}

function locationLabel(bundle: WeatherBundle): string {
  const { resolvedLocation } = bundle;
  if (resolvedLocation.name.includes("深圳") || resolvedLocation.name.includes("龙岗")) {
    return resolvedLocation.name.includes("龙岗") ? "深圳龙岗" : resolvedLocation.name;
  }
  if (resolvedLocation.adm2?.includes("深圳") && resolvedLocation.name.includes("龙岗")) {
    return "深圳龙岗";
  }
  return resolvedLocation.adm2 ? `${resolvedLocation.adm2}${resolvedLocation.name}` : resolvedLocation.name;
}

export function resolveWeatherPageMode(
  bundle: WeatherBundle,
  requestedMode: WeatherPageModeRequest = "auto",
): WeatherPageMode {
  if (requestedMode !== "auto") {
    return requestedMode;
  }

  const hour = new Date(bundle.now.obsTime).getHours();
  return hour >= 17 || hour < 5 ? "evening" : "morning";
}

function targetHours(bundle: WeatherBundle, fxDate: string): QWeatherHourly[] {
  return bundle.hourly.filter((hour) => hour.fxTime.slice(0, 10) === fxDate);
}

function rainRisk(bundle: WeatherBundle, target: QWeatherDaily): { hasRain: boolean; maxPop: number; precip: number } {
  const hours = targetHours(bundle, target.fxDate);
  const maxPop = hours.reduce((max, hour) => Math.max(max, toNumber(hour.pop)), 0);
  const hourlyPrecip = hours.reduce((total, hour) => total + toNumber(hour.precip), 0);
  const precip = Math.max(toNumber(target.precip), hourlyPrecip);
  const hasRain = precip > 0.2 || maxPop >= 45 || /雨|rain|shower|storm|雷/.test(`${target.textDay}${target.textNight}`);
  return { hasRain, maxPop, precip };
}

function pickPeriodForecast(bundle: WeatherBundle, target: QWeatherDaily, startHour: number, endHour: number): PeriodForecast {
  const midpoint = (startHour + endHour) / 2;
  const hours = targetHours(bundle, target.fxDate)
    .map((hour) => ({ hour, date: new Date(hour.fxTime) }))
    .filter(({ date }) => {
      const hour = date.getHours();
      return hour >= startHour && hour <= endHour;
    })
    .sort((a, b) => Math.abs(a.date.getHours() - midpoint) - Math.abs(b.date.getHours() - midpoint));

  const picked = hours[0]?.hour;
  return {
    label: "",
    range: `${startHour.toString().padStart(2, "0")}-${endHour.toString().padStart(2, "0")}时`,
    text: zhConditionText(picked?.text ?? target.textDay),
    temp: `${roundNumber(toNumber(picked?.temp ?? target.tempMax))}°C`,
  };
}

function buildPeriods(bundle: WeatherBundle, target: QWeatherDaily): PeriodForecast[] {
  const periods: Array<[string, number, number]> = [
    ["早晨", 6, 9],
    ["中午", 12, 14],
    ["下午", 15, 17],
    ["晚上", 19, 22],
  ];

  return periods.map(([label, start, end]) => ({
    ...pickPeriodForecast(bundle, target, start, end),
    label,
  }));
}

function buildPageModel(
  bundle: WeatherBundle,
  mode: WeatherPageMode,
  insight: WeatherInsight,
  requestedMode: WeatherPageModeRequest,
): PageModel {
  const today = bundle.daily[0];
  const tomorrow = bundle.daily[1] ?? today;

  if (mode === "evening") {
    const afterMidnight = requestedMode === "auto" && new Date(bundle.now.obsTime).getHours() < 5;
    const target = afterMidnight ? today : tomorrow;
    const targetLabel = afterMidnight ? "今天" : "明天";
    const baseTempMin = afterMidnight ? toNumber(bundle.historicalDaily.tempMin) : toNumber(today.tempMin);
    const baseTempMax = afterMidnight ? toNumber(bundle.historicalDaily.tempMax) : toNumber(today.tempMax);
    const baseText = afterMidnight ? zhConditionText(bundle.historicalHourly[0]?.text ?? "多云") : dailyConditionText(today);
    const targetText = dailyConditionText(target);

    return {
      mode,
      title: "睡前天气提醒",
      subtitle: `${locationLabel(bundle)} · ${afterMidnight ? "醒来从容出行" : "明天从容出行"}`,
      targetLabel,
      focusTitle: afterMidnight ? "今日出行重点" : "明日出行重点",
      compareLabel: afterMidnight ? "昨天 vs 今天" : "今天 vs 明天",
      periodTitle: afterMidnight ? "今日时段预报" : "明日时段预报",
      target,
      baseTempMin,
      baseTempMax,
      baseText,
      targetText,
      footer: buildFooterTip("evening", bundle, target, insight, targetLabel),
    };
  }

  return {
    mode,
    title: "早安天气提醒",
    subtitle: `${locationLabel(bundle)} · 早间一览，出门从容`,
    targetLabel: "今天",
    focusTitle: "今日与昨日主要变化",
    compareLabel: "昨天 vs 今天",
    periodTitle: "今日时段预报",
    target: today,
    baseTempMin: toNumber(bundle.historicalDaily.tempMin),
    baseTempMax: toNumber(bundle.historicalDaily.tempMax),
    baseText: zhConditionText(bundle.historicalHourly[0]?.text ?? "多云"),
    targetText: dailyConditionText(today),
    footer: buildFooterTip("morning", bundle, today, insight, "今天"),
  };
}

function buildAdviceCards(bundle: WeatherBundle, page: PageModel): AdviceCard[] {
  const targetMin = toNumber(page.target.tempMin);
  const targetMax = toNumber(page.target.tempMax);
  const averageDelta = roundNumber((targetMin + targetMax - page.baseTempMin - page.baseTempMax) / 2);
  const rain = rainRisk(bundle, page.target);
  const windScale = page.target.windScaleDay || bundle.now.windScale;
  const windLevel = maxWindScale(windScale);
  const uv = toNumber(page.target.uvIndex);

  const tempCard: AdviceCard =
    averageDelta >= 3
      ? {
          icon: "thermo",
          title: "升温",
          value: `${averageDelta}°C`,
          pill: page.mode === "morning" ? "较昨日更暖" : "明天更热",
          accent: theme.red,
          tint: theme.redSoft,
        }
      : averageDelta <= -3
        ? {
            icon: "thermo",
            title: "降温",
            value: `${Math.abs(averageDelta)}°C`,
            pill: page.mode === "morning" ? "较昨日偏凉" : "明天转凉",
            accent: theme.blue,
            tint: theme.blueSoft,
          }
        : {
            icon: "thermo",
            title: "温度",
            value: `${targetMin}-${targetMax}°`,
            pill: "变化不大",
            accent: theme.green,
            tint: theme.greenSoft,
          };

  const rainCard: AdviceCard = rain.hasRain
    ? {
        icon: "rain",
        title: "有雨",
        value: rain.maxPop >= 45 ? `${roundNumber(rain.maxPop)}%` : "带伞",
        pill: rain.precip >= 5 ? "雨量明显" : "出门备伞",
        accent: theme.blue,
        tint: theme.blueSoft,
      }
    : {
        icon: uv >= 6 ? "leaf" : "rain",
        title: uv >= 6 ? "防晒" : "少雨",
        value: uv >= 6 ? `UV ${uv}` : "安心",
        pill: uv >= 6 ? "补水防晒" : "适合出行",
        accent: uv >= 6 ? theme.gold : theme.green,
        tint: uv >= 6 ? theme.goldSoft : theme.greenSoft,
      };

  const windCard: AdviceCard = {
    icon: "wind",
    title: windLevel >= 4 ? "风力增强" : "风力平稳",
    value: `${windScale || "2"}级`,
    pill: zhConditionText(page.target.windDirDay || bundle.now.windDir),
    accent: theme.blue,
    tint: theme.blueSoft,
  };

  const travelCard: AdviceCard = rain.hasRain
    ? {
        icon: "road",
        title: "出行",
        value: "湿滑",
        pill: "慢行",
        accent: theme.orange,
        tint: theme.goldSoft,
      }
    : targetMin <= 20
      ? {
          icon: "clothes",
          title: "穿衣",
          value: "薄外套",
          pill: "早晚微凉",
          accent: theme.gold,
          tint: theme.goldSoft,
        }
      : {
          icon: "leaf",
          title: "空气",
          value: "舒适",
          pill: "开窗通风",
          accent: theme.green,
          tint: theme.greenSoft,
        };

  const alertCard: AdviceCard = {
    icon: "alert",
    title: "预警",
    value: "留意",
    pill: "最新",
    accent: theme.red,
    tint: theme.redSoft,
  };

  return [tempCard, rainCard, windCard, bundle.alerts.length > 0 ? alertCard : travelCard];
}

function buildFooterTip(
  mode: WeatherPageMode,
  bundle: WeatherBundle,
  target: QWeatherDaily,
  insight: WeatherInsight,
  targetLabel?: string,
): string {
  const rain = rainRisk(bundle, target);
  const targetMin = toNumber(target.tempMin);
  const targetMax = toNumber(target.tempMax);
  const windLevel = maxWindScale(target.windScaleDay);
  const prefix = targetLabel ?? (mode === "evening" ? "明天" : "今天");

  if (bundle.alerts.length > 0) {
    return `${prefix}有天气预警，出门前再看一眼最新提醒，预留通勤时间。`;
  }
  if (rain.hasRain) {
    return `${prefix}有雨，记得带伞；路面湿滑，通勤尽量慢一点。`;
  }
  if (targetMax >= 30) {
    return `${prefix}偏热，注意防晒补水，午后减少长时间暴晒。`;
  }
  if (targetMin <= 18) {
    return `${prefix}早晚偏凉，薄外套会很有用，别让空调房偷袭。`;
  }
  if (windLevel >= 4) {
    return `${prefix}风力偏大，轻薄外套和固定好随身物品更稳妥。`;
  }
  void insight;
  return `${prefix}天气总体平稳，温度 ${targetMin}~${targetMax}°C，适合按计划出行。`;
}

function drawCloud(cx: number, cy: number, width: number, fill = theme.cloud, stroke = theme.blueDark, strokeWidth = 2): string {
  const h = width * 0.42;
  return `
    <g fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round">
      <circle cx="${cx - width * 0.2}" cy="${cy + h * 0.06}" r="${width * 0.17}"/>
      <circle cx="${cx}" cy="${cy - h * 0.08}" r="${width * 0.23}"/>
      <circle cx="${cx + width * 0.23}" cy="${cy + h * 0.08}" r="${width * 0.16}"/>
      <rect x="${cx - width * 0.36}" y="${cy}" width="${width * 0.72}" height="${h * 0.42}" rx="${h * 0.2}"/>
    </g>
  `.trim();
}

function drawWeatherIcon(text: string, x: number, y: number, size: number, compact = false): string {
  const family = conditionFamily(text);
  const stroke = compact ? 2 : 3;
  const rainStroke = compact ? 3 : 5;

  if (family === "sunny") {
    const cx = x + size / 2;
    const cy = y + size / 2;
    return `
      <g stroke="${theme.gold}" stroke-width="${stroke + 1}" stroke-linecap="round">
        <line x1="${cx}" y1="${y + size * 0.05}" x2="${cx}" y2="${y + size * 0.2}"/>
        <line x1="${cx}" y1="${y + size * 0.8}" x2="${cx}" y2="${y + size * 0.95}"/>
        <line x1="${x + size * 0.05}" y1="${cy}" x2="${x + size * 0.2}" y2="${cy}"/>
        <line x1="${x + size * 0.8}" y1="${cy}" x2="${x + size * 0.95}" y2="${cy}"/>
        <line x1="${x + size * 0.17}" y1="${y + size * 0.17}" x2="${x + size * 0.27}" y2="${y + size * 0.27}"/>
        <line x1="${x + size * 0.83}" y1="${y + size * 0.17}" x2="${x + size * 0.73}" y2="${y + size * 0.27}"/>
      </g>
      <circle cx="${cx}" cy="${cy}" r="${size * 0.25}" fill="${theme.gold}" stroke="${theme.orange}" stroke-width="${stroke}"/>
    `.trim();
  }

  if (family === "partly") {
    return `
      <g>
        <circle cx="${x + size * 0.58}" cy="${y + size * 0.34}" r="${size * 0.21}" fill="${theme.gold}" stroke="${theme.orange}" stroke-width="${stroke}"/>
        ${drawCloud(x + size * 0.44, y + size * 0.55, size * 0.72, "#edf2f6", theme.blueDark, stroke)}
      </g>
    `.trim();
  }

  if (family === "rain" || family === "storm") {
    return `
      <g>
        ${drawCloud(x + size * 0.5, y + size * 0.38, size * 0.78, "#aac2d8", theme.blueDark, stroke)}
        <line x1="${x + size * 0.33}" y1="${y + size * 0.68}" x2="${x + size * 0.28}" y2="${y + size * 0.86}" stroke="${theme.blue}" stroke-width="${rainStroke}" stroke-linecap="round"/>
        <line x1="${x + size * 0.52}" y1="${y + size * 0.71}" x2="${x + size * 0.47}" y2="${y + size * 0.9}" stroke="${theme.blue}" stroke-width="${rainStroke}" stroke-linecap="round"/>
        <line x1="${x + size * 0.7}" y1="${y + size * 0.68}" x2="${x + size * 0.65}" y2="${y + size * 0.86}" stroke="${theme.blue}" stroke-width="${rainStroke}" stroke-linecap="round"/>
      </g>
    `.trim();
  }

  if (family === "fog") {
    return `
      <g>
        ${drawCloud(x + size * 0.5, y + size * 0.38, size * 0.72, theme.cloud, theme.gray, stroke)}
        <line x1="${x + size * 0.18}" y1="${y + size * 0.72}" x2="${x + size * 0.82}" y2="${y + size * 0.72}" stroke="${theme.gray}" stroke-width="${rainStroke}" stroke-linecap="round"/>
        <line x1="${x + size * 0.28}" y1="${y + size * 0.86}" x2="${x + size * 0.72}" y2="${y + size * 0.86}" stroke="${theme.gray}" stroke-width="${rainStroke}" stroke-linecap="round"/>
      </g>
    `.trim();
  }

  return drawCloud(x + size * 0.5, y + size * 0.48, size * 0.82, family === "cloudy" ? theme.cloud : "#eef3f7", theme.blueDark, stroke);
}

function drawModeIcon(mode: WeatherPageMode): string {
  if (mode === "evening") {
    return `
      <rect x="18" y="18" width="62" height="62" rx="10" fill="${theme.blueDark}"/>
      <path d="M55 28a22 22 0 1 0 16 35 21 21 0 1 1-16-35Z" fill="#f5e7a4"/>
      <circle cx="60" cy="34" r="4" fill="#f5e7a4"/>
      <circle cx="68" cy="46" r="3" fill="#f5e7a4"/>
    `.trim();
  }

  return `
    <rect x="18" y="18" width="62" height="62" rx="10" fill="${theme.blueDark}"/>
    <g stroke="${theme.gold}" stroke-width="4" stroke-linecap="round">
      <line x1="49" y1="27" x2="49" y2="35"/>
      <line x1="49" y1="63" x2="49" y2="71"/>
      <line x1="27" y1="49" x2="35" y2="49"/>
      <line x1="63" y1="49" x2="71" y2="49"/>
    </g>
    <circle cx="49" cy="49" r="15" fill="${theme.gold}"/>
  `.trim();
}

function drawHeaderScene(mode: WeatherPageMode): string {
  const sky = mode === "evening" ? theme.blueSoft : theme.goldSoft;
  const orb = mode === "evening" ? theme.blueDark : theme.gold;
  const houseY = 42;

  return `
    <g>
      <ellipse cx="697" cy="72" rx="83" ry="20" fill="${theme.greenSoft}"/>
      <circle cx="662" cy="52" r="18" fill="${sky}"/>
      <circle cx="${mode === "evening" ? 636 : 646}" cy="${mode === "evening" ? 31 : 41}" r="16" fill="${orb}" opacity="0.8"/>
      <path d="M694 ${houseY}l31-27 31 27v34h-62Z" fill="#f5ead1" stroke="${theme.blueDark}" stroke-width="2"/>
      <path d="M688 ${houseY}l37-31 37 31" fill="none" stroke="${theme.blueDark}" stroke-width="5" stroke-linejoin="round"/>
      <rect x="717" y="55" width="13" height="21" fill="${theme.blue}" stroke="${theme.blueDark}" stroke-width="2"/>
      <rect x="700" y="49" width="12" height="12" fill="${theme.goldSoft}" stroke="${theme.blueDark}" stroke-width="2"/>
      <rect x="738" y="49" width="12" height="12" fill="${theme.goldSoft}" stroke="${theme.blueDark}" stroke-width="2"/>
      <path d="M760 74h26M773 52v30" stroke="${theme.blueDark}" stroke-width="3" stroke-linecap="round"/>
    </g>
  `.trim();
}

function drawAdviceIcon(icon: AdviceCard["icon"], x: number, y: number, color: string): string {
  switch (icon) {
    case "thermo":
      return `
        <g fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M${x + 18} ${y + 7}v31"/>
          <circle cx="${x + 18}" cy="${y + 47}" r="12" fill="${color}" stroke="${color}"/>
          <path d="M${x + 12} ${y + 9}a6 6 0 0 1 12 0v30"/>
        </g>
      `.trim();
    case "rain":
      return drawWeatherIcon("小雨", x - 2, y + 4, 54, true);
    case "wind":
      return `
        <g fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round">
          <path d="M${x + 4} ${y + 22}h43c10 0 10-14 0-14"/>
          <path d="M${x + 4} ${y + 37}h31c9 0 9 13-1 13"/>
          <path d="M${x + 4} ${y + 50}h20"/>
        </g>
      `.trim();
    case "clothes":
      return `
        <g fill="${theme.gold}" stroke="${color}" stroke-width="2.5" stroke-linejoin="round">
          <path d="M${x + 18} ${y + 9}l-14 10 8 13 7-4v32h30V28l7 4 8-13-14-10-9 7H27Z"/>
          <path d="M${x + 27} ${y + 16}c4 5 10 5 14 0" fill="none"/>
        </g>
      `.trim();
    case "road":
      return `
        <g fill="${color}">
          <path d="M${x + 12} ${y + 12}h36l10 20v19H${x + 2}V${y + 32}Z"/>
          <circle cx="${x + 15}" cy="${y + 52}" r="7" fill="${theme.ink}"/>
          <circle cx="${x + 48}" cy="${y + 52}" r="7" fill="${theme.ink}"/>
          <rect x="${x + 16}" y="${y + 19}" width="24" height="10" rx="2" fill="${theme.panel}"/>
        </g>
      `.trim();
    case "leaf":
      return `
        <path d="M${x + 6} ${y + 45}C${x + 17} ${y + 8} ${x + 48} ${y + 7} ${x + 61} ${y + 13}C${x + 52} ${y + 44} ${x + 30} ${y + 58} ${x + 6} ${y + 45}Z" fill="${color}" opacity="0.9"/>
        <path d="M${x + 14} ${y + 43}c15-14 29-22 43-28" stroke="${theme.panel}" stroke-width="4" stroke-linecap="round"/>
      `.trim();
    case "alert":
      return `
        <g>
          <path d="M${x + 32} ${y + 6}l28 50H${x + 4}Z" fill="${color}" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>
          <rect x="${x + 29}" y="${y + 22}" width="6" height="19" rx="3" fill="${theme.panel}"/>
          <circle cx="${x + 32}" cy="${y + 48}" r="4" fill="${theme.panel}"/>
        </g>
      `.trim();
  }
}

function drawAdviceCard(card: AdviceCard, x: number, y: number): string {
  const valueFontSize = card.value.length >= 6 ? 21 : 24;
  const pillX = x + 142;

  return `
    <g>
      <rect x="${x}" y="${y}" width="204" height="66" rx="10" fill="${card.tint}" stroke="${card.accent}" stroke-width="1.5"/>
      ${drawAdviceIcon(card.icon, x + 8, y + 5, card.accent)}
      <text x="${x + 72}" y="${y + 24}" font-size="22" font-weight="800" fill="${theme.ink}">${escapeXml(card.title)}</text>
      <text x="${x + 72}" y="${y + 50}" font-size="${valueFontSize}" font-weight="900" fill="${card.accent}">${escapeXml(card.value)}</text>
      <rect x="${pillX}" y="${y + 38}" width="54" height="21" rx="10" fill="${card.accent}"/>
      <text x="${pillX + 27}" y="${y + 53}" text-anchor="middle" font-size="12.5" font-weight="800" fill="#fffdf8">${escapeXml(compactText(card.pill, 4))}</text>
    </g>
  `.trim();
}

function drawComparison(page: PageModel): string {
  const targetMin = toNumber(page.target.tempMin);
  const targetMax = toNumber(page.target.tempMax);
  const arrowColor = page.mode === "evening" ? theme.blue : theme.red;

  return `
    <g>
      <rect x="12" y="322" width="776" height="58" rx="11" fill="${theme.panel}" stroke="${theme.line}" stroke-width="1.3"/>
      <rect x="28" y="333" width="136" height="34" rx="8" fill="${theme.blueDark}"/>
      <text x="96" y="357" text-anchor="middle" font-size="20" font-weight="900" fill="#fffdf8">${escapeXml(page.compareLabel)}</text>
      <g transform="translate(180 329)">
        ${drawWeatherIcon(page.baseText, 0, 2, 45, true)}
        <text x="54" y="18" font-size="17" font-weight="800" fill="${theme.ink}">${page.mode === "morning" ? "昨天" : "今天"}</text>
        <text x="54" y="44" font-size="22" font-weight="900" fill="${theme.ink}">${page.baseTempMin}°~${page.baseTempMax}°C</text>
      </g>
      <path d="M404 351h54" stroke="${arrowColor}" stroke-width="9" stroke-linecap="round"/>
      <path d="M458 351l-18-15v30Z" fill="${arrowColor}"/>
      <g transform="translate(502 329)">
        ${drawWeatherIcon(page.targetText, 0, 2, 45, true)}
        <text x="56" y="18" font-size="17" font-weight="800" fill="${theme.ink}">${escapeXml(page.targetLabel)} ${formatFxDate(page.target.fxDate)}</text>
        <text x="56" y="44" font-size="22" font-weight="900" fill="${theme.red}">${targetMin}°~${targetMax}°C</text>
      </g>
    </g>
  `.trim();
}

function drawPeriodRow(page: PageModel, periods: PeriodForecast[]): string {
  const cardWidth = 162;
  const startX = 112;
  const columns = periods
    .map((period, index) => {
      const x = startX + index * cardWidth;
      const divider =
        index === 0
          ? ""
          : `
            <rect x="${x - 13}" y="393" width="6" height="46" rx="3" fill="${theme.blueDark}" opacity="0.32"/>
            <rect x="${x - 11}" y="398" width="2" height="36" rx="1" fill="${theme.blueDark}" opacity="0.82"/>
          `;
      return `
        ${divider}
        <g>
          <text x="${x}" y="407" font-size="18" font-weight="900" fill="${theme.ink}">${escapeXml(period.label)}</text>
          <text x="${x + 45}" y="407" font-size="13" font-weight="700" fill="${theme.muted}">${escapeXml(period.range)}</text>
          ${drawWeatherIcon(period.text, x + 2, 414, 30, true)}
          <text x="${x + 39}" y="433" font-size="16" font-weight="800" fill="${theme.ink}">${escapeXml(compactText(period.text, 3))}</text>
          <text x="${x + 98}" y="434" font-size="20" font-weight="900" fill="${conditionFamily(period.text) === "rain" ? theme.blue : theme.red}">${escapeXml(period.temp)}</text>
        </g>
      `;
    })
    .join("");

  return `
    <g>
      <rect x="20" y="388" width="760" height="56" rx="10" fill="${theme.panel}" stroke="${theme.line}" stroke-width="1.2"/>
      <rect x="28" y="395" width="70" height="42" rx="8" fill="${theme.blue}"/>
      <text x="63" y="411" text-anchor="middle" font-size="17" font-weight="900" fill="#fffdf8">${escapeXml(page.periodTitle.slice(0, 2))}</text>
      <text x="63" y="431" text-anchor="middle" font-size="17" font-weight="900" fill="#fffdf8">预报</text>
      ${columns}
    </g>
  `.trim();
}

function drawMainCard(page: PageModel): string {
  const targetMin = toNumber(page.target.tempMin);
  const targetMax = toNumber(page.target.tempMax);
  const condition = page.targetText;
  const rain = /雨|rain|shower|storm|雷/.test(condition);
  const subline = rain ? "记得带伞，路面慢行" : targetMax >= 30 ? "午后偏热，注意防晒" : "天气舒适，适合出行";

  return `
    <g>
      <rect x="20" y="96" width="300" height="218" rx="12" fill="${theme.panel}" stroke="${theme.line}" stroke-width="1.4"/>
      <rect x="34" y="112" width="72" height="36" rx="7" fill="${theme.blue}"/>
      <text x="70" y="137" text-anchor="middle" font-size="25" font-weight="900" fill="#fffdf8">${escapeXml(page.targetLabel)}</text>
      ${drawWeatherIcon(condition, 48, 145, 92)}
      <text x="154" y="177" font-size="${condition.length <= 2 ? 36 : 32}" font-weight="900" fill="${theme.ink}">${escapeXml(compactText(condition, 5))}</text>
      <text x="154" y="211" font-size="18" font-weight="800" fill="${theme.muted}">${escapeXml(compactText(subline, 9))}</text>
      <line x1="154" y1="230" x2="292" y2="230" stroke="${theme.faintLine}" stroke-width="2" stroke-dasharray="4 4"/>
      <text x="48" y="286" font-size="58" font-weight="950" fill="${theme.blue}">${targetMin}°C</text>
      <text x="201" y="286" font-size="58" font-weight="950" fill="${theme.red}">${targetMax}°C</text>
      <rect x="73" y="292" width="58" height="20" rx="10" fill="${theme.blue}"/>
      <text x="102" y="307" text-anchor="middle" font-size="14" font-weight="900" fill="#fffdf8">最低</text>
      <rect x="231" y="292" width="58" height="20" rx="10" fill="${theme.red}"/>
      <text x="260" y="307" text-anchor="middle" font-size="14" font-weight="900" fill="#fffdf8">最高</text>
    </g>
  `.trim();
}

function drawFocusPanel(bundle: WeatherBundle, page: PageModel): string {
  const cards = buildAdviceCards(bundle, page);
  const alertColor = cards.some((card) => card.icon === "rain" && card.title.includes("雨")) ? theme.red : theme.blue;

  return `
    <g>
      <rect x="335" y="96" width="445" height="218" rx="12" fill="${theme.panel}" stroke="${theme.line}" stroke-width="1.4"/>
      <path d="M355 126l14-18 14 18Z" fill="${alertColor}"/>
      <rect x="365" y="122" width="8" height="13" rx="3" fill="#fffdf8"/>
      <circle cx="369" cy="140" r="4" fill="#fffdf8"/>
      <text x="392" y="135" font-size="26" font-weight="900" fill="${alertColor}">${escapeXml(page.focusTitle)}</text>
      ${drawAdviceCard(cards[0], 352, 150)}
      ${drawAdviceCard(cards[1], 561, 150)}
      ${drawAdviceCard(cards[2], 352, 226)}
      ${drawAdviceCard(cards[3], 561, 226)}
    </g>
  `.trim();
}

export function buildWeatherSvg(
  bundle: WeatherBundle,
  insight: WeatherInsight,
  fontFamily: string,
  requestedMode: WeatherPageModeRequest = "auto",
): string {
  const mode = resolveWeatherPageMode(bundle, requestedMode);
  const page = buildPageModel(bundle, mode, insight, requestedMode);
  const periods = buildPeriods(bundle, page.target);
  const { weekday, date } = formatDateParts(bundle.now.obsTime);
  const time = formatTime(bundle.now.obsTime);

  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${DISPLAY_WIDTH}" height="${DISPLAY_HEIGHT}" viewBox="0 0 ${DISPLAY_WIDTH} ${DISPLAY_HEIGHT}">
  <defs>
    <linearGradient id="paper" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fffdf8"/>
      <stop offset="1" stop-color="#f2eadc"/>
    </linearGradient>
    <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="1" stdDeviation="1.2" flood-color="#d7cdbd" flood-opacity="0.55"/>
    </filter>
  </defs>
  <rect width="${DISPLAY_WIDTH}" height="${DISPLAY_HEIGHT}" rx="8" fill="url(#paper)"/>
  <g font-family="${escapeXml(fontFamily)}" text-rendering="geometricPrecision">
    ${drawModeIcon(mode)}
    <text x="96" y="58" font-size="46" font-weight="950" fill="${theme.ink}">${escapeXml(time)}</text>
    <text x="222" y="42" font-size="23" font-weight="900" fill="${theme.ink}">${escapeXml(weekday)}</text>
    <text x="222" y="72" font-size="22" font-weight="850" fill="${theme.muted}">${escapeXml(date)}</text>
    <line x1="306" y1="20" x2="306" y2="82" stroke="${theme.line}" stroke-width="2"/>
    <text x="330" y="48" font-size="42" font-weight="950" fill="${theme.ink}">${escapeXml(page.title)}</text>
    <text x="333" y="78" font-size="19" font-weight="850" fill="${theme.muted}">${escapeXml(page.subtitle)}</text>
    ${drawHeaderScene(mode)}
    <g filter="url(#softShadow)">
      ${drawMainCard(page)}
      ${drawFocusPanel(bundle, page)}
      ${drawComparison(page)}
      ${drawPeriodRow(page, periods)}
      <rect x="20" y="451" width="760" height="24" rx="10" fill="${theme.goldSoft}" stroke="#d8bb7a" stroke-width="1"/>
      <text x="45" y="469" font-size="18" font-weight="900" fill="#9a6516">提示：</text>
      <text x="98" y="469" font-size="18" font-weight="850" fill="${theme.ink}">${escapeXml(compactText(page.footer, 36))}</text>
      <text x="744" y="469" font-size="21" font-weight="900" fill="${theme.blue}">伞</text>
      <!-- BUNCEINK_OVERLAYS -->
    </g>
  </g>
</svg>
  `.trim();
}

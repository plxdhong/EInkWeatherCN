import { Framebuffer } from "../render/framebuffer";
import type { InkColorName } from "../render/colors";
import type { WeatherBundle, WeatherInsight } from "./types";

function accentForKind(kind: WeatherInsight["kind"]): InkColorName {
  switch (kind) {
    case "alert":
      return "red";
    case "rain-soon":
    case "rain-today":
      return "blue";
    case "warming":
      return "yellow";
    case "cooling":
      return "blue";
    default:
      return "green";
  }
}

export function renderWeatherScene(bundle: WeatherBundle, insight: WeatherInsight): Framebuffer {
  const fb = new Framebuffer("white");
  const accent = accentForKind(insight.kind);

  fb.strokeRect(10, 10, 780, 460, "black", 4);
  fb.fillRect(20, 20, 760, 54, "black");
  fb.drawText(34, 34, "WEATHER FOCUS", "white", 3, 2);
  fb.drawText(484, 36, bundle.resolvedLocation.name.toUpperCase().slice(0, 16), accent, 3, 1);

  fb.fillRect(28, 96, 356, 164, "white");
  fb.strokeRect(28, 96, 356, 164, "black", 3);
  fb.drawText(46, 116, insight.headlineEn, accent, 4, 2);
  fb.drawText(46, 172, `${insight.metrics.nowTemp}C`, "black", 8, 3);
  fb.drawText(222, 188, `FEELS ${insight.metrics.feelsLike}C`, "black", 2, 1);
  fb.drawText(222, 216, bundle.now.text.toUpperCase().slice(0, 18), "black", 2, 1);

  fb.fillRect(402, 96, 360, 164, "white");
  fb.strokeRect(402, 96, 360, 164, "black", 3);
  fb.drawText(422, 116, "TODAY VS YDAY", "black", 2, 1);
  fb.drawText(422, 150, `HI ${insight.metrics.todayMax}C`, "red", 4, 1);
  fb.drawText(422, 198, `LO ${insight.metrics.todayMin}C`, "blue", 4, 1);
  const deltaHigh =
    insight.metrics.deltaMaxVsYesterday >= 0
      ? `HIGH +${insight.metrics.deltaMaxVsYesterday}C`
      : `HIGH ${insight.metrics.deltaMaxVsYesterday}C`;
  const deltaNow =
    insight.metrics.deltaNowVsYesterdayHour === undefined
      ? "NOW N/A"
      : insight.metrics.deltaNowVsYesterdayHour >= 0
        ? `NOW +${insight.metrics.deltaNowVsYesterdayHour}C`
        : `NOW ${insight.metrics.deltaNowVsYesterdayHour}C`;
  fb.drawText(580, 152, deltaHigh, "black", 2, 1);
  fb.drawText(580, 178, deltaNow, "black", 2, 1);
  fb.drawText(580, 208, `RAIN ${insight.metrics.maxHourlyPop}%`, accent, 2, 1);

  fb.fillRect(28, 284, 734, 68, "white");
  fb.strokeRect(28, 284, 734, 68, "black", 3);
  fb.fillRect(40, 298, 146, 40, accent);
  fb.drawText(54, 310, `RAIN ${insight.metrics.maxHourlyPop}%`, "white", 2, 1);
  fb.drawText(218, 298, `PRECIP ${insight.metrics.totalPrecipToday.toFixed(1)}MM`, "black", 2, 1);
  fb.drawText(218, 324, `WIND ${bundle.now.windScale} ${bundle.now.windSpeed}KM`, "black", 2, 1);
  fb.drawText(510, 298, `HUM ${bundle.now.humidity}%`, "black", 2, 1);
  fb.drawText(510, 324, `PRES ${bundle.now.pressure}`, "black", 2, 1);

  fb.fillRect(28, 364, 734, 86, "white");
  fb.strokeRect(28, 364, 734, 86, "black", 3);
  fb.drawText(44, 380, insight.bulletsEn[0].slice(0, 40), accent, 2, 1);
  fb.drawText(44, 404, insight.bulletsEn[1].slice(0, 40), "black", 2, 1);
  fb.drawText(44, 428, insight.bulletsEn[2].slice(0, 40), "black", 2, 1);

  fb.fillRect(28, 456, 734, 8, accent);
  fb.drawText(568, 430, bundle.source === "live" ? "LIVE" : "MOCK", "black", 1, 1);
  fb.drawText(622, 430, "QWEATHER", "black", 1, 1);

  return fb;
}

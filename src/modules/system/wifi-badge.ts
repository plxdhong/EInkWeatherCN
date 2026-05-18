import type { RenderContext, RenderModule } from "../../app/types";
import { readWifiStatus, type WifiMode, type WifiStatus } from "./wifi-status";

interface WifiBadgeOptions {
  mode?: WifiMode;
}

function escapeXml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function compactText(text: string, maxChars: number): string {
  return text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text;
}

function renderBadge(status: WifiStatus): string {
  if (!status.enabled) return "";
  const connected = status.connected;
  const accent = connected ? "#43864f" : "#c82d2d";
  const label = connected ? compactText(status.ssid ?? "Wi-Fi 已连接", 10) : "Wi-Fi 未连接";
  const sub = connected && status.signalPercent !== undefined ? `${status.signalPercent}%` : connected ? "在线" : "离线";

  return `
    <g id="wifi-badge">
      <rect x="604" y="452" width="172" height="22" rx="9" fill="#fffdf8" stroke="${accent}" stroke-width="1.3"/>
      <path d="M617 466a12 12 0 0 1 18 0" fill="none" stroke="${accent}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M621 462a7 7 0 0 1 10 0" fill="none" stroke="${accent}" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="626" cy="468" r="2.4" fill="${accent}"/>
      <text x="643" y="468" font-size="13" font-weight="850" fill="#111318">${escapeXml(label)}</text>
      <text x="762" y="468" text-anchor="end" font-size="12" font-weight="850" fill="${accent}">${escapeXml(sub)}</text>
    </g>
  `.trim();
}

export const wifiBadgeModule: RenderModule<WifiBadgeOptions, WifiStatus> = {
  id: "system.wifiBadge",
  kind: "badge",
  defaultSlot: "corner.bottomRight",
  load(_ctx: RenderContext, options: WifiBadgeOptions) {
    return readWifiStatus(options.mode ?? "auto");
  },
  render(_ctx: RenderContext, status: WifiStatus) {
    return {
      slot: "corner.bottomRight",
      svg: renderBadge(status),
      diagnostics: { wifi: status },
    };
  },
};

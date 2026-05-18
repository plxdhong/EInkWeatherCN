export interface WifiStatus {
  enabled: boolean;
  connected: boolean;
  ssid?: string;
  interfaceName?: string;
  ipAddress?: string;
  signalPercent?: number;
  source: "auto" | "mock" | "off";
}

export type WifiMode = "auto" | "mock" | "off";

export const offlineWifiStatus: WifiStatus = { enabled: false, connected: false, source: "off" };

export const mockWifiStatus: WifiStatus = {
  enabled: true,
  connected: true,
  ssid: "Home-Longgang",
  interfaceName: "wlan0",
  ipAddress: "192.168.31.42",
  signalPercent: 78,
  source: "mock",
};

export function parseNmcliWifi(output: string): Partial<WifiStatus> {
  const activeLine = output
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.startsWith("yes:"));
  if (!activeLine) return { enabled: true, connected: false };
  const [active, ssid, signal, device] = activeLine.split(":");
  return {
    enabled: true,
    connected: active === "yes",
    ssid: ssid || undefined,
    signalPercent: Number.isFinite(Number(signal)) ? Number(signal) : undefined,
    interfaceName: device || undefined,
  };
}

export function parseIwgetid(output: string): Partial<WifiStatus> {
  const match = output.match(/ESSID:"(.+)"/);
  return match?.[1] ? { enabled: true, connected: true, ssid: match[1] } : { enabled: true, connected: false };
}

export function parseIpAddress(output: string): string | undefined {
  return output.match(/\binet\s+(\d+\.\d+\.\d+\.\d+)\//)?.[1];
}

async function runCommand(command: string[], timeoutMs = 1800): Promise<string | undefined> {
  let proc: ReturnType<typeof Bun.spawn>;
  try {
    proc = Bun.spawn(command, { stdout: "pipe", stderr: "pipe" });
  } catch {
    return undefined;
  }
  const timeout = setTimeout(() => proc.kill(), timeoutMs);
  try {
    const text = await new Response(proc.stdout).text();
    await proc.exited;
    return text.trim();
  } catch {
    return undefined;
  } finally {
    clearTimeout(timeout);
  }
}

export async function readWifiStatus(mode: WifiMode): Promise<WifiStatus> {
  if (mode === "off") return offlineWifiStatus;
  if (mode === "mock") return mockWifiStatus;

  const nmcli = await runCommand(["nmcli", "-t", "-f", "ACTIVE,SSID,SIGNAL,DEVICE", "dev", "wifi"]);
  const nmcliStatus = nmcli ? parseNmcliWifi(nmcli) : undefined;
  const base = nmcliStatus?.connected ? nmcliStatus : parseIwgetid((await runCommand(["iwgetid"])) ?? "");
  const interfaceName = base.interfaceName ?? "wlan0";
  const ipAddress = parseIpAddress((await runCommand(["ip", "-4", "addr", "show", interfaceName])) ?? "");

  return {
    enabled: true,
    connected: Boolean(base.connected),
    ssid: base.ssid,
    interfaceName,
    ipAddress,
    signalPercent: base.signalPercent,
    source: "auto",
  };
}

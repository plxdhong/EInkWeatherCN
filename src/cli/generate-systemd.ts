import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { loadDisplayConfig } from "../app/display-config";

function readArg(flag: string): string | undefined {
  const index = Bun.argv.indexOf(flag);
  return index >= 0 ? Bun.argv[index + 1] : undefined;
}

const outDir = readArg("--out-dir") ?? join(process.cwd(), "deploy", "systemd", "generated");
const displayConfigPath = readArg("--display-config");

const { config } = await loadDisplayConfig(displayConfigPath);
await mkdir(outDir, { recursive: true });

for (const item of config.schedule.filter((entry) => entry.enabled)) {
  const serviceName = `bunceink-display-${item.id}.service`;
  const timerName = `bunceink-display-${item.id}.timer`;
  const service = `[Unit]
Description=BunCEInk display ${item.id}
Wants=network-online.target
After=network-online.target

[Service]
Type=oneshot
EnvironmentFile=%h/.config/bunceink/weather.env
UnsetEnvironment=HTTP_PROXY HTTPS_PROXY ALL_PROXY http_proxy https_proxy all_proxy NO_PROXY no_proxy
ExecStart=/opt/bunceink/deploy/bin/render-display.sh ${item.module}
TimeoutStartSec=360
`;
  const timer = `[Unit]
Description=Run BunCEInk display ${item.id} at ${item.time}

[Timer]
OnCalendar=*-*-* ${item.time}:00
Persistent=true
Unit=${serviceName}

[Install]
WantedBy=timers.target
`;
  await Bun.write(join(outDir, serviceName), service);
  await Bun.write(join(outDir, timerName), timer);
  console.log(`Wrote ${serviceName}`);
  console.log(`Wrote ${timerName}`);
}

import { describe, expect, test } from "bun:test";
import { parseIpAddress, parseIwgetid, parseNmcliWifi } from "./wifi-status";

describe("wifi-status parsers", () => {
  test("parses active nmcli wifi", () => {
    expect(parseNmcliWifi("no:Guest:22:wlan0\nyes:Home-Longgang:78:wlan0")).toEqual({
      enabled: true,
      connected: true,
      ssid: "Home-Longgang",
      signalPercent: 78,
      interfaceName: "wlan0",
    });
  });

  test("parses disconnected nmcli output", () => {
    expect(parseNmcliWifi("no:Guest:22:wlan0")).toEqual({ enabled: true, connected: false });
  });

  test("parses iwgetid output", () => {
    expect(parseIwgetid('wlan0     ESSID:"BunCEInk"')).toEqual({
      enabled: true,
      connected: true,
      ssid: "BunCEInk",
    });
  });

  test("parses IPv4 address", () => {
    expect(parseIpAddress("inet 192.168.31.42/24 brd 192.168.31.255 scope global wlan0")).toBe("192.168.31.42");
  });
});

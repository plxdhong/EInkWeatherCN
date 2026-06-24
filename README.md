# BunCEInk 电子墨水显示系统

<img width="1600" height="960" alt="墨水屏插图" src="https://github.com/user-attachments/assets/51f84dfc-0e70-42ef-a251-82bb36f76705" />

BunCEInk 是运行在 Raspberry Pi Zero 2 W + Waveshare 7.3inch e-Paper HAT (E) 上的模块化电子墨水显示系统。

当前已验收能力：

- 深圳龙岗早安天气提醒。
- 深圳龙岗睡前天气提醒。
- 和风天气 live/mock 渲染。
- 可配置渲染模块、布局槽位和显示排程。
- 可通过统一 `render-display` 入口扩展更多页面模块和角标模块。

## 常用命令

```bash
bun run render:display:mock
bun run render:display:live
bun run systemd:generate
bash scripts/deploy_to_rpi.sh raspiLocal
```

## 文档

- `docs/configuration-zh.md`：配置模块、位置、时间。
- `docs/deployment-zh.md`：树莓派部署。
- `docs/operations-zh.md`：运维和排障。
- `secret/README.md`：本地天气凭据和私钥放置说明。

## 架构文档

- `docs/superpowers/specs/2026-05-10-render-module-architecture-design.md`

## 开源注意

真实天气配置、私钥、生成图片、raw 帧缓冲和树莓派本地部署产物都已通过 `.gitignore` 忽略。开源前请只提交 `secret/weather-config.example.json`，不要提交 `secret/weather-config.local.json` 或任何 `*.pem` 私钥。

## 许可证

本项目使用 MIT License，详见 `LICENSE`。

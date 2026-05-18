# 本地密钥目录

这个目录用于放置本机或树莓派上的私有配置，不要提交真实凭据。

## 和风天气

1. 复制示例配置：

```bash
cp secret/weather-config.example.json secret/weather-config.local.json
```

2. 填入自己的和风天气 `apiHost`、`developerId`、`projectId`、`credentialId`。
3. 将 Ed25519 私钥保存为：

```bash
secret/weather-private.pem
```

`.gitignore` 默认只允许提交 `README.md` 和 `*.example.json`，真实 `*.local.json`、`*.pem`、`*.key` 都会被忽略。

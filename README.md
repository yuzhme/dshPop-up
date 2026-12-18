# dshPop-up

在 DeepSeek Harness（DSH）的输入框键入 `@`，就能查找当前会话中的文件，以及同工作区其他可见会话已交付的文件。

## 安装

在 DSH 打开 **插件 → 添加插件**，粘贴下方地址。安装完成后点击「立即启用」。

```text
https://github.com/yuzhme/dshPop-up/releases/download/v0.1.0/local-dsh-output-reference-0.1.0.tgz
```

这个地址已在隔离的 DSH `0.3.0-rc.3` 验证可安装并启用。普通仓库地址能被 DSH 识别，但本次连接 GitHub 超时。

## 引用文件

输入 `@` 后，在「文件」页输入部分文件名。用 `↑` / `↓` 选中文件，按 `Tab` 将引用插入草稿。插入不会发送消息。

## 开发

`npm ci` 安装开发依赖，`npm test` 运行测试，`npm run build` 更新客户端。Bundle 声明支持 DSH `>=0.3.0-0 <0.3.1-0`。许可证为 [MIT](LICENSE)。

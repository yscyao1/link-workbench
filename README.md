# Link Workbench · 链接工作台

一个完全在浏览器本地运行的 URL 小工具：**链接清理 / UTM 生成 / 批量验证**。适合内容创作者、网站管理者和营销同学。无需安装依赖、注册账号或提供 API Key。

## 功能

| 功能 | 说明 |
| --- | --- |
| 链接清理 | 选择移除明确定义的 UTM 与常见点击追踪 ID；显示移除项及清理结果 |
| UTM 生成 | 实时预览来源、媒介、活动等参数；对选中的现有 UTM 字段进行更新 |
| 批量处理 | 每行 1 个网址，每批最多 200 个；分别统计有效、已清理、受保护、无效并导出 TXT 或 JSON |
| 原样保留 | 清理时保留非匹配查询字段的原始编码、大小写、顺序、重复参数及 URL 片段 |
| 风险保护 | 疑似签名、认证或临时链接保持原样；阻止含登录凭据的 URL |
| 隐私 | 不访问输入的网址，不发起接口请求，不使用第三方脚本、统计或本地存储 |

## 快速使用

1. 下载仓库，**直接使用浏览器打开 `index.html`** 即可尝试；也可用 GitHub Pages、Cloudflare Pages 等托管静态文件。
2. 或者启动一个本地静态服务器：

   ```bash
   python -m http.server 8000
   ```

   打开 [http://localhost:8000](http://localhost:8000)。本地文件或不安全上下文中浏览器可能不允许直接写入剪贴板，工具会选中文本供手动复制。

3. 把目标链接粘贴到对应输入框；点击清理、生成或批量检查。使用示例按钮可以在不输入真实数据的情况下体验。

无需 `npm install`；测试使用 Node.js 18+ 自带的测试工具：

```bash
npm test
# 或 node --test
```

### 示例

输入：
```text
https://example.com/article?utm_source=email&ref=home&tag=a&tag=b#intro
```

清理结果：
```text
https://example.com/article?ref=home&tag=a&tag=b#intro
```

如需生成营销链接，可在 UTM 生成区输入来源 newsletter、媒介 email、活动 winter_launch：

```text
https://example.com/article?ref=home&utm_source=newsletter&utm_medium=email&utm_campaign=winter_launch#intro
```

### 支持的移除项

- UTM：utm_source, utm_medium, utm_campaign, utm_term, utm_content, utm_id, utm_source_platform, utm_creative_format, utm_marketing_tactic。
- 点击/广告：gclid, dclid, gbraid, wbraid, fbclid, msclkid, ttclid, twclid, li_fat_id, yclid, mc_cid, mc_eid, igshid, srsltid, _ga, _gl。

匹配参数名（大小写不敏感，能识别百分号编码的名称），不会任意删除其他参数。UTM 生成时，用户填写的字段会替换现有同名字段（有多个则合并为一个）；未填写的选填字段保持原样。

## 隐私、边界与注意事项

- **不会访问网址或检查真实可用性**。批量验证仅确认 HTTP(S) 地址格式，不保证网站存在、安全或真实可访问。
- 识别常见签名、授权及临时链接参数，如 `signature`、`sig`、`token` 和 `X-Amz-*`；为避免破坏链接会采用保守规则，有时会把普通 URL 也标为受保护。但**不能保证识别所有签名形式**。不要修改下载、支付、登录或一次性授权链接。
- 仅移除上述已知参数。即便是追踪字段，也可能被某些网站用作业务功能；使用前请检查差异。
- 网址限 15,000 字符，批量文本限 500,000 字符，最多 200 个非空行。只接受完整 HTTP(S) 地址，不接受用户名密码、控制字符、空白或非 HTTP(S) 协议。
- 页面不主动保存数据。复制和下载是用户主动发起，JSON/TXT 可能包含原始敏感链接。不要分享未脱敏的报告。关闭或刷新页面会清空输入（浏览器可能自行保留表单状态）。
- 测试覆盖核心算法和 HTML/JS 控件接线，不包含真实浏览器截图、剪贴板权限或托管平台行为。

## 文件结构

```text
index.html     页面
styles.css     响应式样式
core.js        无 DOM 依赖的核心 URL 逻辑（浏览器 / Node）
app.js         UI、复制、导出
tests/         Node 自动化测试：核心与 UI 入口模拟
package.json   测试命令（无依赖）
LICENSE        MIT
```

## English quickstart

Link Workbench is a dependency-free, local browser tool for cleaning known tracking parameters, building UTM campaign URLs, and validating URL batches. Open `index.html`, or run `python -m http.server 8000` and visit localhost. No sign-in, tracking, API, or target-site requests. Run `npm test` with Node.js 18+.

The cleaner preserves unrelated query segments (including duplicates and encoded bytes), the path and fragment. The builder updates only supplied UTM fields. Potentially signed/authenticated links are intentionally left unchanged, but heuristic detection is not foolproof. Never modify payment, temporary download, or login links. Validation is syntactic, not a network reachability or safety check. Exports may contain sensitive URLs; review before sharing.

## License

MIT © Yao.

# 公开来源访问评估与资料维护

## 2026-12-02 访问结果

用继承云环境网络策略的 HTTPS 客户端检查了六类来源的首页及 13 个候选入口。本次均在建立 HTTPS 代理连接时收到 `403`，没有取得源站响应。表中列出的获取方式是下一步验证目标，当前环境对这些入口的可用性、使用条款和限额没有实测结果。

| 来源 | 结果 | 优先评估的获取方式 |
| --- | --- | --- |
| 美国海军官网 | 云代理 403 | 官网舰种资料和新闻原文；验证站点公开 RSS 的频道参数。 [舰种资料入口](https://www.navy.mil/Resources/Fact-Files/Display-FactFiles/Article/2169795/aircraft-carriers-cvn/) |
| Naval Vessel Register | 云代理 403 | 用船舶名录和单舰详情核对现役总数及服役状态。RSS 或公开 API 未确认。 [登记册](https://www.nvr.navy.mil/) |
| USNI News | 云代理 403 | 交叉核对新闻报道；确认 RSS 内容范围和使用条款。 [RSS 候选入口](https://news.usni.org/feed) |
| DVIDS | 云代理 403 | 优先验证公开 API 文档、密钥申请、限额和日期字段，再验证 RSS。 [API 文档入口](https://api.dvidshub.net/docs) |
| NAVSEA | 云代理 403 | 用新闻归档核对维护、交付和建造里程碑。RSS 或公开 API 未确认。 [新闻归档](https://www.navsea.navy.mil/Media/News/) |
| HII | 云代理 403 | 公司新闻稿适合交叉核对交付和建造。RSS 为候选入口，仍需确认。 [新闻归档](https://hii.com/news/) · [RSS 候选入口](https://hii.com/feed/) |

本期无法核实现役总数、名录完整性和当期变动，也未能逐舰核实舰名、舷号、舰级、服役日期、母港或当前正式服役状态。官方资料恢复访问前，保留 `2025-01-01` 快照日期和字段原值，维持待核实状态与空的 `verifiedAt`。尝试日期记录在 `attemptedAt`。

## 后续接入方案

1. 在可以合法访问官方来源的环境中，用 NVR 舰种名录和逐舰档案核实当前范围及服役情况，再用美国海军资料核对字段。把原始链接和实际核实日期写入相应字段。舰名中文译法和英文官方名称需要分别比对。
2. 在确认许可范围后，优先使用源站提供的有文档 API，其次使用明确公布的 RSS。其余来源采用人工查阅原始报道。先检查访问要求、速率限制、转载版权、重定向和错误返回。网页只保存必要的研究字段和链接。
3. 如后续批准实施，可用独立批次生成待审核 JSON 更改。按原始 URL 和机构记录 ID 去重，记录来源、时间戳及处理结果，经人工复核后以 PR 提交。公开页面仅读静态 JSON。API 密钥应保存在执行环境中，避开前端和仓库。

## 数据维护

- `profiles.json` 的每个字段使用 `value`、`state`、`sourceUrls`、`verifiedAt` 和 `attemptedAt`。本期 URL 是候选核验来源。只有核对成功的字段才填写 `verifiedAt` 并将状态记为 `verified`。
- `public-history.json` 的记录采用 `id`、中英文 `title`、可选 `hull`、中英文概略 `region`、`eventDate`、可选 `eventEndDate`、`reportDate`、`sourceId`、`originalUrl` 和 `verification`（含 `state` 与 `verifiedAt`）。事件结束和报道发布均至少满 90 天，且核验通过后，记录才在网页和公开历史工作表展示。使用宽泛的区域文字和已结束的历史事件，不记录或发布精确位置、轨迹或未来路线。
- `sources.json` 中维护机构 ID、书目入口、访问结果、检查日期。访问结果可用 `proxyDenied`、`accessible` 或 `limited`。 `updates.json` 的新日志条目包括唯一 ID、日期、类别、结果、关联来源 ID 及中英文摘要。日期格式统一为 `YYYY-MM-DD`。
- 数据缺失用 `null` 表示。保留 `demo.json` 的演示标记，避免把演示事件、区域或运用状态写入真实公开资料。

# 公开来源访问评估与资料维护

## 2026-12-02 复测结果

首次检查时，云出站代理阻止了六类来源的连接。设置应用到当前会话后，主要测试入口的 HTTPS 隧道正常建立。下表区分隧道建立后的站点响应和上游连接失败。

| 来源 | 复测结果 | 获取方式与限制 |
| --- | --- | --- |
| 美国海军官网 | 主站、舰种资料页和所测 RSS 返回站点侧 403 | 未能从这些入口读取现役名录。可使用军方在 DVIDS 发布的原文核对个别事实。 [舰种资料入口](https://www.navy.mil/Resources/Fact-Files/Display-FactFiles/Article/2169795/aircraft-carriers-cvn/) |
| Naval Vessel Register | 主站和两种舰艇档案入口返回 503，代理报告上游连接超时 | 正式名录和在籍状态仍需核实，RSS 和公开 API 未确认。 [登记册](https://www.nvr.navy.mil/) |
| USNI News | 首页、报道和 RSS 可访问 | RSS 实测返回 RSS 2.0 XML。用于发现报道和交叉参考，先核对站点使用条款与转载范围。 [RSS](https://news.usni.org/feed) |
| DVIDS | 官网、原文、新闻与单位 RSS，以及 API 文档可访问 | 已解析两种 RSS 的 XML。官方文档说明 JSON 搜索 API 需要注册获取访问密钥，本次未申请密钥或调用受认证接口。 [新闻 RSS](https://www.dvidshub.net/rss/news) · [单位 RSS 示例](https://www.dvidshub.net/rss/unit/771) · [API 文档](https://api.dvidshub.net/docs) · [条款](https://api.dvidshub.net/docs/tos) |
| NAVSEA | 主站、新闻归档和所测 RSS 返回站点侧 403 | 当前无法验证维护或交付原文。RSS 和公开 API 未确认。 [新闻归档](https://www.navsea.navy.mil/Media/News/) |
| HII | 首页、新闻室、原始新闻稿和网站地图可访问。旧 RSS 返回 404 | 通过新闻室人工核对有关建造与交付的公告。公开 API 和新版 RSS 未确认。 [新闻室](https://www.hii.com/newsroom) · [网站地图](https://www.hii.com/sitemap.xml) |
| 美国国会研究处 | Congress.gov 报告和固定版 PDF 可访问 | 用于核对来源日期明确的历史名录。 [2025-12-04 报告](https://www.congress.gov/crs_external_products/RS/PDF/RS20643/RS20643.302.pdf) |

## 第三阶段核验覆盖范围（旧版记录）

- 旧版舰艇档案以 2025-01-01 快照为底。CRS 的 2025-12-04 版报告记载当时的航母力量为 11 艘，CVN-68 至 CVN-77 为尼米兹级，CVN-78 为福特级。
- 本次核对了 11 艘档案的英文舰名、舷号及舰级，另核对了 3 条服役日期和 5 条有日期的母港资料。尼米兹号的母港更新为美国诺福克，依据美国海军于 2026-11-09 公开发布的报道。较旧的母港佐证仍会提示过期。 [尼米兹号报道](https://www.dvidshub.net/news/578957/nimitz-trains-new-returning-naval-aviators)
- 11 艘的中文译名、其余 8 条服役日期、其余 6 条母港资料、全部舰艇的当前正式现役状态以及本期正式现役名录与总数仍待核实。美国海军 2026-10-05 的报道将 CVN-79 称为预服役单位，记录仅覆盖报道日期。 [CVN-79 报道](https://www.dvidshub.net/news/576355/one-step-closer-fleet-pcu-john-f-kennedy-begins-its-next-chapter)
- 收录了五条同时满足核验及展示时滞的历史报道。页面保存概略区域和原文链接，地图上的四个区域继续使用原来的演示数据。

## 后续接入方案

1. 在可以合法访问官方来源的环境中，用 NVR 舰种名录和逐舰档案核实当前范围及服役情况，再用美国海军资料核对字段。把原始链接和实际核实日期写入相应字段。舰名中文译法和英文官方名称需要分别比对。
2. 在确认许可范围后，优先使用源站提供的有文档 API，其次使用明确公布的 RSS。其余来源采用人工查阅原始报道。先检查访问要求、速率限制、转载版权、重定向和错误返回。网页只保存必要的研究字段和链接。
3. 如后续批准实施，可用独立批次生成待审核 JSON 更改。按原始 URL 和机构记录 ID 去重，记录来源、时间戳及处理结果，经人工复核后以 PR 提交。公开页面仅读静态 JSON。API 密钥应保存在执行环境中，避开前端和仓库。

## 数据维护

- `profiles.json` 的每个字段使用 `value`、`state`、`sourceUrls`、`verifiedAt` 和 `attemptedAt`。中英文舰名分开记录。核对成功后，记录原文链接、原文日期 `asOf` 和实际核实日期 `verifiedAt`，将状态记为 `verified`。其他字段保留候选来源与尝试日期。
- `public-history.json` 的记录采用 `id`、中英文 `title`、可选 `hull`、中英文概略 `region`、`eventDate`、可选 `eventEndDate`、`reportDate`、`sourceId`、`originalUrl` 和 `verification`（含 `state` 与 `verifiedAt`）。可选 `activityType` 记录历史事件类别，`mapRegionId` 关联经原文支持的宽泛区域。待审记录或缺乏地理佐证的记录不产生地图区域。事件结束和报道发布均至少满 90 天，且核验通过后，记录才在网页和公开历史工作表展示。使用宽泛的区域文字和已结束的历史事件，不记录或发布精确位置、轨迹或未来路线。
- `sources.json` 中维护机构 ID、书目入口、访问结果、检查日期。访问结果可用 `proxyDenied`、`accessible` 或 `limited`。 `updates.json` 的新日志条目包括唯一 ID、日期、类别、结果、关联来源 ID 及中英文摘要。日期格式统一为 `YYYY-MM-DD`。
- 数据缺失用 `null` 表示。保留 `demo.json` 的演示标记，避免把演示事件、区域或运用状态写入真实公开资料。

## 第四阶段补核

NavSource 独立舰史档案的 8 个单舰条目均可访问，与旧版档案的服役日期一致。它们补齐了历史档案中 8 条待核实的服役日期。档案页缺乏明确发布日期时，来源日期保留为空，核实日期单独记录。NavSource 在役标记未用于断定当前正式现役名录或总数。 [独立舰史索引](https://www.navsource.net/archives/02idx.htm)

本期未重复请求先前持续返回 403 或 503 的美国海军主站、NAVSEA 或 NVR。中文译名、其余 6 条母港资料、各舰当前正式服役情况及本期正式名录与总数仍待核实。

## 第五阶段补核

通过 USNI News 原文追加了 CVN-69 和 CVN-72 的有日期母港佐证，核验日期与来源日期分开。当前正式现役名录及总数、各舰当前正式服役情况、中文译名和其余四艘母港仍待补证。 [CVN-69 报道](https://news.usni.org/2021/07/18/ike-is-back-eisenhower-carrier-strike-group-wraps-up-back-to-back-deployments) · [CVN-72 报道](https://news.usni.org/2025/12/29/usni-news-fleet-and-marine-tracker-dec-29-2025)

本阶段从 DVIDS 和 USNI News 原文新增五条历史记录，涵盖已结束部署、完成的计划维护及大修中已经结束的干船坞阶段。大修的后续进度和计划日期未纳入记录。未重新请求先前访问受限的美国海军主站、NVR 或 NAVSEA。

## V1.1

最新覆盖范围、名录来源日期与未核实事项见 [V1.1 数据核验](v1.1-data-review.md)。

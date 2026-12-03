# ChatGPT Work 数据库接口说明书

交换包使用 **schemaVersion 2**。网站使用独立的运行时 JSON，现有运行时格式仍为版本 1。Work 交付 JSON 或 XLSX，审核者通过导入工具生成新版运行时数据。每个交换包包含增量资料，空数组表示没有该类更新。

## 交付文件

- [JSON 模板](../templates/data-import.json)和 [Excel 模板](../templates/data-import.xlsx)使用同一套列名。JSON 顶层为 `schemaVersion`、`profileUpdates`、`historyRecords`、`rosterUpdates`。后二者与档案均为对象数组。
- XLSX 保留「舰艇档案」「历史记录」「名录」「版本」「填写说明」工作表。版本固定为 2。数据表的第一行列名必须保留。填单元格值，原文链接用纯文本 HTTPS。空白相当于 JSON 的 `null`。日期可用 `YYYY-MM-DD` 文本或真正的 Excel 日期单元格，精确到日。
- 字符串使用 UTF-8。日期按 UTC 日历验证。未知值填 `null`，未经核验的档案更新可以留待下批。保留 `reviewState` 为 `pending`。`checkedOn` 为 Work 实际查阅日，`evidenceNote` 记录页码、原文段落或可查证的简短引文。导入审核者与核验日期由导入程序记录。
- 同批同一舰艇的同一字段只填一次。数据库有唯一原始报道链接的约束。多舰报道若已入库，提交说明供人工处理，避免把一篇报道重复登记成多个条目。

### 舰艇档案 `profileUpdates`

| 字段 | 类型和约束 |
| --- | --- |
| `hull` | 字符串，`CVN-数字`，两或三位数字。舷号是不可变键。新舰须提交 `field=hull` 的带来源记录，其他字段可分批补齐。 |
| `field` | `hull`、`nameZh`、`nameEn`、`class`、`commissioned`、`homePort`、`serviceStatus` 之一。 |
| `value` | 字符串。适用于舷号、舰名、舰级、服役日。舰级固定为 `nimitz` 或 `ford`。服役日使用 `YYYY-MM-DD`。 |
| `valueZh`、`valueEn` | 双语字符串，用于母港及有日期的服役状态。使用这两列时 `value` 留空。其余字段反过来。 |
| `sourceUrl`、`sourceDate` | HTTPS 字符串及可空日期。替换已有日期的母港或服役状态时，需要更新的来源日期。 |
| `checkedOn`、`reviewState`、`evidenceNote` | 日期、固定值 `pending`、必填字符串。 |

### 历史资料 `historyRecords`

| 字段 | 类型和约束 |
| --- | --- |
| `hull` | 已登记的舰艇舷号或 `null`。关联地图区域时必填。可在同一个交换包里新增舰艇档案。 |
| `titleZh`、`titleEn`、`regionZh`、`regionEn` | 四项必填字符串。区域名称描述原文支持的范围，可写明原文未披露足够地理信息。 |
| `eventDate`、`eventEndDate`、`reportDate` | 日期。事件发生日或已证实的起始日、可空结束日、报道发布日期。仅有返港或完成日时填 `eventDate` 并将结束日留空。公式为 `eventDate ≤ (eventEndDate 或 eventDate) ≤ reportDate ≤ checkedOn ≤ 核验日`。事件结束与报道发布均须满足数据库时滞，目前至少 90 天。 |
| `activityType` | 可空枚举。允许 `deployment` 已结束部署、`maintenance` 历史维护、`overhaul` 大修里程碑、`exercise` 历史演训、`ceremony` 历史典礼、`portVisit` 历史访问、`transition` 历史换舰交接。 |
| `mapRegionId` | 字符串或空。从 [区域目录](../data/history-regions.json) 原样复制现有键。只有原文支持该概略区域时才填。处理来自多个海域或来源仅描述舰队辖区的记录时，无法定位一个可靠概略区域就留空。 |
| `sourceId`、`originalUrl` | [来源目录](../data/sources.json)的 ID 及相应来源域名下的原始 HTTPS 资料链接。 |
| `affiliationZh`、`affiliationEn`、`affiliationUrl` | 两项双语文字加 HTTPS 证据链接。三项全填或全空。应为历史记录对应时点的行政隶属。任务编组、打击群或地理舰队辖区不能自动转为行政隶属。 |
| `checkedOn`、`reviewState`、`evidenceNote` | 日期、固定值 `pending`、必填字符串。摘要说明时间、概略区域与行政隶属等证据可在哪些原文段落核对。 |

### 有日期的完整名录 `rosterUpdates`

| 字段 | 类型和约束 |
| --- | --- |
| `asOf` | 来源名录对应日期，不得早于现有名录日期。同日名单的舷号集合不得改变。 |
| `hulls` | 单个字符串，使用英文逗号分隔全部舷号。舷号必须唯一并有档案。 |
| `sourceUrl`、`sourceDescriptionZh`、`sourceDescriptionEn` | 原始 HTTPS 链接及双语来源说明。 |
| `checkedOn`、`reviewState`、`evidenceNote` | 日期、固定值 `pending`、必填字符串。 |

一次最多一条有日期名录。只在来源支持完整清单时提供这一行。独立的当前名录核实结论通过另行审核维护。

## 运行时数据路径和结构

所有日期字面量均为字符串。日期时间使用带 `Z` 的 UTC ISO 8601。双语对象固定为 `{zh: string, en: string}`。

| 路径 | 用途和字段 |
| --- | --- |
| `data/fleet-config.json` | 维护者配置，`schemaVersion:1`、`hulls[]` 舷号、`countEvidence`（`asOf` 统计日、`reportDate` 发布日、`count` 统计艘数、`sourceUrl` 原文 HTTPS 地址、`table` 表号）。Work 交换包不修改此配置。 |
| `data/profiles.json` | `schemaVersion:1`、`snapshotDate`、`snapshotSourceUrl`、`freshnessDays` 正整数、`currentRoster`、`verifiedRoster`、`ships[]`。旧快照字段用于来源追溯。 |
| `data/public-history.json` | `schemaVersion:1`、`minimumDelayDays` 整数且 ≥90、`records[]`。正式库只含通过审核的历史证据。 |
| `data/sources.json` | `schemaVersion:1`、`sources[]`。来源项含 `id` 字符串、`name` 双语、`url` HTTPS、`access` 为 `accessible/limited/proxyDenied`、可空 `httpStatus/proxyStatus` 整数、`checkedAt` 日期、`nextStep` 双语、`endpoints[]`。入口对象含 `label` 双语、`url` HTTPS、可空 `httpStatus` 整数。以当前目录为准。 |
| `data/history-regions.json` | 以固定区域 ID 为键，值为 `name` 双语及 `bounds`。范围为两组浮点数组 `[[南界,西界],[北界,东界]]`，用于宽泛区域制图。Work 只引用已有 ID。 |
| `data/updates.json` | `schemaVersion:1`、`entries[]`。日志对象有 `id`、`date`、`type` 为 `data/verification`、`state` 为 `completed/blocked`、`sourceIds[]`、`summary` 双语。 |
| `data/archive-status.json` | `schemaVersion:1`、`databaseUpdatedAt` UTC 时间、可空 `lastSuccessfulRun`。云端记录含 `finishedAt` UTC 时间、`mode` 为 `collect/approve/rollback`、`url` GitHub 运行链接。 |
| `data/basemap.json` | 基础制图资源，`land` 是 GeoJSON FeatureCollection，`borders` 是 MultiLineString。 |
| `data/demo.json` | 独立演示，`mode:demo`、`statusDate` 日期、`shipStatuses` 舷号到 `deployed/training/maintenance/port/unknown` 的字典、`regions[]` 含 `id/name/bounds/period`。 |
| `archive/queue.json`、`archive/review.json` | 现有云端候选与审核申请。Work 数据包走独立的 `exchange_data.py` 路径。 |

**档案子结构**

- `ships[]` 为 `{id, fields}`。每个字段对象含 `value`（字符串、双语对象或 `null`）、`state`（`verified/pending`）、可空 `asOf`、可空 `verifiedAt`、`attemptedAt`、`sourceUrls[]`。新版导入可另有 `reviewer` 和 `evidenceNote`。字段名与模板的 `field` 枚举一致。
- `verifiedRoster` 含 `asOf`、`verifiedAt`、`sourceUrl`、`hulls[]`、`sourceDescription` 双语，可含 `reviewer` 和 `evidenceNote`。`currentRoster` 含 `state`、可空 `count`、可空 `verifiedAt`、`attemptedAt`、`sourceUrls[]`，可有 `referenceNotes[]`，元素为 `{date,url,label}`，其中 `label` 为双语。
- 新舰的未知字段保留 `value:null` 和 `state:pending`。正式默认舰队列表使用基础舰队配置；历史详情能读取全部已归档舰艇。

**历史子结构**

- 每条记录含 `id` 字符串、可空 `hull`、`title` 和 `region` 双语、`eventDate`、可省略 `eventEndDate`、`reportDate`、`sourceId`、`originalUrl` 和 `verification`。
- 可选 `activityType`、`mapRegionId` 与 `administrativeAffiliation: {zh,en,sourceUrl}`。网页用区域目录中心作为示意图标锚点，重叠图标作屏幕像素间距。记录本身不接受坐标字段。
- `verification` 含 `state:verified`、`verifiedAt`，导入时包含 `reviewer`、`checkedOn`、`evidenceNote`，现有 Actions 流程可有 `reviewDigest`。同一原始链接按规范化链接去重。已发布记录发生冲突需要人工处理。可为同一事件补齐原本为空的三个可选历史字段，已有审核指纹的记录继续走原审核流程。

导入工具校验字段、来源链接与域名、时间、时滞和重复项。资料语义、来源是否确实支持结论及行政隶属的判定由审核者查看原文。日期与字段有效性检查不代表原文获得实质核验。 [导入说明](work-data-import.md)

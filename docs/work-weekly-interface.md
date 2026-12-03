# Work 周度摘要接口

Work 每周核对最新一期 **USNI News Fleet and Marine Tracker**，按 [JSON 模板](../templates/weekly-summary.json) 生成一个完整的当期摘要。以原始报告发布日期为准，独立写明研究更新时间。提交前核实原文及两种语言的语义。文本使用自主撰写的研究摘要，保留原文链接。

| 字段 | 格式与规则 |
| --- | --- |
| `schemaVersion` | 整数 `1` |
| `issue.reportUrl` | `https://news.usni.org/YYYY/MM/DD/usni-news-fleet-and-marine-tracker-…` 的当期原文完整链接，使用干净 URL |
| `issue.reportDate` | 原始报道日期，`YYYY-MM-DD`，与 URL 日期相同 |
| `issue.updatedOn` | Work 实际更新摘要日期，`YYYY-MM-DD`，不早于报道日期且不能晚于当前日期 |
| `issue.summary.zh`、`issue.summary.en` | 非空纯文本，每种语言最长 1800 字符。仅摘要当期一般性信息。省略尚未满足时滞的舰艇位置、可推算位置的线索和航线信息。报道未提及舰艇时省略其活动状态 |
| `issue.regions` | 可为空的数组。只有原文已发布至少 90 天时才可填写，区域必须由同一期原文支持 |
| `regions[].hull` | 仅可使用 [基础舰艇库](../data/base-fleet.json) 已列舷号，每艘最多一条 |
| `regions[].regionId` | [固定宽泛区域表](../data/map-regions.json)中的键。省略依据不足、无法与宽泛区域可靠对应或只获精确地点的条目 |
| `regions[].eventDate` | 原报告支持的资料日期，`YYYY-MM-DD`，不得晚于原始报道日期 |

常规周报发布未满 90 天时请提交 `"regions": []`。原期达到时滞后，仅在重新核对该期且它仍适用时，才通过独立审核补充该期区域。每次交付都完整替换前台上一期。确认无法访问原文时暂停提交。候选不包含旧期合并内容、坐标、港口进出时间、航向、预估目的地或基础档案更新。

交付文件名为 `YYYY-MM-DD.json`，与 `reportDate` 一致。具有 GitHub 写入工具时，从目标分支建立 `weekly-candidate/<批次>`，只新增 `candidates/weekly/YYYY-MM-DD.json`，然后创建候选 PR。只有只读权限时，将 JSON 交给管理员上传。本产品的周报接口与封存的历史 Work V2 接口独立。

[提交、审核与回退操作](weekly-summary.md)

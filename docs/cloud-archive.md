# 云端历史资料归档操作说明

归档由 GitHub Actions 的 `carrier-archive` 工作流执行。它使用公开来源和 Python 标准库，权限为仓库内容只读。工作流只生成归档下载包，正式资料在独立审核后才通过 Git 提交进入网页。仓库当前仍使用开发分支和草稿 PR，GitHub Pages 未启用。

## 在当前草稿 PR 上试跑

1. 打开仓库的 **Actions → carrier-archive**，或打开现有 PR 的 **Checks**。该开发分支更新后，PR 事件会尝试运行采集与测试。运行详情中可查看日志和结果摘要。
2. 选择已有运行右上方的 **Re-run all jobs** 可手动重复同一提交的试跑。首次运行前，如果界面提示审批，仓库负责人可在运行详情中审阅并点击 **Approve and run**。
3. 成功运行底部的 **Artifacts** 中有 `carrier-archive-运行编号-尝试编号`。下载并解压后，`run.json` 是运行日志，`candidates.json` 是待审核候选，`status/data/archive-status.json` 可单独归档这次成功运行。

GitHub 的 **Run workflow** 按钮要求同一工作流已经存在于默认分支。本阶段按要求不合并 `main`。在默认分支已有该工作流之前，请使用 PR 自动试跑或 **Re-run all jobs**。这类试跑只采集候选和检查状态。

## 手动模式

默认分支可识别该工作流后，在 **Actions → carrier-archive → Run workflow** 中选择目标开发分支，再选择模式。

| 模式 | 操作 | 输出 |
| --- | --- | --- |
| `collect` | 直接运行 | 读取队列中已人工注明事件日期的公开文章，抽取标题与原始发布日期，对照时滞和正式库去重，输出待审核候选。也检查 RSS 可读性和条目数。 |
| `approve` | 打开候选的原文，核对舰艇、事件与报道日期、中文标题和概略区域。将审核通过的候选完整指纹粘贴到 `review_digest` 后运行。 | 重新读取原文并核对指纹，保存触发者与审核日期，输出待审核导入的三个 JSON 文件。 |
| `rollback` | 在 **Commits** 找到可用历史版本，复制完整的 40 位 SHA 到 `rollback_sha`。 | 验证提交为当前分支祖先且旧历史库符合现行发布规则后，生成回退稿、日志和状态。不重置 Git 分支。 |

采集队列在 `archive/queue.json`。新增队列条目时，先依据原文填入已结束事件的日期和宽泛区域 ID，再提交独立审核。缺少事件日期的 RSS 条目不会成为候选；发稿日期与事件日期均须满足正式库当前的至少 90 天时滞。RSS 只作来源检查与人工发现入口。系统保存原始报道链接与必要字段，避免转载正文、图片和精确地理信息。

## 导入结果与回退

1. 在 GitHub 中确认整次运行成功，下载产物。导入审核稿或回退稿前，比较 `run.json` 的 `baseCommit` 与目标开发分支。审核期间若数据已更新，请在最新提交上重跑，避免覆盖他人的改动。PR 试跑的 `baseCommit` 是 GitHub 的合并测试提交，只用于参考。
2. `approve` 或 `rollback` 的结果在 `reviewed/data/`。将其中的 `public-history.json`、`updates.json` 和 `archive-status.json` 放入一个开发分支 PR，审阅差异后提交。回退稿只恢复历史公开记录，保留舰艇档案及现有更新日志，并追加回退记录。
3. 如只归档一次成功采集，从 `status/data/archive-status.json` 复制 `lastSuccessfulRun` 到当前开发分支的状态文件，保留已有数据库更新时间。网页显示最近一条已导入的成功运行时间和链接；尚未导入时显示「尚未归档成功运行记录」。时间以 UTC 保存，网页按 UTC+8 展示。
4. 如果来源拒绝访问、超时、缺少必要元数据或返回格式变化，任务会失败并输出 `run.json` 和 Actions 日志。任务不修改上次有效数据库或成功运行时间。本轮出现来源错误后会停止向该来源发后续请求。

## 开发者本地验证

在仓库根目录运行以下命令。输出目录必须在项目外。

```sh
node --test
python3 -B -m unittest discover -s tests -p 'test_*.py'
python3 scripts/archive_ops.py validate
python3 scripts/archive_ops.py collect --output "$(mktemp -d)"
```

本地测试不产生 GitHub Actions 成功运行记录。以 API 获取资料属于未来选项，本流程无需 API 密钥、额外服务器或付费 API。

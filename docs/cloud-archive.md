# 中文日常维护操作手册

维护工作只在 `carrier-tracker-dashboard` 分支和现有草稿 PR 上进行。网页只加载 `data/` 中的正式数据。GitHub Actions 使用仓库只读权限，产生候选、审核稿或回退稿，不用配置密钥或购买服务器。

## 手动运行和查看日志

1. 打开[仓库 Actions](https://github.com/ZXZQ600030/us-navy-carrier-tracker/actions) 或[草稿 PR 的 Checks](https://github.com/ZXZQ600030/us-navy-carrier-tracker/pull/1/checks)，选择 **carrier-archive**。
2. 在已有运行右上方选择 **Re-run all jobs**，可重跑同一提交的任务。若运行需要审批，仓库负责人先检查触发分支，再选择 **Approve and run**。
3. 打开运行的 **Summary** 看结果。展开 **archive** 查看具体步骤。结果为绿色时，在 **Artifacts** 下载名为 `carrier-archive-运行编号-尝试编号` 的 ZIP。运行失败时检查 ZIP 内的 `run.json` 或步骤日志。暂时不可访问的来源不需要反复重跑。
4. `run.json` 中的 `candidateCount` 是待审条数，`duplicate` 是已跳过的重复项，`deferred` 是暂未达到时滞，`error` 说明失败原因。来源故障、格式变化或生成导入稿失败均保留上次有效数据和时间。任务不会自动提交任何文件。

## 定时执行

工作流配置每周一 **北京时间 10:23（UTC 02:23）** 执行一次只读采集。GitHub 只从默认分支加载定时任务和 **Run workflow** 入口。当前 `main` 中没有此工作流，定时任务尚未启用。当前可用 PR 试跑和 **Re-run all jobs**。将来默认分支包含工作流后，**Run workflow** 可选择开发分支及 `collect`、`approve` 或 `rollback` 模式。GitHub 的定时触发可能排队或延迟。

## 审核一条候选记录

1. 解压成功运行的产物，打开离线审核工具 `review.html`。在 **选择归档包中的 candidates.json** 处选择同名文件。此步骤只在本机读取文件。
2. 选择一条候选，点击 **打开原始报道**。逐项核对舰艇、事件及日期、报道发布日期、中文标题、概略区域和至少 90 天的时滞。确认后勾选同意，点击 **下载审核申请**，得到 `review.json`。
3. 打开 GitHub 仓库，切换到 `carrier-tracker-dashboard` 分支并进入 `archive` 文件夹。选择 **Add file → Upload files**，上传 `review.json`，确认路径为 `archive/review.json` 后提交到该分支。浏览器如果重命名了文件，请先改回 `review.json`。
4. 查看现有 PR 的新一次 **carrier-archive** 运行。工作流会重新读取来源并校验候选指纹，记录 GitHub 触发人，然后生成审核稿。原文变化导致指纹不匹配时，删除旧申请，重新采集并核对新候选。已经导入的申请重复执行时会报告 `already-imported`，不会重复录入。

来源队列是 `archive/queue.json`。RSS 只用于发现资料与检查访问。准备新增候选时，先据原文确认已结束事件与宽泛区域，再提交队列条目。发稿日期和事件结束日期均须已满至少 90 天。详情只保存必要字段和原文链接。

## 更新正式数据库

1. 下载成功审核或回退运行的产物，打开 `run.json`，确认 `baseCommit` 仍是开发分支最新提交。若已更新，先在最新提交上重跑相同申请。
2. 检查 `reviewed/data/` 中的 `public-history.json`、`updates.json` 和 `archive-status.json`。在 GitHub 中切到同一开发分支，进入 `data` 文件夹，用 **Add file → Upload files** 一次上传这三个文件。
3. 上传前核对回退目标或所选候选。提交后在草稿 PR 的 **Files changed** 查看差异。正常审批只新增所选记录。更新后浏览新版预览，并移除 `archive/review.json`，使后续 PR 试跑回到采集模式。
4. 如只记录一次成功采集，更新 `archive-status.json` 中的 `lastSuccessfulRun`，保留数据库更新时间。页面显示已归档的成功时间和运行链接，采用北京时间。日志和时间不会因一次失败运行而被清空。

新资料外部补充可通过[Excel 或 JSON 模板](../templates/)交付给档案审核者。模板以 `pending` 状态收集证据，不能作为正式网页数据库直接上传。历史记录进入正式库前须阅读原文，舰艇档案按字段审核。

## 回退历史版本

1. 在开发分支 **Commits** 中找到最后一个正常版本，打开该提交并复制完整 SHA。
2. 在离线审核工具的 **申请历史库回退** 填入 SHA，确认后下载回退申请。按审核流程上传到 `archive/review.json`，等待 Actions 验证。
3. 成功后下载回退稿。检查历史资料的增删，按上节一次导入三个文件。回退只恢复历史资料，保留舰艇档案、原有更新日志与 Git 提交历史。回退后移除本次申请文件。

本地开发验证仍可用 `node --test`、`python3 -B -m unittest discover -s tests -p 'test_*.py'` 及 `python3 scripts/archive_ops.py validate`。

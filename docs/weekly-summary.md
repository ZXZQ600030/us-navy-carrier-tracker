# 周报自动校验、更新与回退

基础舰艇档案在 `data/base-fleet.json`。只有所有者明确授权后才通过独立 PR 修改。日常维护使用 [Work 周报接口](work-weekly-interface.md) 和 [JSON 模板](../templates/weekly-summary.json)。周报只替换 `data/weekly-summary.json`，其中文、英文、发布日期、更新时间和地图区域始终来自同一期。

1. **接收候选。** 从目标分支创建 `weekly-candidate/<批次>`，只新增 `candidates/weekly/YYYY-MM-DD.json`，以目标分支为 base 创建 PR。Work 无 GitHub 写入权限时，由管理员在网页选对应分支、进入候选目录并用 **Add file → Upload files** 上传。正式运行的目标为 `main`，PR #2 审核期间使用 `v1.1-verified-data`。
2. **查看校验。** 默认分支取得此工作流后，候选 PR 会自动执行 **USNI Weekly Summary**。在开发分支预验收可从 **Actions → Run workflow** 选择开发分支和 `weekly-validate`，填写完整的 `candidate_sha`。查看摘要中的来源、日期、地图条目和数据指纹。失败时从最新目标分支重做候选或补正资料。
3. **审核原文。** 仓库所有者核对原始链接、刊期、双语摘要、舰艇与区域出处。自动程序检查结构、URL、日期、地域键和时滞。查证原文、语义和来源真实性由审核人完成。
4. **批准更新。** 所有者在同一分支手动运行 `weekly-approve`，填写报告中的 `candidate_sha`、`base_sha`、`digest`。打开运行摘要中的 **打开周报数据 PR**，核实只变更 `data/weekly-summary.json` 且基线仍有效，再合并数据 PR。关闭候选 PR。目标为 `main` 时，现有 Pages 从人工合并的提交自动构建。
5. **回退。** 在目标分支的 Commits 页面复制已知有效版本的完整 SHA。所有者运行 `weekly-rollback`，在 `base_sha` 填当前目标分支 SHA，`rollback_sha` 填有周报文件的祖先版本 SHA。核对生成的数据 PR 再合并。回退至初始 `null` 时显示等待首期获批摘要。
6. **失败或同一候选重复提交。** 自动任务不直接写目标分支。网页会继续使用上一期有效数据，日期仍为该期的实际报道日期和研究更新时间。更新同一期可使用审核后的修订，但旧刊期只能通过专用回退流程恢复。

候选校验以只读令牌读取 JSON，并执行基线中的可信代码。只有仓库所有者可从指定分支批准或回退。发布任务使用短期的 `GITHUB_TOKEN` 创建独立数据分支，无需配置用户令牌或存储密钥。Work 可用只读连接器研究资料并由管理员上传；需直接提交时，仅授予指定仓库 Contents 写入权，只有需要 Work 创建候选 PR 时才另授 Pull requests 写入权。

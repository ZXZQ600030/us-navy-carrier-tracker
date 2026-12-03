# Work 候选数据

每个候选分支仅新增一个 V2 JSON 包，路径为 `candidates/work/<批次>.json`。文件名使用小写英文字母、数字和连字符。保留所有条目的 `reviewState: pending`。

向当前数据维护分支发起 PR 后，在 Actions 中查看校验与差异。批准后由工作流生成独立的导入分支。候选 PR 保持待审，可在正式导入完成后关闭。[操作说明](../../docs/work-github-maintenance.md)

# Work 数据导入和回退

Work 交付的 JSON 或 Excel 是待审数据包。把文件交给 Codex 或有仓库权限的审核者。现有的 RSS 和 GitHub Actions 候选审核流程继续运行，两条流程都由人工确认原文。

日常 JSON 候选包可在 GitHub 上完成校验、审批和入库。本文也提供本地验证、离线导入和回退命令。[Work 与 GitHub 日常维护](work-github-maintenance.md)

## 导入新数据

1. 在当前开发分支保存或下载 Work 的交付包。优先用 JSON，Python 标准库可直接读取。选择 XLSX 时，维护环境需要 `openpyxl==3.1.5`。空白模板用于填写，校验器会拒绝没有记录的交换包。
2. 运行校验。输出的 SHA-256 对应规范化后的单个数据包，并列出预计变化的文件。例如：

   ```sh
   python3 -B scripts/exchange_data.py validate /tmp/work-update.json
   ```

3. 审核者从原始链接复核来源、日期、区域及行政隶属。批准后用自己的 GitHub 用户名和上一步原样复制的指纹生成快照目录。输出目录必须不存在。指纹与当前数据包不符时校验失败。

   ```sh
   python3 -B scripts/exchange_data.py import /tmp/work-update.json \
     --reviewer YOUR_GITHUB_LOGIN --approve REVIEWED_SHA256 \
     --output /tmp/work-reviewed
   ```

4. 确认快照基于当前数据，打开暂存目录里的四份 JSON 检查差异。校验失败或快照已过期时，继续使用原数据库。

   ```sh
   python3 -B scripts/exchange_data.py check-stage /tmp/work-reviewed
   ```

5. 将快照里的 `data/profiles.json`、`data/public-history.json`、`data/updates.json`、`data/archive-status.json` 一次提交到开发分支。GitHub 网页中可进入对应分支的 `data` 文件夹并选择 **Add file → Upload files**，同时上传四个文件并提交。Codex 也可以代办并执行测试。查看 PR 的文件差异与预览，经审核合并后，GitHub Pages 使用新的静态 JSON。
6. 单文件离线预览是生成当时的数据快照。完成数据导入后，可用 README 中的预览生成命令重建文件。动态网站通过独立 JSON 读取新数据。

校验和暂存步骤只写新目录。四份数据作为同一个 Git 提交交付，旧网页保持上一个有效版本直至审核及发布。重复提交相同记录不重复入库。重复 URL 指向不同事实时停止导入。现有数据库变化后重新校验，并生成新快照。

## 基础舰队名录

`data/fleet-config.json` 是首页的基础名录，当前包括 CVN-68 至 CVN-78。CBO 以 2026-11-01 为统计时点确认 11 艘，报告于 2026-11-19 发布。平时按新增证据做增量更新。出现正式服役、退役或其他有证据的名录变化时，单独审核并提交配置修改。有日期的 Work 名录继续按现有 V2 接口入库，其证据与页面配置各自保存。 [CBO 原报告](https://www.cbo.gov/system/files/2026-11/62884-shipbuilding.pdf#page=11)

2026-12-02 Work 首批包的 75 条档案字段和 12 条历史资料经确认导入。V2 复核子集 SHA-256 为 `c69e4cd32d525b50250c945fe248382eee6b0ca9eb5ce6115a64a89607d69328`。2026-06-11 逐舰名录继续待补证，海军 PDF 原件访问返回 503。 [后台待审记录](../archive/pending-work-roster-20261202.json)

## 恢复历史版本

在开发分支的 GitHub **Commits** 中找到上一版有效的提交，复制完整的 40 位 SHA。使用祖先提交，目标须有兼容的资料文件。

```sh
python3 -B scripts/exchange_data.py rollback FULL_GIT_SHA \
  --reviewer YOUR_GITHUB_LOGIN --output /tmp/work-restored
python3 -B scripts/exchange_data.py check-stage /tmp/work-restored
```

这会从指定提交恢复舰艇档案、历史记录和 Work 批次地图范围，生成新的数据库日期和回退日志，并保留云端任务时间。按导入步骤一次提交四份 JSON，代码和 Git 历史仍可追溯。基础舰队配置如需恢复，单独审核有效的 Git 版本。只恢复旧 Actions 历史库的方式仍见 [云端归档说明](cloud-archive.md)。

# Work 与 GitHub 日常维护

Work 整理公开资料并交付 V2 JSON。GitHub Actions 校验候选文件并生成差异。管理员审阅原始证据，批准后由 Actions 生成独立的数据分支。管理员合并该分支的入库 PR 后，现有 GitHub Pages 会按 `main` 的更新自动部署。

当前 V1.4 验收使用 `v1.1-verified-data`。合并 PR #2 前，目标分支选 `v1.1-verified-data`，用 **Run workflow** 手动校验。默认分支取得新版工作流后，候选 PR 才会自动触发校验。V1.4 经批准上线后，日常使用 `main`。本文中的 PR 合并是日常发布步骤，V1.4 验收期间无需合并。

## 1. 提交候选包

给 Work [V2 接口说明](work-data-interface.md)、[研究任务](work-research-task.md)和 [V2 JSON 模板](../templates/data-import.json)。三类记录分别放在 `profileUpdates`、`historyRecords`、`rosterUpdates`，每条保持 `reviewState: pending`。提交前确认原文链接可公开分享，历史活动已经结束，而且活动结束和原始报道均至少过去 90 天。区域依据不足时，`mapRegionId` 填 `null`。

1. 在 GitHub 的 **Code** 页面选择当前目标分支，从它创建 `work-candidate/2026-12-03-01` 一类的新分支。
2. 进入 `candidates/work/`，点击 **Add file → Upload files**，上传一个小写文件名的 V2 JSON，大小不超过 2 MB。每批只新增此文件。候选包会出现在 GitHub 仓库中，上传前请删除个人联系方式、凭据和非公开资料。
3. 从候选分支创建 PR，**base** 选当前目标分支。这个 PR 用于查看 Work 的原始输入，可在入库后关闭。

ChatGPT 的内置 GitHub 连接器用于读取仓库。使用该连接器时，由管理员按上述步骤上传。如果 Work 另有授权的 GitHub 写入工具，可以由 Work 完成以上三步。[ChatGPT GitHub 连接器说明](https://help.openai.com/en/articles/11145903-connecting-github-to-chatgpt)

## 2. 查看自动校验和差异

在 **Actions → carrier-archive** 打开对应候选提交的运行，查看 **Summary**。摘要显示新增记录、补证记录、档案字段、名录变化和三项审核值。**Artifacts → work-review-…** 提供 `report.json`（含变更舷号、字段、来源）和 `candidate.json`（规范化候选包）。校验失败时，打开失败步骤查看原因，修正原候选 PR 后会重新校验。

如果没有自动运行，可用 **Run workflow** 手动启动，选择当前目标分支，`mode` 选 `work-validate`，`work_candidate_sha` 填候选 PR 最新提交的完整 SHA。若报告显示目标分支已前进，请将候选资料提交到从最新目标分支创建的新候选分支，再校验。一次有多个待审候选时，建议逐批处理。

状态为“重复资料或无实质变化”时，可关闭候选 PR。格式通过表示字段、日期、重复、冲突、链接格式和历史来源域名通过程序检查。来源真实性、文章内容与舰艇、日期和区域的对应关系由审核人确认。遇到站点限制或证据不足，保留待审并让 Work 补证。

## 3. 批准并更新数据库

1. 打开有实质变化的报告，按 `report.json` 标出的记录或字段核对 `candidate.json` 中的对应条目和原始报道。需要排除某条时，先从候选 JSON 移除，再用新报告审核整包。
2. 仓库所有者使用本人账户，在 **Actions → carrier-archive → Run workflow** 选择当前目标分支，`mode` 选 `work-approve`。复制同一份报告中的 `candidate_sha`、`base_sha`、`packet_digest`，分别填入 `work_candidate_sha`、`work_base_sha`、`work_packet_digest`。
3. 在批准运行的摘要中点 **打开数据 PR**。检查目标分支、基线及 **Files changed**，应只有 `data/` 下的正式数据库文件和 `archive/work-imports/<指纹>.json` 审核凭据。确认目标分支仍与审核基线一致，再合并该入库 PR。基线有变化时重新校验及批准。完成后关闭原候选 PR。
4. 正式运营时，确认 **Actions → pages build and deployment** 成功并核对网页。Pages 当前从 `main` 根目录部署。GitHub Actions 的内置令牌生成的是准备分支，真正发布来自管理员合并入库 PR。更新停留在开发分支时，正式网站继续提供上一个 `main` 版本。[GitHub Pages 发布来源说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

批准任务重新验证候选提交、基线和指纹，只在全部验证、暂存和数据库测试通过后创建入库分支。已入库批次的指纹永久保存在审核记录中。同一批次再次提交、记录内容重复或当前资料无变化时，程序不会重复入库。若已经生成入库分支，请使用第一次成功运行中的链接。程序可以检测远端已前进，但目标分支也可能在入库 PR 打开后继续变化。建议启用要求分支保持最新的合并规则，并在合并前以审核基线为准。

数据库会保留原始公开资料、审批记录和更新时间。地图只纳入最近获批 Work 批次中有逐舰档案或历史条目的舰艇，为每艘选取日期最新、已核验且有概略区域依据的一条记录。报告会标出地图范围的变化，即使舰艇档案和历史事实本身没有变化。整份名录不等同于逐舰活动证据。档案详情将未提及舰艇标为「未部署」，有合格地图记录的标为「部署中」，已提及但缺少合格区域依据的标为「待核实」。这些字样是 Work 批次的历史地图分组。全部基础档案和历史资料继续保留，Excel 继续读取正式库。

## 4. 失败处理与回退

- **校验、批准或分支创建失败**。查看运行摘要、失败步骤和对应报表。当前数据库和 Pages 发布不受影响。修正候选资料或从最新目标创建候选分支后重新校验。
- **入库后发现一批有误**。打开该批次的入库 PR，使用 **Revert** 创建一个回退 PR，核对其数据差异再合并。为保留审批凭据并防止原候选误重入，可由管理员在最终回退 PR 保留 `archive/work-imports/<指纹>.json`，并记录回退原因。若后续批次已改过同一字段，先比较差异，再有选择地回退。
- **恢复过去版本的档案、历史库和地图范围**。仓库所有者打开 **Actions → carrier-archive → Run workflow**，选择当前目标分支和 `work-rollback`。`work_base_sha` 填目标分支最新提交的完整 SHA，`rollback_sha` 填要恢复的祖先版本完整 SHA。打开摘要中的数据 PR，核对快照再合并。已有更新日志与 `archive/work-imports/` 审核记录继续保留。旧版本如果没有获批批次，地图空置。若需要恢复曾撤回的数据，制作包含经复核证据的新候选包。[本地回退方法](work-data-import.md)
- **Pages 部署失败**。查看 Pages 部署运行日志。在 GitHub 上运行或重跑对应部署，确认目标为 `main`，并核对部署完成后的页面。必要时用回退 PR 恢复数据。

## 5. 权限配置

Work 只需读公开资料及模板。如果要让它直接提交候选，优先使用仅安装到此仓库的 GitHub App，开启 `Contents: Read and write` 以创建候选分支和文件。只有需要 Work 自己发候选 PR 时，才同时开启 `Pull requests: Read and write`。账户应保持对目标分支的最小权限。仓库级 `Contents: write` 无法单独限定目录，管理员应使用分支规则限制直接写目标分支，限制审批和合并，并根据账户权限限制 `work-release/*` 分支的创建。Work 不需要 Actions 写权限、工作流编辑权限、Pages 权限或管理员权限。[GitHub App 权限](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/choosing-permissions-for-a-github-app) · [分支保护](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)

候选校验使用只读的内置 `GITHUB_TOKEN`，只从可信目标分支运行代码，从候选提交读取 JSON。批准任务只接受仓库所有者从指定目标分支手动发起，使用该任务的 `contents: write` 创建单独的入库分支。无需配置访问令牌或仓库密钥。若不适合给 Work 此仓库的写权限，可让 Work 从 fork 提交候选 PR，或仅生成 JSON，由管理员上传。[手动运行工作流权限](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)

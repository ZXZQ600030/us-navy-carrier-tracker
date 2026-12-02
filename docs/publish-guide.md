# 中文正式发布操作手册

本仓库 `ZXZQ600030/us-navy-carrier-tracker` 当前为 **公开仓库**。访客现在可以浏览或复制公开源码、数据、开发分支和 PR。GitHub Pages 当前尚未启用。启用后，网站可由任何有互联网访问权限的人打开，网页和下载的公开数据无需登录。

## 发布前审批

1. 下载新版交互预览核对信息展示。检查 Logo、中文和英文、手机布局、地图、历史查询、来源链接和 Excel。
2. 阅读[待核实清单](pending-verification.md)和[问题与风险](release-risks.md)。核对使用的品牌素材适用于公开展示，确认原文引用、时滞、待核实标识及历史 Git 作者信息的公开范围。
3. 打开[草稿 PR #1](https://github.com/ZXZQ600030/us-navy-carrier-tracker/pull/1)，确认拟发布的提交及测试已验收。只有负责人明确批准正式发布后，才继续以下步骤。

如需让今后通过 GitHub 网页创建的提交使用无回复地址，在个人 **Settings → Emails** 启用 **Keep my email addresses private**。该设置不修改旧提交。

## 批准后的发布步骤

1. 在 PR 中选择 **Ready for review**。审核通过后，使用 **Create a merge commit** 合并到 `main`，以保留开发提交和资料沿革。确认最终改动与批准内容一致。
2. 在仓库打开 **Settings → Pages**。在 **Build and deployment** 的 **Source** 中选择 **Deploy from a branch**，将分支选择为 **main**、目录选择为 **/ (root)**，然后点击 **Save**。
3. 在 **Actions** 查看 Pages 构建和部署结果。状态成功后回到 **Settings → Pages**，用 **Visit site** 打开实际发布地址。默认项目地址通常为 `https://zxzq600030.github.io/us-navy-carrier-tracker/`，以页面设置显示的地址为准。
4. 用无痕窗口和手机再验收一次。重点确认所有相对路径均可加载、默认地图为太平洋居中、Logo 完整、真实历史与演示资料有明确区分、Excel 可下载。可再点一个原文链接，区分源站故障与本站加载问题。
5. 发布后的资料更新使用[日常维护手册](cloud-archive.md)。若需撤回已发布版本，优先提交经审核的恢复版本。必须立即停止网站服务时，负责人可在 **Settings → Pages** 使用 **Unpublish site**。网站撤下不会改变公开仓库的访问范围。

本次验收只在本地模拟 Pages 的项目子路径，线上部署仍等待明确授权。仓库没有自动发布网站的工作流。

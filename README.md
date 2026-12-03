# US Navy Carrier Tracker

美国海军航母公开资料研究仪表盘。默认中文，可切换英文。首页提供基础舰队档案、汇总表及历史地图，历史查询从导航进入。地图支持拖动、缩放和舰艇标识弹窗，点击「重置视图」返回太平洋居中、欧亚大陆在左、美洲大陆在右的概览。

## 数据口径

首页舰队规模和舰艇档案由 `data/fleet-config.json` 的舷号配置决定。只有取得正式服役、退役或其他名录变化的证据时，才专项审核并修改该配置。统计依据的日期与原文链接随配置保存。数据库更新时间来自独立的 `data/archive-status.json`。

初始地图每舰显示一个标识，采用最近一条满足时滞、已通过核验且有概略区域依据的记录。舰名、舷号和活动类型可缩小地图与档案范围。Excel 导出完整资料。独立演示和模拟审阅版本有明确标识。

| 文件 | 用途 |
| --- | --- |
| `data/fleet-config.json` | 基础舰队舷号与有日期的规模证据 |
| `data/profiles.json` | 历史名录和逐字段来源、核验状态与日期，以及当前名录核验结果 |
| `data/public-history.json` | 经公开发布的历史资料，按核验状态和时滞控制展示 |
| `data/history-regions.json` | 经历史记录引用的宽泛地理区域 |
| `data/demo.json` | 演示状态和概略地图区域 |
| `data/sources.json` | 来源和访问检查结果 |
| `data/updates.json` | 后台数据更新日志 |
| `data/archive-status.json` | 数据库最近更新时间及归档运行记录 |

历史记录字段、核验覆盖及缺口详见[来源访问评估](docs/source-access.md)和 [V1.1 数据核验](docs/v1.1-data-review.md)。

## 开发与验证

网站使用 HTML、CSS、JavaScript、Leaflet 和 fflate，无需数据库、密钥、第三方地图服务或构建步骤。地图底图来自 Natural Earth 1:110m，经 world-atlas 转换；底图边界仅供地理参考。随项目提供的依赖附各自许可证。

在仓库根目录启动本地服务，随后在运行服务的电脑上访问 `http://127.0.0.1:3000/`。

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

使用 Node.js 20 或以上运行测试。

```sh
node --test
```

### 独立离线预览

下列命令生成一个 HTML 文件，包含页面、原始 Logo、Leaflet 底图及当前 JSON 数据。用浏览器打开该文件即可离线查看，外部报道链接仍需要联网。预览文件是生成时的数据快照。

```sh
npm exec --yes --package=esbuild@0.27.3 -- node scripts/build-preview.mjs /tmp/carrier-tracker-preview.html
```

GitHub Pages 继续直接使用仓库中的 `index.html` 和 JSON。若某个外置文件无法加载，网页会标出受影响的内容。控制台会保留文件名及具体 HTTP 或解析错误。

## GitHub Pages 部署

未来如需上线，审核并合并开发分支后，可在仓库的 **Settings → Pages** 选择 **Deploy from a branch**，设置为默认分支和 **/ (root)**。现有正式站从 `main` 根目录发布。V1.1 开发分支和草稿 PR 不触发正式站更新。

## Work 数据交换

- [数据库接口说明书](docs/work-data-interface.md)与 [Work 标准研究任务](docs/work-research-task.md)
- [JSON 模板](templates/data-import.json)与 [Excel 模板](templates/data-import.xlsx)
- [数据验证、导入及回退操作说明](docs/work-data-import.md)
- [Work 与 GitHub 日常维护](docs/work-github-maintenance.md)

## 云端资料归档

GitHub Actions 提供只读采集、候选审核、运行日志和历史库回退稿。使用方法见[云端历史资料归档操作说明](docs/cloud-archive.md)。

## 验收与交接

- [待核实数据清单](docs/pending-verification.md)和[导入模板](templates/)
- [日常维护操作手册](docs/cloud-archive.md)
- [正式发布操作手册](docs/publish-guide.md)与[风险清单](docs/release-risks.md)

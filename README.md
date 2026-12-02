# US Navy Carrier Tracker

美国海军航母公开资料研究仪表盘。默认中文，可切换英文。舰艇卡片、汇总表、模拟状态筛选与历史查询共用同一网页。地图支持拖动、缩放和区域聚焦，点击「重置视图」返回太平洋居中、欧亚大陆在左、美洲大陆在右的概览。

## 数据口径

2025-01-01 为舰艇档案底稿的历史快照日期。已补充部分字段的有效来源和原文日期，其余字段沿用底稿并标为待核实。当前正式现役名录、总数及各舰正式现役情况仍待核实。页面分别展示来源日期、核实日期和尝试日期，资料超过 365 天时会提示过期。

地图的四个历史区域和卡片上的状态均为演示数据。历史查询默认显示经过核验且满足时滞的公开记录。可切换到独立的演示记录。「导出 Excel」下载完整舰艇档案、逐项核验记录、公开历史、演示记录及数据口径五张工作表，结果不受页面筛选影响。

| 文件 | 用途 |
| --- | --- |
| `data/profiles.json` | 历史名录和逐字段来源、核验状态与日期，以及当前名录核验结果 |
| `data/public-history.json` | 经公开发布的历史资料，按核验状态和时滞控制展示 |
| `data/demo.json` | 演示状态和概略地图区域 |
| `data/sources.json` | 来源和访问检查结果 |
| `data/updates.json` | 数据更新日志 |

历史记录字段及后续接入方案见[来源访问评估及维护说明](docs/source-access.md)。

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

## GitHub Pages 部署

未来如需上线，审核并合并开发分支后，可在仓库的 **Settings → Pages** 选择 **Deploy from a branch**，设置为默认分支和 **/ (root)**。本阶段未执行部署。

## 云端资料归档

GitHub Actions 提供只读采集、候选审核、运行日志和历史库回退稿。使用方法见[云端历史资料归档操作说明](docs/cloud-archive.md)。

## 验收与交接

- [待核实数据清单](docs/pending-verification.md)和[导入模板](templates/)
- [日常维护操作手册](docs/cloud-archive.md)
- [正式发布操作手册](docs/publish-guide.md)与[风险清单](docs/release-risks.md)

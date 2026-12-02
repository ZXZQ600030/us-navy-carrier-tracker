# US Navy Carrier Tracker

美国海军航母公开信息监测平台的第一阶段演示版。默认中文，可切换英文。包含舰艇状态统计、全球交互式地图、舰艇卡片、汇总表和详情。地图支持拖动、双击缩放、加减按钮和手机双指缩放。选择历史区域可聚焦，点击「重置视图」可返回太平洋居中、欧亚大陆在左、美洲大陆在右的概览。

## 数据口径

- 舰艇档案以 **2025-01-01** 为历史名录快照日期，涵盖当时的 11 艘现役航母。母港等字段按历史口径展示。
- 五种状态和四个 2024 年地图区域均为**演示值**。区域与具体舰艇无关联。状态和地图均不用于判断真实舰艇部署。舰艇详情中的美国海军舰艇登记册链接用于查阅舰艇档案。
- `data/fleet.json` 保存中英文档案、演示状态、资料日期、官方参考链接和历史区域示例。`data/basemap.json` 使用 Natural Earth 的 1:110m 底图，经 `world-atlas` 2.0.2 转为 GeoJSON，并修正了日期变更线处的陆地边界。底图边界仅供地理参考。
- 网站使用 HTML、CSS、JavaScript 和随站点提供的 Leaflet 1.9.4，无需 API 密钥、数据库、第三方地图服务或构建步骤。Leaflet 和底图数据的许可证随文件保留。

## 开发与验证

在仓库根目录执行以下命令，然后用运行该命令的电脑上的浏览器访问 `http://127.0.0.1:3000/`。JSON 需要由 HTTP 提供，直接打开源码目录内的 `index.html` 可能无法加载数据。

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

使用 Node.js 20 或以上运行档案、地图边界和演示数据测试。

```sh
node --test
```

## 发布到 GitHub Pages

1. 将改动提交到 GitHub。使用功能分支时，先创建拉取请求（Pull Request），审核后合并至 `main`。
2. 打开仓库的 **Settings → Pages → Build and deployment**。
3. 在 **Source** 选择 **Deploy from a branch**，选中 `main` 和 **/ (root)** 后保存。
4. 部署完成后，在 **Settings → Pages** 里点击 **Visit site**。页面可用性及访问权限取决于仓库的 GitHub Pages 设置。

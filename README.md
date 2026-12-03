# US Navy Carrier Tracker

美国海军航母公开资料研究网页。默认中文，可切换英文。保留中信证券 Logo、深色界面、太平洋居中地图和舰艇档案。

| 前台模块 | 数据文件 | 更新方式 |
| --- | --- | --- |
| 基础舰艇数据库 | `data/base-fleet.json` | 固定保留 CVN-68 至 CVN-78。经所有者明确授权后单独更新。Excel 仅导出基础字段 |
| USNI 周度研究摘要 | `data/weekly-summary.json` | Work 提供当期摘要，经 Actions 校验及所有者批准后整期替换 |

只有原始报告满足 90 天时滞且当期原文明确支持的宽泛区域才可在地图展示。初始数据没有获批周报，网页显示等待状态。旧历史活动数据和工具已 [封存](archive/v1.4/README.md)。

## 开发与验证

网站使用静态 HTML、CSS、JavaScript、Leaflet 和 fflate。Natural Earth 地图底图和地区边界仅用于地理参考。运行站点和验收命令如下。

```sh
python3 -m http.server 3000 --bind 127.0.0.1
node --test
python3 -B -m unittest discover -s tests -p 'test_*.py'
python3 -B scripts/weekly_summary.py check
```

可生成带 Logo、底图及当前两套数据的离线 HTML。报道原文链接需要联网。

```sh
npm exec --yes --package=esbuild@0.27.3 -- node scripts/build-preview.mjs /tmp/carrier-tracker-preview.html
```

现有 GitHub Pages 从 `main` 根目录发布。经审核合并后由现有 Pages 配置自动构建。

## Work 交接

- [周报 JSON 模板](templates/weekly-summary.json)
- [Work 周报接口说明](docs/work-weekly-interface.md)
- [周报校验、批准、发布及回退](docs/weekly-summary.md)

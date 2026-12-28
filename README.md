# 影外 · BEYOND SCREEN

《移动应用系统开发》课程设计项目。一个电影资讯类**微信小程序**：本地片库、实时票房、影片详情与影评、
观影档案与影迷画像、观影团、拉片与 OST、播客检索、拍照识片，以及接入大模型的 AI 观影助手。

技术栈：**uni-app + Vue 3（Options API）+ uniCloud 支付宝云**，前端可直接编译到微信小程序 / H5。

## 功能

| 模块 | 说明 |
| --- | --- |
| 首页 / 片库 | 本地 mock 片库兜底，联网时走 TMDB 实时数据 |
| 票房 | 猫眼实时票房榜，支持一键跳转猫眼小程序购票页 |
| 搜索 / 发现 | 片名检索、类型与年份筛选、相似推荐 |
| 详情 / 影评 | 影片详情、演职员、剧照、短评与影评列表 |
| 收藏 / 观影档案 | 想看、在看、已看三态管理，本地优先并同步到云端 |
| 影迷画像 | 依据观影档案统计，由大模型生成口味标签与观影人格 |
| 观影团 | 按城市匹配同城观影活动 |
| 拉片 / OST / 播客 | B 站拉片片段、原声歌单、播客 RSS 检索与收听 |
| 拍照识片 | 上传海报/剧照，服务端调 Google Lens 识别影片 |
| AI 观影助手 | 大模型结合本地片库与用户口味做推荐，只推荐库内真实影片 |

## 技术栈

| 层 | 技术 |
| --- | --- |
| 前端框架 | uni-app（Vue 3，Options API）、Vuex 风格自建 store |
| 云端 | uniCloud 支付宝云：云对象 + 云数据库（JQL） |
| 数据源 | TMDB（经反向代理）、豆瓣、猫眼、B 站、播客 RSS |
| 大模型 | OpenAI 兼容接口（默认商汤 SenseNova） |
| 图表 | qiun-data-charts（观影档案雷达图另有 canvas 手绘实现） |

## 目录结构

```
项目源码/
├── pages/                     # 页面（近 30 个）：首页、片库、票房、搜索、详情、影评、档案、画像、观影团…
├── components/                # poster-card / section-title / timeline
├── api/                       # 接口层：movie（TMDB/豆瓣）、clubs、ai（大模型）
├── utils/                     # config 配置、request 请求封装与降级、maoyan、bilibili、player 等
├── store/                     # 全局状态（收藏、档案、聊天记录）
├── mock/data.js               # 离线片库，断网也能完整演示
├── static/                    # 装饰贴纸、图标、tabBar 图标
├── uniCloud-alipay/
│   ├── cloudfunctions/        # 云对象：user-data、image-search、ost-search、bili-clips-search、podcast-rss
│   └── database/              # 集合 schema：archive / chat / favorite / history / review / user
├── manifest.json              # 应用配置（AppID、各端打包参数）
├── pages.json                 # 路由与 tabBar
└── uni.scss / styles/         # 主题变量与纹理样式
```

## 运行

1. 用 **HBuilderX** 打开本目录（不是 `npm run dev`，uni-app 项目走 HBuilderX 编译）
2. 菜单「运行 → 运行到小程序模拟器 → 微信开发者工具」
3. 首次运行需在微信开发者工具里勾选「不校验合法域名」（本地调试），或把下面几个域名加进 request 合法域名：
   - `https://token.sensenova.cn`（大模型）
   - 你的 TMDB 反向代理域名
4. 云对象需要先在 HBuilderX 里关联 uniCloud 服务空间，再对 `uniCloud-alipay/cloudfunctions` 下各目录右键「上传并部署」

> 项目默认可以离线演示：`mock/data.js` 提供本地片库，海报走本地资源，答辩现场断网也能跑通主流程。

## 密钥配置（需自行填写）

仓库里四处密钥均为占位符，跑起来之前要换成自己的：

| 文件 | 配置项 | 获取方式 |
| --- | --- | --- |
| `utils/config.js` | `TMDB_API_KEY` | https://www.themoviedb.org/settings/api （v3 auth） |
| `utils/config.js` | `AI_CONFIG.KEY` | 商汤 SenseNova / 任意 OpenAI 兼容服务 |
| `uniCloud-alipay/cloudfunctions/user-data/wx-config.json` | `secret` | 微信公众平台 → 开发管理 → 开发设置 |
| `uniCloud-alipay/cloudfunctions/image-search/index.obj.js` | `SERPAPI_KEY` | https://serpapi.com （免费 100 次/月） |

**注意**：`utils/config.js` 里的 Key 会随小程序包下发、可被反编译看到，仅适合课程演示；
正式上线应改为云对象转发，前端只传消息。AppSecret 与 SerpAPI Key 只在云端使用，不要放进前端。

## 说明

- 本仓库只包含可运行的源码与配置模板，**不含任何真实密钥、用户数据与提交材料**。
- `mock/` 下的影片数据仅用于离线演示，版权归原权利人所有。

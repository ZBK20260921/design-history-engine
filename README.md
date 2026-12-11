<div align="center">
  <img src="./assets/logo.svg" alt="Design History Engine Logo" width="96" height="96" />
  <h1>世界现代设计史艺术库引擎 · Design History Engine</h1>
  <p>
    <strong>110 位 S 级设计大师跨媒介视觉语法库</strong> · 零依赖 MCP Server · Antigravity 原生插件 · Agent Skill/CLI · 在线交互工作台 · Obsidian 知识库
  </p>
  <p>
    <strong>简体中文</strong> | <a href="./README.en.md">English</a>
  </p>
  <p>
    <a href="https://zbk20260921.github.io/design-history-engine/"><img src="https://img.shields.io/badge/Live_Workbench-在线体验工作台-d4a84b?style=for-the-badge" alt="Live Workbench" /></a>
    <img src="https://img.shields.io/badge/Masters-110_S--Tier-2f6f4e?style=for-the-badge" alt="110 Masters" />
    <img src="https://img.shields.io/badge/Dependencies-Zero-374151?style=for-the-badge" alt="Zero Dependencies" />
    <img src="https://img.shields.io/badge/License-MIT_%2B_CC_BY--NC--SA_4.0-1e40af?style=for-the-badge" alt="License" />
  </p>
</div>

---

## 🌐 立即在线体验（零安装）

👉 **[打开在线 AI 风格工作台 (GitHub Pages)](https://zbk20260921.github.io/design-history-engine/)**

无需下载或配置任何环境，打开网页即可直接：
- 按 **12 大章节**、**🟢/🟡/🔴 版权安全等级**、**5 大设计媒介** 与多关键词（支持中文无空格分词，如 `日本金箔`、`暗黑奢华`）瞬时检索全部 **110 位大师**；
- 点击考证五色板一键复制 HEX 色值；
- 切换 **AI 视频 / UI 网页 / 平面包装 / AI 图像 / 空间产品** 规范与原生英文 Prompt；
- 使用 **7:3 双大师 AI 风格混搭器** 一键生成跨时代风格组合指令。

---

## ✨ 核心能力

1. **110 位 S 级大师全景覆盖（12 大章节闭环）**：
   - 以《世界现代设计史》为主轴（第 02–11 章：工艺美术、新艺术、装饰艺术、现代主义萌起、包豪斯、美国流线型、战后国际主义、波普设计、后现代与多元、当代与可持续数字未来）；
   - 外加两大东方与源头扩展翼：**第 98 章纯艺视觉源头（葛饰北斋、喜多川歌麿、马蒂斯、尾形光琳）** 与 **第 99 章中国近现代商业设计（郑曼陀、徐咏青、杭稚英、张光宇、庞薰琹、陶元庆、陈之佛、雷圭元）**；
   - 每位大师均包含 ≥ 5,000 汉字深度历史考证/代表作拉片及结构化 JSON 视觉语法。
2. **四层中英文同音 / 异译容错识人**：
   - 支持常见译名差异、同音错别字与英文拼写纠偏（如输入 `木夏`→阿尔丰斯·穆夏，`罗特列克`→劳特累克，`高狄`→安东尼·高迪，`Korin`→尾形光琳，`Bierdsley`→比亚兹莱）；
   - 遇到重名（如 `约瑟夫`）返回候选清单消歧；遇到未收录艺术家（如 `毕加索`）明确提示并拦截误命中。
3. **产品 / 景点视频 4 段式导演分镜策划 (`design_brief_planner`)**：
   - 针对具体产品（如国茶、香水、数码硬件、新能源汽车）或景点文旅短片，自动匹配 3 套商单安全大师路线，生成全片视觉圣经与 4 段式分镜蓝图。
4. **UI / 网页 WCAG 2.1 对比度工程规范**：
   - 自动将大师色板与字体编译为合法 `:root { ... }` CSS Variables，并实时计算亮/暗底对比度，给出安全正文色对与危险色对拦截警告。
5. **平面 / 海报 AI 生图防错编译器 (`craft_safe_image_prompt`)**：
   - 默认启用 `clean_layout` 预留 25%–40% 纯净文字排版安全区，减少 AI 乱码鬼画符；锁死真实印刷纸张/金箔/孔版材质，抑制塑料廉价感，并自动剥离中文与原画具体物体关键词防止抄袭/侵权碰撞。

---

## 🚀 五种开箱即用方式

### 环境要求
- **在线/离线工作台**：现代浏览器即可（0 外部依赖）
- **MCP Server / CLI**：[Node.js](https://nodejs.org/) ≥ 18（**无需 `npm install`**）
- **重编译艺术库（可选，仅改稿扩库时需要）**：Python ≥ 3.9（零第三方依赖）

### 方式 1：作为 Antigravity 原生插件安装
将本仓库克隆至 Antigravity 插件目录并重启或刷新插件即可使用：
```bash
git clone https://github.com/ZBK20260921/design-history-engine.git ~/.gemini/config/plugins/design-history-engine
```
Windows PowerShell：
```powershell
git clone https://github.com/ZBK20260921/design-history-engine.git "$env:USERPROFILE\.gemini\config\plugins\design-history-engine"
```

### 方式 2：接入 Claude Code / Claude Desktop / Cursor / Windsurf / Cline（通用 MCP）
先将仓库克隆到本地任意目录（例如 `/path/to/design-history-engine` 或 `D:\design-history-engine`），然后在你的 AI 客户端 MCP 配置文件中加入：

```json
{
  "mcpServers": {
    "artlib": {
      "command": "node",
      "args": [
        "/path/to/design-history-engine/server/mcp-server.mjs"
      ]
    }
  }
}
```
> 💡 如果你的知识库目录放在仓库外的其他路径（例如你自己的 Obsidian 笔记库），只需加上 `"env": { "ART_LIBRARY_ROOT": "/你的/艺术库目录" }` 即可自动覆盖默认路径。

Claude Code 一行命令注册示例：
```bash
claude mcp add artlib -- node /path/to/design-history-engine/server/mcp-server.mjs
```

### 方式 3：作为 Agent Skill + CLI 命令行工具使用
- 仓库内附完整跨平台 Skill 规范：[skills/design-history-style-engine/SKILL.md](./skills/design-history-style-engine/SKILL.md)。
- 无 MCP 环境的脚本或终端可直接调用内置 `--cli`：
```bash
# 查看可用工具
node server/mcp-server.mjs --cli list

# 同音容错提取单大师 UI 规范
node server/mcp-server.mjs --cli get_master_style '{"name_or_id":"木夏","media":"ui_web"}'

# 检索绿灯公有领域大师
node server/mcp-server.mjs --cli search_masters '{"query":"日本 金箔","copyright_level":"green"}'

# 7:3 双大师混搭
node server/mcp-server.mjs --cli mix_two_masters '{"primary":"尾形光琳","secondary":"密斯·凡·德·罗","media":"ui_web","topic":"高奢东方茶空间官网"}'
```

### 方式 4：作为本地离线网页工作台使用
1. 克隆或下载 ZIP 解压后，直接用浏览器打开 `library/workbench/index.html`（Windows 可直接双击 `library/双击启动-AI风格工作台.bat`）。
2. 全文件内嵌 110 位大师数据，断网环境下亦可完整使用。

### 方式 5：作为 Obsidian 深度知识库使用
用 Obsidian 的 **Open folder as vault** 直接打开仓库里的 `library/` 目录，即可获得：
- 110 篇带双链与 `AI_PROFILE_JSON` 的大师深度笔记；
- 动态多维看板：[02 艺术家风格看板.base](./library/02%20艺术家风格看板.base)；
- 总览与实战反查手册：[00 艺术库总览与全书脉络.md](./library/00%20艺术库总览与全书脉络.md)、[01 设计实战场景反查表.md](./library/01%20设计实战场景反查表.md)；
- 新增或修改大师 `.md` 后，执行 `python library/scripts/build_art_library.py`（或双击 `library/双击刷新-重新编译艺术库.bat`）即可重新校验 Schema 并编译生成最新 JSON 与工作台。

---

## 🧰 7 个原生 MCP 工具速查

| 工具名 | 核心用途 | 典型触发场景 |
| :--- | :--- | :--- |
| `search_masters` | 多词 / 无空格 Bigram / 产品材质反推检索 | “找 3 位适合暗黑奢华国茶的绿灯公有领域大师” |
| `get_master_style` | 同音/异译识人 + 提取 5 大媒介规范 + UI WCAG 审计 | “用木夏风格做套香水落地页 UI”“查 Korin 的色板” |
| `mix_two_masters` | 70% 主骨架 + 30% 辅肌理跨大师混搭 + 合并避坑/版权红线 | “尾形光琳 70% + 密斯 30% 混搭高端茶室官网” |
| `design_brief_planner` | 产品视频 / 景点文旅视频 / UI / 海报全景策划与 4 镜头蓝图 | “给杭州西湖茶山文旅宣传片做一套设计史风格策划” |
| `craft_safe_image_prompt` | 平面海报 AI 生图防乱码留白 + 真实材质 + 去侵权原型编译 | “出一条不会乱码也不像塑料 3D 的海报英文生图 Prompt” |
| `list_chapters` | 查看全 12 章分布与版权统计 | “列出第 99 章中国近现代设计大师和版权等级” |
| `rebuild_art_library` | 运行全库 Schema 校验、重编译工作台并热刷新 MCP 缓存 | “我新收录了一位大师，重新编译刷新艺术库” |

---

## 🧪 本地校验与测试

```bash
# 1. 运行全库 Schema 校验并重新编译工作台与 JSON
npm run build

# 2. 运行全套自动化验证（隐私检查 + MCP 协议 + CLI + 550 项工作台渲染）
npm test
```

---

## 📜 开源协议与版权免责声明

### 双重授权协议（Dual Licensing）
- **代码与工具框架 — [MIT License](./LICENSE)**：适用于 `server/`、`scripts/`、`library/scripts/`、`library/workbench/`、`tests/`、`skills/`、`plugin.json`、`mcp_config.json`、`package.json` 等全部程序代码与配置。
- **策展知识文本与数据集 — [CC BY-NC-SA 4.0](./CONTENT_LICENSE)**：适用于 `library/艺术家/` 110 篇深度档案、`library/流派与运动/`、`library/data/`、`library/模板/` 及索引文档（署名-非商业性使用-相同方式共享，禁止将本库整理的深度文本与数据集本身打包商用倒卖）。

### 版权与商业合规免责声明
1. 本项目仅包含基于世界现代设计史公开学术文献与博物馆公开资料整理撰写的**纯文本级视觉语法分析、色板 HEX 与 AI 创作辅助规则**，**不托管、不分发展示任何受版权保护的图片或原作扫描件**；馆藏链接仅指向各博物馆公开主页或开放检索入口。
2. 艺术库内标注的 `🟢 公有领域（green）`、`🟡 谨慎衍生（yellow）`、`🔴 严格避让（red）` 版权分级仅作创作风险参考，**不构成正式法律意见**。在商业项目中应用任何风格（尤其是近现代与在世设计师、企业商标、建筑外观及受著作权/人格权保护作品的衍生创作）前，使用者应自行在所在司法管辖区完成知识产权与合规审查，并严格遵守各大师档案中的 `copyright_guardrail` 与 `anti_patterns` 约束。

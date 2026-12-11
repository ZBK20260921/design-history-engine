---
name: design-history-style-engine
description: 调用 110 位 S 级大师「世界现代设计史艺术库」进行高保真跨媒介设计创作（AI视频分镜、UI/网页 Design Tokens、平面海报包装、AI图像提示词、空间产品），支持原生 MCP 检索与 7:3 双大师风格混搭，以及按学术标准联网调研并扩充《世界现代设计史》大师进库。当用户提到“调用设计史库”、“用某某大师风格做视频/UI/海报/出图”、“从艺术库选几个风格推荐”、“风格混搭”或“收录/补充新的艺术家进艺术库”时激活。
---

# 世界现代设计史艺术库 · AI 风格调用与扩库引擎

## 路径约定（跨平台自包含）

- **艺术库默认根目录**：`<REPO_ROOT>/library`（可通过环境变量 `ART_LIBRARY_ROOT` 覆盖指向自定义 Obsidian 目录）
- **MCP 与 CLI 服务脚本**：`<REPO_ROOT>/server/mcp-server.mjs`
- **风格卡标准模板**：`<REPO_ROOT>/library/模板/艺术家风格卡模板.md`
- **编译与校验脚本**：`<REPO_ROOT>/library/scripts/build_art_library.py`
- **离线/在线工作台**：`<REPO_ROOT>/library/workbench/index.html`

---

## 四条强制执行协议

### 协议 1：MCP 优先渐进式读取（零 170KB 膨胀、零幻觉）
当用户要求调用大师、选风格或做混搭设计时，**严禁不查库而凭印象自由发挥，也禁止直接整文件读取 170+ KB 的 `data/catalog.json`**，必须按以下优先级调用：

1. **优先调用原生 MCP 工具**（Server: `artlib`，全局工具前缀 `mcp_design-history-engine_artlib_*` 或通过 `call_mcp_tool` 调用 `ServerName: "design-history-engine_artlib"`）：
   - **`search_masters`**：按空格多词或中文无空格连词（自动 Bigram 切分）、中英文同音异译、章节、版权等级、产品/材质场景词检索与反推候选大师，并返回 `matched_tokens` 与 `recommended_partners`。
   - **`get_master_style`**：支持中文同音/近音识别（如“木夏”→阿尔丰斯·穆夏）、异译与英文拼写容错（如“Korin”/“Bierdsley”），遇重名歧义或未收录外号会给出明确提示而非乱猜；在 `ui_web` 模式下自动输出合法 `:root` CSS Variables 与实时 **WCAG 色彩对比度审计**；支持用 `markdown_section: "history" | "works" | "visual_dna"` 按节读取原文。
   - **`mix_two_masters`**：直接生成遵循 `70% 主骨架 + 30% 辅肌理` 的无原画物象污染融合 Prompt（`synthesized_prompt_zh`/`en`）、`ui_web` 合并版合法 `:root` CSS Tokens（带 `--mix-accent-1..3` 与 WCAG 审计）及双边版权红线。
   - **`design_brief_planner`**：针对具体**产品视频（`product_video`）、景点文旅视频（`scenic_video`）、UI 交互网页（`ui_web`）或平面海报（`poster_image`）**，从 110 位库中智能路由出 3 套备选路线并输出全片视觉圣经、四段式镜头蓝图或前端架构规范。
   - **`craft_safe_image_prompt`**：**平面/海报 AI 出图必经防错工具**（按需调用），默认启用 `clean_layout` 预留 25–40% 纯净文字排版安全区防乱码鬼画符，锁死物理印刷材质反塑料感，净化纯英文 Prompt 并叠加版权去原型负向封杀。
   - **`list_chapters`**：查看全 12 章脉络与大师分布（按需调用）。
   - **`rebuild_art_library`**：改稿或扩库后一键校验重编译并热刷新索引缓存（按需调用）。
2. **无 MCP 挂载的子代理回退 CLI**：若当前运行环境未挂载 MCP 工具，可用命令调用完全等价的内置 CLI：
   ```bash
   node server/mcp-server.mjs --cli search_masters '{"query":"日本 金箔","copyright_level":"green"}'
   ```
3. **按需深读原文 `.md`**：仅当需要深度品牌故事演绎、代表作拉片细节或思想溯源时，才读取工具返回字段 `markdown_abs_path` 对应的 `.md` 文件。

---

### 协议 2：五大媒介实战与防翻车交付规范
输出设计方案时，依据用户需求适配以下结构，并**强制附带 `anti_patterns` 自检与 `copyright_guardrail` 版权边界提示**：
1. **产品 / 景点视频与影视美术分镜（`design_brief_planner` + `ai_video`）**：面对具体产品或景点短片需求，先用 `design_brief_planner` 制定备选路线、全片视觉圣经与四段式镜头结构蓝图，再细化运镜法则、布光色温、材质动态与无原画污染的英文/中文视频 Prompt。
2. **交互页面 / UI / 网页设计（`ui_web`）**：必须使用工具返回的规范化 `:root { ... }` CSS Variables，并**严格遵守 `wcag_contrast_audit` 安全文本对比色对**（禁止将低对比度装饰色直接作为正文文字色）；明确说明布局栅格、交互状态、动效曲线及前端禁区。
3. **平面海报 / 品牌包装 / AI 生图防错（`craft_safe_image_prompt`）**：凡需给用户出平面/海报生图 Prompt，**必须优先经由 `craft_safe_image_prompt` 编译**：默认采用 `clean_layout` 留白防乱码模式，交付 `prompt_zh`、纯净英文 `prompt_en`、强去重 `negative_prompt`、模型参数与 5 项出图自检清单。
4. **空间 / 工业产品（`spatial_product`）**：输出体量造型语言、核心真实材料组合与空间照明色温氛围。

---

### 协议 3：模糊需求反推 & 7:3 双大师混搭法则
- **需求反推**：若用户只说风格气质（如“神秘东方高奢国茶”“极简工业冷峻片头”）而未点名大师，立即调用 `search_masters`（优先筛 `green` / `yellow` 商单安全大师），挑选 **3 位最契合候选大师**对比优劣与避坑雷区供用户决策。
- **双大师混搭（70% 骨架 + 30% 肌理）**：直接调用 `mix_two_masters`，严格执行主大师控 70% 结构运镜栅格、辅大师控 30% 色彩材质光影，合并去重双方 `anti_patterns` 与双边版权红线。

---

### 协议 4：一键联网深度扩库协议
当用户要求“按库标准深度调研并收录 XXX”时：
1. **权威搜索考证**：调用 `search_web` 检索国内外设计史文献（王受之《世界现代设计史》、*Meggs' History of Graphic Design*、佩夫斯纳等）与博物馆官方根馆藏（MoMA / V&A / The Met 等），核准生卒年代、技术背景、理念、代表作与版权状态（**严禁编造具体数字编号的馆藏子页 URL**）。
2. **高密度成稿**：严格对齐 `模板/艺术家风格卡模板.md`，在对应章节文件夹下写入 `<标准中文名>.md`（S 级大师正文须扎实达到 **≥ 5,000 汉字**，底部 `AI_PROFILE_JSON` 严格合法且 `css_tokens` 中字体名全部用单引号）。
3. **自动重编译与同步导航**：调用 MCP 工具 `rebuild_art_library`（或执行 `scripts/build_art_library.py`）确认退出码 `0`、无告警，并同步更新 `00 艺术库总览与全书脉络.md` 与 `01 设计实战场景反查表.md`。

<div align="center">
  <img src="./assets/logo.svg" alt="Design History Engine Logo" width="96" height="96" />
  <h1>Design History Engine · 世界现代设计史艺术库引擎</h1>
  <p>
    <strong>110 S-Tier Modern Design Masters Cross-Media Visual Grammar Engine</strong> · Zero-Dependency MCP Server · Antigravity Plugin · Agent Skill/CLI · Live HTML Workbench · Obsidian Knowledge Base
  </p>
  <p>
    <a href="./README.md">简体中文</a> | <strong>English</strong>
  </p>
  <p>
    <a href="https://zbk20260921.github.io/design-history-engine/"><img src="https://img.shields.io/badge/Live_Workbench-Try_Online-d4a84b?style=for-the-badge" alt="Live Workbench" /></a>
    <img src="https://img.shields.io/badge/Masters-110_S--Tier-2f6f4e?style=for-the-badge" alt="110 Masters" />
    <img src="https://img.shields.io/badge/Dependencies-Zero-374151?style=for-the-badge" alt="Zero Dependencies" />
    <img src="https://img.shields.io/badge/License-MIT_%2B_CC_BY--NC--SA_4.0-1e40af?style=for-the-badge" alt="License" />
  </p>
</div>

---

## 🌐 Live Interactive Workbench (Zero Setup)

👉 **[Launch Online AI Style Workbench (GitHub Pages)](https://zbk20260921.github.io/design-history-engine/)**

Browse all **110 design-history masters** directly in your browser without cloning or installing anything:
- Filter instantaneously across **12 historical chapters**, **🟢/🟡/🔴 copyright safety levels**, **5 creative media** (`AI Video`, `UI/Web`, `Poster/Branding`, `AI Image`, `Spatial/Product`), and multi-keyword tags;
- Copy verified 5-color palettes (HEX) and typography pairings with one click;
- Copy structured **UI CSS Tokens**, **AI Video Prompts**, **Brand Briefs**, and **Image Prompts**;
- Run the built-in **70/30 Dual-Master Style Mixer** to fuse two masters cleanly.

---

## ✨ Key Capabilities

1. **110 S-Tier Masters Across 12 Chapters**:
   - Covers the full trajectory of modern design history (Chapters 02–11: Arts & Crafts, Art Nouveau, Art Deco, Early Modernism, Bauhaus, American Streamlining, Post-War International Style, Pop, Postmodernism, Contemporary & Digital Design);
   - Includes two curated extension wings: **Ch. 98 Fine-Art Visual Origins** (Hokusai, Utamaro, Matisse, Ogata Korin) and **Ch. 99 Modern Chinese Commercial Design** (Zheng Mantuo, Xu Yongqing, Hang Zhiying, Zhang Guangyu, Pang Xunqin, Tao Yuanqing, Chen Zhifo, Lei Guiyuan);
   - Each master file contains 5,000+ Chinese characters of historical research plus a strictly validated `AI_PROFILE_JSON` schema.
2. **4-Layer Bilingual Phonetic & Typo-Tolerant Name Resolution**:
   - Resolves English names, typos, transliteration variants, and Chinese homophones (e.g., `Korin` → Ogata Korin, `Bierdsley` → Aubrey Beardsley, `木夏` → Alphonse Mucha);
   - Detects ambiguous first names (e.g., `约瑟夫`) and blocks false-positive matches on unlisted artists (e.g., `毕加索`).
3. **Product & Scenic Film Brief Planner (`design_brief_planner`)**:
   - Routes concrete product commercials or travel/cultural-tourism videos to 3 commercially safe master directions with a full visual bible and 4-shot storyboard blueprint.
4. **UI / Web WCAG 2.1 Contrast Auditing**:
   - Emits valid `:root { ... }` CSS Variables from a master's or 70/30 mixed palette and runs real-time relative-luminance WCAG AA/AAA checks to prevent unreadable low-contrast text pairs.
5. **Anti-Garbled-Text & Anti-Plastic Image Prompt Compiler (`craft_safe_image_prompt`)**:
   - Enforces `clean_layout` negative-space typography zones (25–40%), real print/material substrates (letterpress, risograph, foil, linen paper), pure English `prompt_en` sanitization, and anti-infringement motif stripping.

---

## 🚀 5 Ways to Use

### Prerequisites
- **Browser Workbench**: Any modern browser (0 external requests)
- **MCP Server / CLI**: [Node.js](https://nodejs.org/) ≥ 18 (**zero `npm install` needed**)
- **Rebuilding Library (optional)**: Python ≥ 3.9 (stdlib only)

### Option 1: Antigravity Native Plugin
```bash
git clone https://github.com/ZBK20260921/design-history-engine.git ~/.gemini/config/plugins/design-history-engine
```

### Option 2: Universal MCP Server (Claude Code / Claude Desktop / Cursor / Windsurf / Cline)
Clone the repository and add this to your client's MCP configuration:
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
> Optional: set `"env": { "ART_LIBRARY_ROOT": "/custom/path/to/library" }` to point the server to your own customized Obsidian library folder.

Claude Code quick registration:
```bash
claude mcp add artlib -- node /path/to/design-history-engine/server/mcp-server.mjs
```

### Option 3: Agent Skill & CLI Mode
- Skill specification: [skills/design-history-style-engine/SKILL.md](./skills/design-history-style-engine/SKILL.md)
- Direct CLI invocation (no MCP client required):
```bash
node server/mcp-server.mjs --cli list
node server/mcp-server.mjs --cli search_masters '{"query":"gold leaf","copyright_level":"green"}'
node server/mcp-server.mjs --cli get_master_style '{"name_or_id":"Korin","media":"ui_web"}'
node server/mcp-server.mjs --cli mix_two_masters '{"primary":"ogata-korin","secondary":"ludwig-mies-van-der-rohe","media":"ui_web","topic":"Luxury Tea Brand Landing Page"}'
```

### Option 4: Offline Local Workbench
Open `library/workbench/index.html` directly in any browser (or run `library/双击启动-AI风格工作台.bat` on Windows). Works 100% offline.

### Option 5: Obsidian Knowledge Vault
Open the `library/` folder as an Obsidian vault to browse all 110 interlinked master notes and [02 艺术家风格看板.base](./library/02%20艺术家风格看板.base). After editing or adding notes, run `python library/scripts/build_art_library.py` to revalidate and recompile.

---

## 🧰 MCP Tools Reference

| Tool | Purpose |
| :--- | :--- |
| `search_masters` | Multi-keyword, Chinese Bigram, and product/material scenario search |
| `get_master_style` | 4-layer fuzzy lookup + 5-media specs + real-time WCAG 2.1 UI audit |
| `mix_two_masters` | 70% structural primary + 30% atmospheric secondary mixer & combined guardrails |
| `design_brief_planner` | 3-route visual bible & 4-shot storyboard / UI architecture planner |
| `craft_safe_image_prompt` | Safe layout negative-space + tactile substrate + pure English poster prompt compiler |
| `list_chapters` | Overview of all 12 chapters and copyright breakdown |
| `rebuild_art_library` | Run `build_art_library.py` schema validation and hot-reload server cache |

---

## 🧪 Verification

```bash
npm run build
npm test
```

---

## 📜 Dual License & Copyright Disclaimer

- **Code & Tooling — [MIT License](./LICENSE)**: Covers `server/`, `scripts/`, `library/scripts/`, `library/workbench/`, `tests/`, `skills/`, `plugin.json`, `mcp_config.json`, and `package.json`.
- **Curated Archives & Datasets — [CC BY-NC-SA 4.0](./CONTENT_LICENSE)**: Covers the curated master prose notes, movement guides, templates, and compiled JSON datasets in `library/` (non-commercial sharing of the dataset texts themselves; derivatives must retain attribution and ShareAlike).

### Legal & Commercial Usage Disclaimer
1. This repository distributes **text-only historical synthesis, color HEX tokens, and AI-creative visual grammar rules**. It hosts **zero copyrighted images or artwork scans**; museum links point only to public institutional portals.
2. The `green` / `yellow` / `red` copyright classifications are informational creative guardrails and **do not constitute legal advice**. Users are responsible for clearing trademarks, copyrights, personality rights, and architectural/industrial design rights in their target jurisdiction prior to commercial deployment.

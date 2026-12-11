#!/usr/bin/env node
/**
 * Design History Engine 全量验收脚本（零第三方依赖）
 * 1. 全仓库隐私脱敏扫描
 * 2. 编译产物与离线工作台零外链校验
 * 3. MCP Stdio JSON-RPC 实测（含 4 层同音异译、产品/景点策划、UI WCAG、防错生图）
 * 4. CLI 命令行模式实测
 * 5. Workbench HTML 在 Web 托管与本地 file:// 双环境下的 Node VM 渲染全检（110×5=550）
 */

import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");
const LIB_ROOT = path.join(REPO_ROOT, "library");

const TEXT_EXTENSIONS = new Set([
  ".md",
  ".mjs",
  ".js",
  ".json",
  ".py",
  ".html",
  ".css",
  ".svg",
  ".yml",
  ".yaml",
  ".base",
  ".bat",
  ".txt",
  ".gitignore",
  ".gitattributes",
]);

function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules" || entry.name === "_site" || entry.name === "__pycache__") {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function checkPrivacySanitization() {
  const forbidden = [
    "139" + "92",
    "Obsidian" + " Vault",
    "C:/" + "Users/",
    "C:\\\\" + "Users\\\\",
  ];
  const badHits = [];
  for (const file of walkFiles(REPO_ROOT)) {
    const ext = path.extname(file).toLowerCase();
    const base = path.basename(file);
    if (!TEXT_EXTENSIONS.has(ext) && !["LICENSE", "CONTENT_LICENSE", ".gitignore", ".gitattributes"].includes(base)) {
      continue;
    }
    const content = fs.readFileSync(file, "utf8");
    for (const token of forbidden) {
      if (content.includes(token)) {
        badHits.push(`${path.relative(REPO_ROOT, file)} -> contains "${token}"`);
      }
    }
  }
  assert.equal(badHits.length, 0, `隐私/本机路径泄漏:\n${badHits.join("\n")}`);
  console.log("[PASS] 1/5 全仓隐私与本机路径扫描（0 残留）");
}

function checkBuildArtifacts() {
  const catalogPath = path.join(LIB_ROOT, "data", "catalog.json");
  const profilesDir = path.join(LIB_ROOT, "data", "ai_profiles");
  const workbenchHtmlPath = path.join(LIB_ROOT, "workbench", "index.html");

  assert.ok(fs.existsSync(catalogPath), "缺少 catalog.json");
  assert.ok(fs.existsSync(profilesDir), "缺少 ai_profiles/");
  assert.ok(fs.existsSync(workbenchHtmlPath), "缺少 workbench/index.html");

  const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  assert.equal(catalog.total_artists, 110, `catalog total_artists 应为 110，实际 ${catalog.total_artists}`);
  const chapters = new Set((catalog.artists || []).map((a) => a.chapter));
  assert.equal(chapters.size, 12, `章节数应为 12，实际 ${chapters.size}`);

  const profileFiles = fs.readdirSync(profilesDir).filter((f) => f.endsWith(".json"));
  assert.equal(profileFiles.length, 110, `ai_profiles JSON 数量应为 110，实际 ${profileFiles.length}`);

  const html = fs.readFileSync(workbenchHtmlPath, "utf8");
  const externalTags = html.match(/<(script|link)\b[^>]+(?:src|href)\s*=\s*["']https?:\/\//gi) || [];
  assert.equal(externalTags.length, 0, `工作台存在外部资源引用: ${externalTags.join(", ")}`);
  console.log("[PASS] 2/5 编译产物完整性与离线零外链检查（110 位大师 / 12 章）");
}

class McpTestClient {
  constructor() {
    this.proc = spawn("node", [path.join(REPO_ROOT, "server", "mcp-server.mjs")], {
      cwd: REPO_ROOT,
      stdio: ["pipe", "pipe", "pipe"],
    });
    this.nextId = 1;
    this.pending = new Map();
    this.buffer = "";
    this.stderr = "";
    this.proc.stdout.setEncoding("utf8");
    this.proc.stdout.on("data", (chunk) => {
      this.buffer += chunk;
      const lines = this.buffer.split(/\r?\n/);
      this.buffer = lines.pop() || "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const msg = JSON.parse(trimmed);
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          resolve(msg);
        }
      }
    });
    this.proc.stderr.on("data", (d) => {
      this.stderr += d.toString();
    });
  }

  request(method, params = {}) {
    const id = this.nextId++;
    const payload = JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n";
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`MCP 请求超时: ${method}`)), 15000);
      this.pending.set(id, {
        resolve: (msg) => {
          clearTimeout(timer);
          resolve(msg);
        },
      });
      this.proc.stdin.write(payload);
    });
  }

  async callTool(name, args = {}) {
    const res = await this.request("tools/call", { name, arguments: args });
    assert.ok(!res.error, `JSON-RPC 错误 (${name}): ${JSON.stringify(res.error)}`);
    assert.ok(!res.result?.isError, `工具返回错误 (${name}): ${JSON.stringify(res.result)}`);
    const text = res.result?.content?.[0]?.text;
    assert.ok(text, `工具 ${name} 返回空内容`);
    return JSON.parse(text);
  }

  async callToolExpectError(name, args = {}) {
    const res = await this.request("tools/call", { name, arguments: args });
    assert.ok(!res.error, `JSON-RPC 错误 (${name}): ${JSON.stringify(res.error)}`);
    assert.equal(res.result?.isError, true, `预期工具 ${name} 抛出友好错误`);
    return res.result?.content?.[0]?.text || "";
  }

  close() {
    this.proc.kill();
  }
}

async function checkMcpServer() {
  const client = new McpTestClient();
  try {
    const initRes = await client.request("initialize", {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "verify-suite", version: "1.0.0" },
    });
    assert.equal(initRes.result?.serverInfo?.name, "design-history-engine-artlib");

    const listRes = await client.request("tools/list", {});
    const toolNames = (listRes.result?.tools || []).map((t) => t.name);
    assert.equal(toolNames.length, 7, `工具数量应为 7，实际 ${toolNames.length}`);

    // 1. 中文无空格分词检索
    const s1 = await client.callTool("search_masters", { query: "日本金箔", copyright_level: "green" });
    assert.ok(s1.masters.some((r) => r.id === "ogata-korin"), "日本金箔未命中尾形光琳");

    // 2. 四层同音/异译/英文拼写模糊识人
    const fuzzyCases = [
      ["木夏", "alphonse-mucha"],
      ["罗特列克", "henri-de-toulouse-lautrec"],
      ["高狄", "antoni-gaudi"],
      ["Korin", "ogata-korin"],
      ["Bierdsley", "aubrey-beardsley"],
    ];
    for (const [input, expectedId] of fuzzyCases) {
      const out = await client.callTool("get_master_style", { name_or_id: input, media: "ui_web" });
      assert.equal(out.id, expectedId, `模糊识别失败: ${input} -> ${out.id}`);
      assert.ok(out.media_specs?.ui_web?.normalized_css_tokens?.includes(":root {"), `${input} 缺少合法 :root CSS`);
      assert.ok(out.wcag_contrast_audit, `${input} 缺少 WCAG 审计`);
    }

    // 3. 重名消歧与未收录/外号隔离拦截
    const ambErr = await client.callToolExpectError("get_master_style", { name_or_id: "约瑟夫" });
    assert.ok(ambErr.includes("约瑟夫·霍夫曼") || ambErr.includes("josef"), `约瑟夫未返回歧义提示: ${ambErr}`);

    const unlistedErr = await client.callToolExpectError("get_master_style", { name_or_id: "毕加索" });
    assert.ok(unlistedErr.includes("未收录"), `毕加索未触发未收录拦截: ${unlistedErr}`);

    // 4. 按节抽取 Markdown（确认修复 --- 分割符截断问题）
    const mdRes = await client.callTool("get_master_style", {
      name_or_id: "ogata-korin",
      media: "ai_video",
      markdown_section: "history",
    });
    assert.ok((mdRes.markdown_excerpt || "").length > 300, "尾形光琳 history 章节抽取异常过短");

    // 5. 7:3 混搭器（UI + 视频英文纯净度）
    const mixUi = await client.callTool("mix_two_masters", {
      primary: "尾形光琳",
      secondary: "密斯·凡·德·罗",
      media: "ui_web",
      topic: "东方高奢茶空间官网",
    });
    assert.ok(mixUi.media_execution?.merged_css_tokens?.includes(":root {"), "混搭 CSS 缺少 :root");

    const mixVideo = await client.callTool("mix_two_masters", {
      primary: "尾形光琳",
      secondary: "密斯·凡·德·罗",
      media: "ai_video",
      topic: "Artisanal Matcha Tea Packaging",
    });
    assert.ok(!/[\u4e00-\u9fff]/.test(mixVideo.media_execution?.synthesized_prompt_en || ""), "混搭 prompt_en 不应含中文");

    // 6. 产品/景点策划
    const plan = await client.callTool("design_brief_planner", {
      scenario: "scenic_video",
      subject: "杭州西湖晨雾茶山文旅宣传片",
    });
    assert.ok(Array.isArray(plan.candidate_routes) && plan.candidate_routes.length >= 3, "未返回足够候选路线");
    assert.ok(Array.isArray(plan.four_shot_storyboard) && plan.four_shot_storyboard.length === 4, "未返回 4 镜头蓝图");

    // 7. 平面防错编译器
    const imgPrompt = await client.callTool("craft_safe_image_prompt", {
      primary_master: "尾形光琳",
      subject: "Single artisanal ceramic matcha bowl",
      text_mode: "clean_layout",
    });
    assert.ok(!/[\u4e00-\u9fff]/.test(imgPrompt.prompt_en || ""), "craft_safe_image_prompt prompt_en 不应含中文");
    assert.ok(!(imgPrompt.prompt_zh || "").includes("燕子花"), "prompt_zh 泄露了原画具体物象词");

    // 8. 章节总览
    const ch = await client.callTool("list_chapters", { include_names: false });
    assert.equal(ch.total_artists, 110);
    assert.equal(ch.chapters.length, 12);

    console.log("[PASS] 3/5 MCP Stdio JSON-RPC 全套工具与边缘用例测试（7/7 工具）");
  } finally {
    client.close();
  }
}

function checkCliMode() {
  const listOut = JSON.parse(
    execFileSync("node", [path.join(REPO_ROOT, "server", "mcp-server.mjs"), "--cli", "list"], {
      cwd: REPO_ROOT,
      encoding: "utf8",
    })
  );
  assert.equal(listOut.length, 7);

  const getOut = JSON.parse(
    execFileSync(
      "node",
      [
        path.join(REPO_ROOT, "server", "mcp-server.mjs"),
        "--cli",
        "get_master_style",
        JSON.stringify({ name_or_id: "木夏", media: "ui_web" }),
      ],
      { cwd: REPO_ROOT, encoding: "utf8" }
    )
  );
  assert.equal(getOut.id, "alphonse-mucha");
  console.log("[PASS] 4/5 CLI 命令行直调模式测试");
}

function createFakeDom() {
  const noop = () => {};
  const makeEl = (id = "") => {
    const obj = {
      id,
      innerHTML: "",
      textContent: "",
      value: "",
      label: "",
      children: [],
      style: {},
      dataset: {},
      classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
      addEventListener: noop,
      appendChild(child) {
        obj.children.push(child);
        return child;
      },
      querySelectorAll: () => [],
      querySelector: () => null,
      closest: () => null,
      getAttribute: () => "",
      setAttribute: noop,
      scrollIntoView: noop,
    };
    return obj;
  };
  const byId = new Map();
  return {
    getElementById(id) {
      if (!byId.has(id)) byId.set(id, makeEl(id));
      return byId.get(id);
    },
    createElement: (tag) => makeEl(tag),
    querySelectorAll: () => [],
    querySelector: () => null,
    addEventListener: noop,
    execCommand: () => true,
  };
}

function checkWorkbenchVm() {
  const html = fs.readFileSync(path.join(LIB_ROOT, "workbench", "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length >= 1, "工作台未找到内联脚本块");
  const combinedJs =
    scripts.map((m) => m[1]).join("\n;\n") +
    "\n;globalThis.__TEST_EXPORTS = { state, ART_LIBRARY_DATA, MEDIA_TABS, filterArtists, buildGitHubBlobUrl, buildObsidianUri, renderDrawer, updateMixerOutput };";

  const runInProtocol = (protocol, hostname, pathname) => {
    const doc = createFakeDom();
    function FakeOption(text, value) {
      this.text = text;
      this.value = value;
    }
    const sandbox = {
      console,
      Math,
      JSON,
      Object,
      Array,
      String,
      Number,
      Boolean,
      Set,
      Map,
      RegExp,
      Option: FakeOption,
      encodeURIComponent,
      encodeURI,
      decodeURIComponent,
      setTimeout,
      clearTimeout,
      document: doc,
      localStorage: { getItem: () => null, setItem: () => {} },
      navigator: {},
      window: {
        location: { protocol, hostname, pathname },
        addEventListener: () => {},
      },
    };
    vm.createContext(sandbox);
    vm.runInContext(combinedJs, sandbox);
    return { exports: sandbox.__TEST_EXPORTS, doc };
  };

  // 模拟 GitHub Pages 环境
  const webCtx = runInProtocol("https:", "zbk20260921.github.io", "/design-history-engine/");
  const { exports: exp } = webCtx;
  exp.state.search = "日本金箔";
  const matched = exp.filterArtists();
  assert.ok(matched.some((a) => a.id === "ogata-korin"), "工作台搜索 日本金箔 未命中尾形光琳");

  const korin = exp.ART_LIBRARY_DATA.artists.find((a) => a.id === "ogata-korin");
  const ghUrl = exp.buildGitHubBlobUrl(korin.markdown_rel_path);
  assert.ok(
    ghUrl.startsWith("https://github.com/zbk20260921/design-history-engine/blob/main/library/"),
    `GitHub 链接拼装异常: ${ghUrl}`
  );

  // 渲染全部 110 位大师 × 5 种媒介 = 550 次
  let renderCount = 0;
  for (const a of exp.ART_LIBRARY_DATA.artists) {
    exp.state.activeArtistId = a.id;
    for (const tab of exp.MEDIA_TABS) {
      exp.state.activeMediaTab = tab.key;
      exp.renderDrawer();
      renderCount += 1;
    }
  }
  assert.equal(renderCount, 550);

  // 验证 7:3 混搭器和 CSS 输出
  webCtx.doc.getElementById("mixPrimary").value = "ogata-korin";
  webCtx.doc.getElementById("mixSecondary").value = "ludwig-mies-van-der-rohe";
  webCtx.doc.getElementById("mixMedia").value = "ui_web";
  webCtx.doc.getElementById("mixTopic").value = "东方高奢茶空间";
  exp.updateMixerOutput();
  const mixOut = webCtx.doc.getElementById("mixerOutput").textContent;
  assert.ok(mixOut.includes(":root {"), "工作台混搭 UI 输出缺少 :root {");

  // 模拟本地 file:// 环境
  const localCtx = runInProtocol("file:", "", "/D:/design-history-engine/library/workbench/index.html");
  const obsUri = localCtx.exports.buildObsidianUri(korin);
  assert.ok(obsUri.startsWith("obsidian://open?file="), `本地 Obsidian URI 异常: ${obsUri}`);

  console.log("[PASS] 5/5 离线/在线工作台 Node VM 双环境全量渲染检查（550/550）");
}

async function main() {
  checkPrivacySanitization();
  checkBuildArtifacts();
  await checkMcpServer();
  checkCliMode();
  checkWorkbenchVm();
  console.log("\nALL CHECKS PASSED");
}

main().catch((err) => {
  console.error("\n[FAIL]", err);
  process.exit(1);
});

#!/usr/bin/env node
/**
 * 世界现代设计史艺术库 · 本地零依赖 MCP Server v1.2.0
 * 支持：四层中英文同音异译容错识别 / 产品景点视频策划 / UI WCAG 工程化审计 / 平面 AI 出图防错编译
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import readline from "node:readline";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_LIB_ROOT = path.resolve(__dirname, "..", "library");

const LIB_ROOT = path.resolve(
  process.env.ART_LIBRARY_ROOT || DEFAULT_LIB_ROOT
);
const CATALOG_PATH = path.join(LIB_ROOT, "data", "catalog.json");
const PROFILES_DIR = path.join(LIB_ROOT, "data", "ai_profiles");
const BUILD_SCRIPT = path.join(LIB_ROOT, "scripts", "build_art_library.py");
const PHONETIC_PATH = path.join(__dirname, "phonetic-aliases.json");

const MEDIA_ALIAS_MAP = {
  ai_video: "AI 视频",
  "ai-video": "AI 视频",
  video: "AI 视频",
  "AI视频": "AI 视频",
  "AI视频分镜": "AI 视频",
  "AI 视频": "AI 视频",

  ui_web: "UI/网页",
  "ui-web": "UI/网页",
  ui: "UI/网页",
  web: "UI/网页",
  "UI网页": "UI/网页",
  "UI/网页": "UI/网页",

  poster_brand: "平面/包装",
  "poster-brand": "平面/包装",
  poster: "平面/包装",
  brand: "平面/包装",
  "平面海报": "平面/包装",
  "品牌包装": "平面/包装",
  "平面/包装": "平面/包装",

  ai_image: "AI 图像",
  "ai-image": "AI 图像",
  image: "AI 图像",
  "AI图像插画": "AI 图像",
  "AI 图像": "AI 图像",

  spatial_product: "空间/工业产品",
  "spatial-product": "空间/工业产品",
  spatial: "空间/工业产品",
  product: "空间/工业产品",
  "空间装饰": "空间/工业产品",
  "空间/工业产品": "空间/工业产品",
};

const MEDIA_KEY_LIST = [
  "ai_video",
  "ui_web",
  "poster_brand",
  "ai_image",
  "spatial_product",
];

// 产品品类 & 景点地貌 → 风格搜索增强关键词路由表
const SCENARIO_ROUTES = [
  {
    triggers: ["山水", "海", "浪", "峡谷", "瀑布", "自然", "森林", "名山", "湖", "海岸", "雪山", "风光"],
    boostIds: ["katsushika-hokusai", "frank-lloyd-wright", "alvar-aalto", "xu-yongqing", "eero-saarinen"],
    expandTokens: ["自然", "山水", "海洋", "有机", "和纸"],
    lightingHint: "自然天光、晨雾漫射柔光或低角度黄金日落斜阳，强调空间纵深空气感",
  },
  {
    triggers: ["古建", "寺庙", "皇宫", "故宫", "宫殿", "文物", "非遗", "石窟", "教堂", "遗迹", "博物馆"],
    boostIds: ["ogata-korin", "gustav-klimt", "augustus-pugin", "jean-dunand", "chen-zhifo"],
    expandTokens: ["金箔", "奢华", "宗教", "古典", "对称"],
    lightingHint: "2700K–3000K 低位暖金洗墙聚光或彩窗体积光束，突出矿石颜料、金箔与石木岁月肌理",
  },
  {
    triggers: ["古镇", "江南", "水乡", "园林", "茶山", "民俗", "乡村", "民宿", "田园"],
    boostIds: ["xu-yongqing", "zheng-mantuo", "kitagawa-utamaro", "philip-webb", "william-morris", "cfa-voysey"],
    expandTokens: ["乡土", "水彩", "清雅", "江南", "红砖"],
    lightingHint: "温润柔平自然光配局部温暖炉火/窗影漫射，展现细腻纸质、砖木或水雾朦胧质感",
  },
  {
    triggers: ["都市", "城市", "摩天", "夜景", "地标", "建筑", "机场", "高楼", "CBD", "展览馆"],
    boostIds: ["a-m-cassandre", "william-van-alen", "ludwig-mies-van-der-rohe", "norman-foster", "le-corbusier", "joseph-paxton"],
    expandTokens: ["现代", "建筑", "摩天", "工业", "几何"],
    lightingHint: "戏剧化建筑轮廓光、强对比几何阴影切分或通透冷调日光玻璃天幕",
  },
  {
    triggers: ["耳机", "音响", "手机", "相机", "电脑", "数码", "硬件", "科技", "手表", "机械", "精密"],
    boostIds: ["dieter-rams", "jony-ive", "christopher-dresser", "naoto-fukasawa", "marcel-breuer"],
    expandTokens: ["极简", "金属", "工业", "精密", "几何"],
    lightingHint: "干净冷暖中性影棚柔光箱勾勒金属倒角与磨砂铝材质边界，零廉价霓虹光污染",
  },
  {
    triggers: ["美妆", "护肤", "香水", "口红", "香氛", "精华", "面霜", "女性", "时尚", "珠宝"],
    boostIds: ["alphonse-mucha", "kitagawa-utamaro", "rene-lalique", "emile-galle", "gustav-klimt", "zheng-mantuo"],
    expandTokens: ["柔美", "玻璃", "珠光", "奢华", "植物"],
    lightingHint: "高显色度柔光（Ra≥95）配合通透玻璃折射光斑、珍珠云母斜掠微光与细腻肌肤光晕",
  },
  {
    triggers: ["茶", "国茶", "酒", "咖啡", "清酒", "威士忌", "饮品", "烘焙", "食品", "餐饮"],
    boostIds: ["ogata-korin", "jean-dunand", "katsushika-hokusai", "kenya-hara", "hang-zhiying", "philip-webb"],
    expandTokens: ["东方", "茶", "酒", "漆器", "金箔"],
    lightingHint: "克制暖调聚光突出器皿釉面、茶叶纹理或酒液琥珀透光，搭配大面积高级留白",
  },
  {
    triggers: ["汽车", "跑车", "电车", "高铁", "飞机", "流线", "速度", "出行"],
    boostIds: ["raymond-loewy", "harley-earl", "norman-bel-geddes", "zaha-hadid", "a-m-cassandre"],
    expandTokens: ["流线", "速度", "金属", "现代"],
    lightingHint: "长条棚灯拉出车身流体连续高光带（Streamline Specular），配大跨度动态追踪运镜",
  },
  {
    triggers: ["潮牌", "音乐", "海报", "展览", "快消", "文创", "书籍", "游戏", "动画"],
    boostIds: ["andy-warhol", "ettore-sottsass", "paula-scher", "henri-matisse", "saul-bass", "ikko-tanaka"],
    expandTokens: ["撞色", "几何", "波普", "活力"],
    lightingHint: "高饱和纯平色块硬对比打光，拒绝浑浊灰影，节奏利落卡点明确",
  },
];

let cacheState = {
  mtimeMs: -1,
  phoneticMtimeMs: -1,
  catalog: null,
  profiles: new Map(),
  phonetic: { alias_map: {}, hanzi_pinyin: {} },
};

function loadLibrary(force = false) {
  if (!fs.existsSync(CATALOG_PATH)) {
    throw new Error(`未找到艺术库索引文件: ${CATALOG_PATH}`);
  }
  const stat = fs.statSync(CATALOG_PATH);
  const phStat = fs.existsSync(PHONETIC_PATH) ? fs.statSync(PHONETIC_PATH) : null;
  const phMtime = phStat ? phStat.mtimeMs : -1;

  if (
    !force &&
    cacheState.catalog &&
    cacheState.mtimeMs === stat.mtimeMs &&
    cacheState.phoneticMtimeMs === phMtime
  ) {
    return cacheState;
  }

  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
  const profiles = new Map();
  for (const item of catalog.artists || []) {
    const pPath = path.join(PROFILES_DIR, `${item.id}.json`);
    if (fs.existsSync(pPath)) {
      profiles.set(item.id, JSON.parse(fs.readFileSync(pPath, "utf8")));
    }
  }

  let phonetic = { alias_map: {}, hanzi_pinyin: {} };
  if (fs.existsSync(PHONETIC_PATH)) {
    phonetic = JSON.parse(fs.readFileSync(PHONETIC_PATH, "utf8"));
  }

  cacheState = {
    mtimeMs: stat.mtimeMs,
    phoneticMtimeMs: phMtime,
    catalog,
    profiles,
    phonetic,
  };
  return cacheState;
}

function toArray(val) {
  if (Array.isArray(val)) return val.map((x) => String(x || "").trim()).filter(Boolean);
  if (typeof val === "string") return val.trim() ? [val.trim()] : [];
  return [];
}

function formatList(val, sep = " / ") {
  const arr = toArray(val);
  return arr.length ? arr.join(sep) : "—";
}

function hasCjk(str) {
  return /[\u4e00-\u9fff]/.test(String(str || ""));
}

function normalizeNameKey(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[·•・.\-_\s'"`()（）【】]/g, "");
}

function normalizeMediaFilter(input) {
  if (!input) return null;
  const s = String(input).trim();
  return MEDIA_ALIAS_MAP[s] || MEDIA_ALIAS_MAP[s.toLowerCase()] || s;
}

function toPinyinKeys(str, hanziMap) {
  const chars = Array.from(String(str || ""));
  const sylls = [];
  for (const ch of chars) {
    if (/[\u4e00-\u9fff]/.test(ch)) {
      if (hanziMap[ch]) sylls.push(hanziMap[ch]);
      else return null; // 含未知生僻字
    }
  }
  if (!sylls.length) return null;
  const strict = sylls.join("");
  const fuzzy = strict
    .replace(/zh/g, "z")
    .replace(/ch/g, "c")
    .replace(/sh/g, "s")
    .replace(/([aeiou])ng/g, "$1n")
    .replace(/l/g, "n");
  const broad = fuzzy
    .replace(/p/g, "b")
    .replace(/t/g, "d")
    .replace(/k/g, "g")
    .replace(/r/g, "l");
  return { strict, fuzzy, broad, len: sylls.length };
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, (_, i) => i);
  for (let j = 1; j <= n; j++) {
    let prev = dp[0];
    dp[0] = j;
    for (let i = 1; i <= m; i++) {
      const tmp = dp[i];
      if (a[i - 1] === b[j - 1]) {
        dp[i] = prev;
      } else {
        dp[i] = 1 + Math.min(prev, dp[i], dp[i - 1]);
      }
      prev = tmp;
    }
  }
  return dp[m];
}

function buildMasterNameKeys(a, aliasMap) {
  const customAliases = toArray(aliasMap[a.id]);
  const rawNames = [a.id, a.name, a.english_name, ...customAliases];
  // 若姓名中有 ·，抽出姓氏或后半段作为标准称呼候选（如 勒·柯布西耶 -> 柯布西耶）
  if ((a.name || "").includes("·")) {
    const parts = a.name.split("·").filter(Boolean);
    if (parts.length >= 2) {
      rawNames.push(parts[parts.length - 1]);
    }
  }
  if ((a.english_name || "").includes(" ")) {
    const eParts = a.english_name.split(/\s+/).filter(Boolean);
    if (eParts.length >= 2) {
      rawNames.push(eParts[eParts.length - 1]);
    }
  }
  return {
    rawNames: [...new Set(rawNames.filter(Boolean))],
    normKeys: [...new Set(rawNames.map(normalizeNameKey).filter(Boolean))],
  };
}

/**
 * 四层防误中姓名解析器：
 * L1 精确归一化命中 -> L2 正名与真异译子串命中 -> L3 中文同音拼音 / 英文容错 -> L4 荣誉称号隔离提醒
 */
function resolveMasterWithMeta(query) {
  const { catalog, profiles, phonetic } = loadLibrary();
  const aliasMap = phonetic.alias_map || {};
  const hanziMap = phonetic.hanzi_pinyin || {};
  const q = String(query || "").trim();
  if (!q) {
    throw new Error("大师名称或 id 不能为空");
  }
  const qNorm = normalizeNameKey(q);
  const artists = catalog.artists || [];

  const getProf = (a) => profiles.get(a.id) || a;

  // L1：精确归一化命中（id、name、english_name、alias_map、完整 profile.aliases）
  let exactHits = [];
  for (const a of artists) {
    const { normKeys } = buildMasterNameKeys(a, aliasMap);
    const profAliasKeys = toArray(a.aliases).map(normalizeNameKey);
    if (normKeys.includes(qNorm) || profAliasKeys.includes(qNorm)) {
      exactHits.push(a);
    }
  }
  if (exactHits.length === 1) {
    return {
      prof: getProf(exactHits[0]),
      matched_via: "exact",
      match_note: null,
    };
  }
  if (exactHits.length > 1) {
    const preview = exactHits
      .map((c) => `${c.name}(id: ${c.id}, ${c.chapter})`)
      .join("；");
    throw new Error(`名称“${q}”对应多位大师：${preview}。请使用完整中文名或 id。`);
  }

  // L2：正名与真异译子串匹配（至少 2 字符，且不扫描荣誉称号外号）
  if (qNorm.length >= 2) {
    const subHits = [];
    for (const a of artists) {
      const { normKeys } = buildMasterNameKeys(a, aliasMap);
      if (normKeys.some((k) => k.includes(qNorm))) {
        subHits.push(a);
      }
    }
    if (subHits.length === 1) {
      return {
        prof: getProf(subHits[0]),
        matched_via: "alias_substring",
        match_note: null,
      };
    }
    if (subHits.length > 1) {
      const preview = subHits
        .slice(0, 12)
        .map((c) => `${c.name}(id: ${c.id}, ${c.chapter})`)
        .join("；");
      const suffix = subHits.length > 12 ? ` 等共 ${subHits.length} 位` : "";
      throw new Error(
        `名称“${q}”存在歧义，匹配到多位大师：${preview}${suffix}。请改用精确中文全名或 id 调用。`
      );
    }
  }

  // L3A：中文同音 / 模糊音拼音匹配
  if (hasCjk(q)) {
    const qPy = toPinyinKeys(q, hanziMap);
    if (qPy) {
      const strictHits = [];
      const fuzzyHits = [];
      const nearHits = [];

      for (const a of artists) {
        const { rawNames } = buildMasterNameKeys(a, aliasMap);
        let bestLevel = 0; // 3=strict, 2=fuzzy, 1=near
        for (const rn of rawNames) {
          if (!hasCjk(rn)) continue;
          const tPy = toPinyinKeys(rn, hanziMap);
          if (!tPy) continue;
          if (tPy.strict === qPy.strict) {
            bestLevel = Math.max(bestLevel, 3);
          } else if (tPy.fuzzy === qPy.fuzzy) {
            bestLevel = Math.max(bestLevel, 2);
          } else if (
            qPy.len >= 2 &&
            Math.abs(tPy.len - qPy.len) <= 1 &&
            levenshtein(tPy.broad, qPy.broad) <= 1
          ) {
            bestLevel = Math.max(bestLevel, 1);
          }
        }
        if (bestLevel === 3) strictHits.push(a);
        else if (bestLevel === 2) fuzzyHits.push(a);
        else if (bestLevel === 1) nearHits.push(a);
      }

      const pool = strictHits.length
        ? strictHits
        : fuzzyHits.length
        ? fuzzyHits
        : nearHits;

      if (pool.length === 1) {
        return {
          prof: getProf(pool[0]),
          matched_via: "phonetic_match",
          match_note: `已按同音/近音自动识别：“${q}” → ${pool[0].name} (${pool[0].english_name})`,
        };
      }
      if (pool.length > 1) {
        const preview = pool
          .slice(0, 10)
          .map((c) => `${c.name}(id: ${c.id}, ${c.chapter})`)
          .join("；");
        throw new Error(
          `同音词“${q}”匹配到多位相似大师：${preview}。请确认并传入准确全名或 id。`
        );
      }
    }
  }

  // L3B：英文拼写容错匹配（仅纯拉丁字母且长度 >= 4）
  if (!hasCjk(q) && qNorm.length >= 4) {
    const enCandidates = [];
    for (const a of artists) {
      const { normKeys } = buildMasterNameKeys(a, aliasMap);
      let bestDist = Infinity;
      for (const k of normKeys) {
        if (!/^[a-z0-9]+$/.test(k)) continue;
        if (Math.abs(k.length - qNorm.length) > 2) continue;
        const d = levenshtein(qNorm, k);
        const maxLen = Math.max(k.length, qNorm.length);
        if (d <= 2 && d / maxLen <= 0.3) {
          bestDist = Math.min(bestDist, d);
        }
      }
      if (bestDist <= 2) {
        enCandidates.push({ dist: bestDist, artist: a });
      }
    }
    enCandidates.sort((x, y) => x.dist - y.dist);
    if (enCandidates.length > 0) {
      const minD = enCandidates[0].dist;
      const top = enCandidates.filter((c) => c.dist === minD).map((c) => c.artist);
      if (top.length === 1) {
        return {
          prof: getProf(top[0]),
          matched_via: "english_fuzzy_match",
          match_note: `已按英文拼写容错识别：“${q}” → ${top[0].name} (${top[0].english_name})`,
        };
      }
      if (top.length > 1) {
        const preview = top
          .map((c) => `${c.name} / ${c.english_name}(id: ${c.id})`)
          .join("；");
        throw new Error(
          `英文拼写“${q}”近似匹配到多位大师：${preview}。请提供更完整的姓名或 id。`
        );
      }
    }
  }

  // L4：外号描述隔离拦截（例如“毕加索”仅在张光宇“东方毕加索”描述中出现时，严禁直接误返张光宇）
  const honorHits = artists.filter((a) =>
    toArray(a.aliases).some((al) => normalizeNameKey(al).includes(qNorm))
  );
  if (honorHits.length > 0) {
    const hints = honorHits.map((x) => `${x.name}(id: ${x.id})`).join("、");
    throw new Error(
      `艺术库中未收录“${q}”。（关联提示：${hints} 的美誉别名中提及过“${q}”；如您确实要调用关联大师，请直接传入其完整姓名或 id）`
    );
  }

  throw new Error(
    `艺术库中未收录“${q}”。可先调用 search_masters 搜索关键词或流派，或按协议4联网调研扩库。`
  );
}

function buildChineseBigrams(word) {
  const chars = Array.from(word).filter((ch) => /[\u4e00-\u9fff]/.test(ch));
  if (chars.length < 4) return [];
  const res = [];
  // 先切互不重叠的两字组，再补滑动窗口两字组，去重
  for (let i = 0; i + 1 < chars.length; i += 2) {
    res.push(chars[i] + chars[i + 1]);
  }
  for (let i = 1; i + 1 < chars.length; i += 2) {
    res.push(chars[i] + chars[i + 1]);
  }
  return [...new Set(res)];
}

function extractMarkdownSection(mdText, sectionKey) {
  if (!sectionKey || sectionKey === "none") return null;
  if (sectionKey === "all") return mdText;

  let body = mdText.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
  const jsonStart = body.indexOf("<!-- AI_PROFILE_JSON_START -->");
  if (jsonStart !== -1) body = body.slice(0, jsonStart);

  const lines = body.split(/\r?\n/);
  const sections = [];
  let current = null;
  for (const line of lines) {
    const m = line.match(/^##\s+(.+)$/);
    if (m) {
      if (current) sections.push(current);
      current = { heading: m[1].trim(), content: [line] };
    } else if (current) {
      current.content.push(line);
    }
  }
  if (current) sections.push(current);

  const matchers = {
    history: /(历史|时代|理念|哲学)/,
    works: /(代表作|拉片)/,
    visual_dna: /(视觉基因|形式语法|字体与排版)/,
  };
  const re = matchers[sectionKey];
  if (!re) return null;

  const picked = sections
    .filter((s) => re.test(s.heading))
    .map((s) => s.content.join("\n").trim());
  return picked.length ? picked.join("\n\n---\n\n") : null;
}

/* ---------------- UI 工程化 & WCAG 对比度算法 ---------------- */

function hexToRgb(hex) {
  const m = String(hex || "").trim().match(/^#?([0-9a-f]{6})$/i);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function relativeLuminance(rgb) {
  const conv = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * conv(rgb.r) + 0.7152 * conv(rgb.g) + 0.0722 * conv(rgb.b);
}

function contrastRatio(hexA, hexB) {
  const rgbA = hexToRgb(hexA);
  const rgbB = hexToRgb(hexB);
  if (!rgbA || !rgbB) return 1;
  const l1 = relativeLuminance(rgbA);
  const l2 = relativeLuminance(rgbB);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return Number(((bright + 0.05) / (dark + 0.05)).toFixed(2));
}

function computeWcagAudit(palette) {
  const colors = (palette || []).filter((c) => c && c.hex && hexToRgb(c.hex));
  const candidates = [
    ...colors.map((c) => ({ name: c.name, hex: c.hex, lum: relativeLuminance(hexToRgb(c.hex)) })),
  ];
  const pairs = [];
  for (let i = 0; i < candidates.length; i++) {
    for (let j = i + 1; j < candidates.length; j++) {
      const ratio = contrastRatio(candidates[i].hex, candidates[j].hex);
      // 浅色作 bg、深色作 fg 更符合普遍可读直觉；若需反色亦可互换
      const [bg, fg] =
        candidates[i].lum >= candidates[j].lum
          ? [candidates[i], candidates[j]]
          : [candidates[j], candidates[i]];
      pairs.push({
        bg: `${bg.name} (${bg.hex})`,
        fg: `${fg.name} (${fg.hex})`,
        bg_hex: bg.hex,
        fg_hex: fg.hex,
        contrast_ratio: ratio,
        wcag_grade: ratio >= 7 ? "AAA (7:1+)" : ratio >= 4.5 ? "AA (4.5:1+)" : ratio >= 3 ? "Large Text Only (3:1+)" : "Decorative Only",
      });
    }
  }
  pairs.sort((a, b) => b.contrast_ratio - a.contrast_ratio);

  const safeTextPairs = pairs.filter((p) => p.contrast_ratio >= 4.5).slice(0, 6);
  const largeOnlyPairs = pairs
    .filter((p) => p.contrast_ratio >= 3 && p.contrast_ratio < 4.5)
    .slice(0, 4);

  // 为每个颜色推荐默认可读前景色 (#141414 或 #FFFFFF)
  const decorativeWarnings = [];
  for (const c of candidates) {
    const rDark = contrastRatio(c.hex, "#141414");
    const rLight = contrastRatio(c.hex, "#FFFFFF");
    if (Math.max(rDark, rLight) < 4.5) {
      decorativeWarnings.push(`${c.name} (${c.hex}) 对比纯黑/纯白均不足 4.5:1，禁止单独作小号正文文字或背景底`);
    } else if (safeTextPairs.length === 0) {
      const bestText = rDark >= rLight ? "#141414" : "#FFFFFF";
      safeTextPairs.push({
        bg: `${c.name} (${c.hex})`,
        fg: `工程兜底文字 (${bestText})`,
        bg_hex: c.hex,
        fg_hex: bestText,
        contrast_ratio: Math.max(rDark, rLight),
        wcag_grade: Math.max(rDark, rLight) >= 7 ? "AAA (Fallback)" : "AA (Fallback)",
      });
    }
  }

  return {
    safe_text_pairs: safeTextPairs,
    large_text_only_pairs: largeOnlyPairs,
    decorative_only_warnings: decorativeWarnings,
    best_bg_fg_recommendation: safeTextPairs[0] || null,
  };
}

function normalizeCssTokensBlock(rawCss, palette, secondaryName = null, secondaryColors = []) {
  let body = String(rawCss || "").trim();
  const rootMatch = body.match(/^:root\s*\{([\s\S]*)\}\s*$/);
  if (rootMatch) {
    body = rootMatch[1].trim();
  }

  // 从 WCAG 审计提取最安全的一对背景/正文与强调色
  const wcag = computeWcagAudit(palette);
  const best = wcag.best_bg_fg_recommendation;
  const bgHex = best ? best.bg_hex : (palette[0]?.hex || "#F5F3EE");
  const fgHex = best ? best.fg_hex : "#141414";
  const accentObj =
    palette.find((c) => c.hex !== bgHex && c.hex !== fgHex) || palette[1] || palette[0];
  const accentHex = accentObj ? accentObj.hex : "#C8A96A";

  const lines = body ? body.split(/\r?\n/).map((l) => "  " + l.trim()).filter((l) => l.trim()) : [];
  const hasSemanticBg = body.includes("--ui-bg:");
  if (!hasSemanticBg) {
    lines.push(`  /* 语义化通用工程变量 (自动通过 WCAG 对比度选择) */`);
    lines.push(`  --ui-bg: ${bgHex};`);
    lines.push(`  --ui-text: ${fgHex};`);
    lines.push(`  --ui-accent: ${accentHex};`);
  }

  if (secondaryName && secondaryColors.length) {
    lines.push(`  /* 30% 辅大师氛围点睛色 (${secondaryName}) */`);
    secondaryColors.forEach((c, idx) => {
      lines.push(`  --mix-accent-${idx + 1}: ${c.hex}; /* ${c.name} */`);
    });
  }

  return `:root {\n${lines.join("\n")}\n}`;
}

function buildUiBlueprint(prof, wcag, secondaryProf = null) {
  const ui = (prof.media_specs || {}).ui_web || {};
  const tp = prof.typography_pairing || {};
  return {
    aesthetic_direction: ui.aesthetic_direction || prof.one_liner,
    layout_rules: ui.layout_rules || "",
    micro_interaction: ui.micro_interaction || "",
    typography_stack: {
      chinese: formatList(tp.chinese),
      latin: formatList(tp.latin),
      notes: tp.notes || "",
    },
    wcag_safe_pair: wcag.best_bg_fg_recommendation,
    anti_patterns: toArray(prof.anti_patterns).concat(
      secondaryProf ? toArray(secondaryProf.anti_patterns) : []
    ).slice(0, 5),
  };
}

/* ---------------- 7 大 MCP 工具核心实现 ---------------- */

function toolSearchMasters(args = {}) {
  const { catalog, profiles, phonetic } = loadLibrary();
  const aliasMap = phonetic.alias_map || {};
  const artists = catalog.artists || [];
  const rawQuery = String(args.query || "").trim();
  const rawLow = rawQuery.toLowerCase();
  const tokens = rawLow ? rawLow.split(/\s+/).filter(Boolean) : [];
  const chapterFilter = args.chapter ? String(args.chapter).trim().toLowerCase() : "";
  const copyFilter = args.copyright_level ? String(args.copyright_level).trim().toLowerCase() : "";
  const mediaFilter = normalizeMediaFilter(args.media);
  const limit = Math.min(Math.max(Number(args.limit) || 8, 1), 25);

  const runSearch = (tokList) => {
    const exactMatches = [];
    const partialMatches = [];

    for (const a of artists) {
      if (chapterFilter && !(a.chapter || "").toLowerCase().includes(chapterFilter)) {
        continue;
      }
      if (copyFilter && (a.copyright_level || "").toLowerCase() !== copyFilter) {
        continue;
      }
      if (mediaFilter && !toArray(a.media_tags).includes(mediaFilter)) {
        continue;
      }

      const prof = profiles.get(a.id) || a;
      const customAliases = toArray(aliasMap[a.id]);
      const ironStr = toArray(prof.visual_iron_laws).join(" ");
      const ms = prof.media_specs || {};
      const sceneStr = [
        ...toArray(ms.ui_web?.best_for),
        ms.ui_web?.aesthetic_direction || "",
        ...toArray(ms.poster_brand?.brand_fit),
        ms.spatial_product?.materials || "",
        ms.spatial_product?.form_language || "",
      ].join(" ");

      const hayRaw = [
        a.id,
        a.name,
        a.english_name,
        ...toArray(a.aliases),
        ...customAliases,
        a.chapter,
        a.movement,
        a.one_liner,
        ...toArray(a.mood_tags),
        ...toArray(a.form_tags),
        ironStr,
        sceneStr,
      ].join(" ");
      const hay = hayRaw.toLowerCase();
      const hayNorm = normalizeNameKey(hayRaw);

      const matchedTokens = tokList.filter((t) => {
        const tNorm = normalizeNameKey(t);
        return hay.includes(t) || (tNorm.length >= 2 && hayNorm.includes(tNorm));
      });

      if (tokList.length && matchedTokens.length === 0) {
        continue;
      }

      let score = 0;
      for (const t of matchedTokens) {
        const tNorm = normalizeNameKey(t);
        if (normalizeNameKey(a.name).includes(tNorm)) score += 10;
        if (normalizeNameKey(a.english_name).includes(tNorm)) score += 8;
        if (customAliases.some((al) => normalizeNameKey(al).includes(tNorm))) score += 8;
        if (toArray(a.aliases).some((al) => al.toLowerCase().includes(t))) score += 6;
        if (toArray(a.mood_tags).some((m) => m.toLowerCase().includes(t))) score += 5;
        if (toArray(a.form_tags).some((f) => f.toLowerCase().includes(t))) score += 5;
        if ((a.movement || "").toLowerCase().includes(t)) score += 4;
        if ((a.one_liner || "").toLowerCase().includes(t)) score += 3;
        if (sceneStr.toLowerCase().includes(t)) score += 3;
        if (ironStr.toLowerCase().includes(t)) score += 2;
      }
      if (a.copyright_level === "green") score += 0.5;

      const record = {
        matchedCount: matchedTokens.length,
        matchedTokens,
        score,
        artist: a,
        partners: (prof.recommended_mixes || []).map((m) => m.partner).filter(Boolean),
      };

      if (!tokList.length || matchedTokens.length === tokList.length) {
        exactMatches.push(record);
      } else {
        partialMatches.push(record);
      }
    }

    return { exactMatches, partialMatches };
  };

  let { exactMatches, partialMatches } = runSearch(tokens);
  let matchMode = "filter_only";
  let pool = exactMatches;

  if (tokens.length) {
    if (exactMatches.length > 0) {
      matchMode = "exact_all";
      pool = exactMatches;
    } else if (partialMatches.length > 0) {
      matchMode = "partial_fallback";
      pool = partialMatches;
    } else if (tokens.length === 1 && hasCjk(tokens[0])) {
      // 中文无空格长词自动 Bigram 回退
      const bigrams = buildChineseBigrams(tokens[0]);
      if (bigrams.length >= 2) {
        const biRes = runSearch(bigrams);
        const combined = biRes.exactMatches.length ? biRes.exactMatches : biRes.partialMatches;
        if (combined.length > 0) {
          matchMode = "chinese_bigram_fallback";
          pool = combined;
        }
      }
    }
  }

  pool.sort((x, y) => y.matchedCount - x.matchedCount || y.score - x.score);

  const items = pool.slice(0, limit).map(({ artist: a, matchedTokens, partners }) => {
    const row = {
      id: a.id,
      name: a.name,
      english_name: a.english_name,
      chapter: a.chapter,
      movement: a.movement,
      era: a.era,
      copyright_level: a.copyright_level,
      one_liner: a.one_liner,
      primary_colors: a.primary_colors,
      mood_tags: toArray(a.mood_tags),
      form_tags: toArray(a.form_tags),
      recommended_partners: partners,
    };
    if (tokens.length) {
      row.matched_tokens = matchedTokens;
    }
    return row;
  });

  return {
    match_mode: matchMode,
    total_matched: pool.length,
    returned: items.length,
    library_total: artists.length,
    filters_applied: {
      query: args.query || null,
      chapter: args.chapter || null,
      copyright_level: args.copyright_level || null,
      media: mediaFilter || null,
    },
    masters: items,
  };
}

function toolGetMasterStyle(args = {}) {
  const { prof, matched_via, match_note } = resolveMasterWithMeta(args.name_or_id);
  const mediaArg = String(args.media || "all").trim();
  const mediaSpecs = prof.media_specs || {};

  let selectedKey = "all";
  let selectedMediaSpecs;
  if (mediaArg === "all") {
    selectedMediaSpecs = mediaSpecs;
  } else if (MEDIA_KEY_LIST.includes(mediaArg)) {
    selectedKey = mediaArg;
    selectedMediaSpecs = { [mediaArg]: { ...(mediaSpecs[mediaArg] || {}) } };
  } else {
    const zhToKey = {
      "AI 视频": "ai_video",
      "UI/网页": "ui_web",
      "平面/包装": "poster_brand",
      "AI 图像": "ai_image",
      "空间/工业产品": "spatial_product",
    };
    const mapped = zhToKey[normalizeMediaFilter(mediaArg)];
    if (!mapped) {
      throw new Error(
        `不支持的 media 参数 '${mediaArg}'，可选: all, ${MEDIA_KEY_LIST.join(", ")}`
      );
    }
    selectedKey = mapped;
    selectedMediaSpecs = { [mapped]: { ...(mediaSpecs[mapped] || {}) } };
  }

  // 若包含 ui_web，自动确保 CSS Tokens 是完整 :root 块并附加 WCAG 审计
  let wcagAudit = null;
  if (selectedMediaSpecs.ui_web) {
    const palette = prof.color_palette || [];
    wcagAudit = computeWcagAudit(palette);
    selectedMediaSpecs.ui_web = {
      ...selectedMediaSpecs.ui_web,
      normalized_css_tokens: normalizeCssTokensBlock(
        selectedMediaSpecs.ui_web.css_tokens,
        palette
      ),
    };
  }

  const absMdPath = path.join(LIB_ROOT, prof.markdown_rel_path || "");
  const out = {
    id: prof.id,
    name: prof.name,
    english_name: prof.english_name,
    matched_via,
    ...(match_note ? { match_note } : {}),
    aliases: toArray(prof.aliases),
    tier: prof.tier,
    chapter: prof.chapter,
    movement: prof.movement,
    era: prof.era,
    copyright_level: prof.copyright_level,
    copyright_guardrail: prof.copyright_guardrail,
    one_liner: prof.one_liner,
    visual_iron_laws: toArray(prof.visual_iron_laws),
    color_palette: prof.color_palette || [],
    typography_pairing: prof.typography_pairing || {},
    media_specs: selectedMediaSpecs,
    ...(wcagAudit ? { wcag_contrast_audit: wcagAudit } : {}),
    anti_patterns: toArray(prof.anti_patterns),
    recommended_mixes: prof.recommended_mixes || [],
    museum_links: prof.museum_links || [],
    markdown_abs_path: absMdPath.replace(/\\/g, "/"),
  };

  const sectionReq = args.markdown_section || (args.include_full_markdown ? "all" : "none");
  if (sectionReq && sectionReq !== "none" && fs.existsSync(absMdPath)) {
    const mdRaw = fs.readFileSync(absMdPath, "utf8");
    if (sectionReq === "all") {
      out.full_markdown = mdRaw;
    } else {
      const excerpt = extractMarkdownSection(mdRaw, sectionReq);
      if (excerpt) {
        out.markdown_section = sectionReq;
        out.markdown_excerpt = excerpt;
      }
    }
  }
  return out;
}

function sanitizeEnglishTopicHint(topic) {
  if (!hasCjk(topic)) return topic;
  return `[Subject concept: "${topic}" — express in natural English matching this product/scene]`;
}

function extractEnglishLabel(raw) {
  const s = String(raw || "");
  // 提取括弧内的英文流派名，如 "新艺术运动（Art Nouveau）" -> "Art Nouveau"
  const m = s.match(/[（(]([A-Za-z0-9\s,&'/\-]+)[)）]/);
  if (m && m[1].trim().length >= 3) return m[1].trim();
  const asciiOnly = s
    .replace(/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef“”‘’、，。；：！？《》【】（）]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\/\s,.-]+|[\/\s,.-]+$/g, "")
    .trim();
  return asciiOnly.length >= 4 ? asciiOnly : "modern design";
}

function toolMixTwoMasters(args = {}) {
  const pRes = resolveMasterWithMeta(args.primary);
  const sRes = resolveMasterWithMeta(args.secondary);
  const p = pRes.prof;
  const s = sRes.prof;

  if (p.id === s.id) {
    throw new Error(
      `主大师与辅大师均为「${p.name}」，无需自混；请直接调用 get_master_style，或挑选另一位不同大师（推荐搭档：${(p.recommended_mixes || []).map((m) => m.partner).join("、")}）。`
    );
  }

  const mediaKey = MEDIA_KEY_LIST.includes(args.media) ? args.media : "ai_video";
  const topic = String(args.topic || "").trim() || "原创视觉设计项目";

  const pMedia = (p.media_specs || {})[mediaKey] || {};
  const sMedia = (s.media_specs || {})[mediaKey] || {};
  const tp = p.typography_pairing || {};

  const primaryColors = (p.color_palette || []).slice(0, 2);
  const secondaryColors = (s.color_palette || []).slice(0, 3);
  const combinedPalette = [...primaryColors, ...secondaryColors];
  const combinedAntiPatterns = [
    ...new Set([...toArray(p.anti_patterns), ...toArray(s.anti_patterns)]),
  ];

  const pSkeletonLaws = toArray(p.visual_iron_laws).slice(0, 2).join("；");
  const pForms = toArray(p.form_tags).join("、");
  const sColorSummary = secondaryColors.map((c) => `${c.role || "点睛色"}(${c.hex})`).join("、");
  const sHexList = secondaryColors.map((c) => c.hex).join(", ");
  const pHexList = primaryColors.map((c) => c.hex).join(", ");

  let mediaExecution = {};
  let wcagAudit = null;

  if (mediaKey === "ai_video") {
    mediaExecution = {
      skeleton_camera_70: pMedia.camera_motion || "",
      atmosphere_lighting_30: sMedia.lighting_mood || "",
      texture_motion_30: sMedia.motion_texture || "",
      pacing: pMedia.pacing || "",
      synthesized_prompt_zh: `主题：${topic}。空间骨架与运镜（70% ${p.name}）：${pMedia.camera_motion || ""}，核心造型语法为${pForms}（${pSkeletonLaws}），剪辑节奏为${pMedia.pacing || "沉稳叙事节奏"}。光影材质与色域（30% ${s.name}）：引入${sColorSummary}，氛围呈现${sMedia.lighting_mood || ""}，动态质感为${sMedia.motion_texture || ""}。8K电影级实拍或精致视觉材质，画面严格围绕“${topic}”展开，不掺杂原历史画作无关物象。`,
      synthesized_prompt_en: `${sanitizeEnglishTopicHint(topic)}. 70% structural framing, proportions and camera motion anchored by ${p.english_name} (${extractEnglishLabel(p.movement)}), infused with 30% tactile lighting atmosphere and color harmony (${pHexList}, ${sHexList}) inspired by ${s.english_name} (${extractEnglishLabel(s.movement)}). Refined material physics, 8k cinematic film, strictly focused on the target subject without unrelated archival imagery.`,
      primary_style_reference: `（仅供措辞与肌理参考，勿照搬原画物象）${pMedia.prompt_zh || ""}`,
    };
  } else if (mediaKey === "ui_web") {
    wcagAudit = computeWcagAudit(combinedPalette);
    mediaExecution = {
      layout_skeleton_70: pMedia.layout_rules || "",
      aesthetic_direction_30: sMedia.aesthetic_direction || "",
      micro_interaction: pMedia.micro_interaction || "",
      merged_css_tokens: normalizeCssTokensBlock(
        pMedia.css_tokens,
        combinedPalette,
        s.name,
        secondaryColors
      ),
      ui_blueprint: buildUiBlueprint(p, wcagAudit, s),
      accent_palette_from_secondary: secondaryColors,
      typography_pairing: {
        chinese: formatList(tp.chinese),
        latin: formatList(tp.latin),
        notes: tp.notes || "",
      },
    };
  } else if (mediaKey === "poster_brand") {
    mediaExecution = {
      composition_skeleton_70: pMedia.composition || "",
      craft_finish_30: sMedia.craft_finish || "",
      brand_fit: toArray(pMedia.brand_fit),
      typography_pairing: {
        chinese: formatList(tp.chinese),
        latin: formatList(tp.latin),
      },
      brief_template: pMedia.brief_template || "",
    };
  } else if (mediaKey === "ai_image") {
    mediaExecution = {
      synthesized_prompt_zh: `创作主题：${topic}。构图与造型骨架主导（70% ${p.name}）：运用${pForms}，遵循${pSkeletonLaws}。色彩与表面材质肌理融入（30% ${s.name}）：采用考证配色${sColorSummary}，注入${sMedia.materials || s.movement}的质感与光影情绪。博物馆级工艺细节，8K超清，画面严格围绕“${topic}”本体构思，无乱码文字。`,
      synthesized_prompt_en: `${sanitizeEnglishTopicHint(topic)}. 70% compositional discipline and geometric structure in the spirit of ${p.english_name} (${extractEnglishLabel(p.movement)}), harmonized with 30% materiality, lighting mood and curated palette (${pHexList}, ${sHexList}) of ${s.english_name} (${extractEnglishLabel(s.movement)}). Museum-grade tactile finish, clean negative space, zero garbled text, 8k.`,
      primary_style_reference: `（仅供风格措辞参考，勿照搬原画物象）${pMedia.prompt_zh || ""}`,
      negative_prompt: [
        pMedia.negative_prompt,
        sMedia.negative_prompt,
        "garbled text, gibberish letters, random chinese characters, watermark",
      ]
        .filter(Boolean)
        .join(", "),
    };
  } else {
    mediaExecution = {
      form_language_70: pMedia.form_language || "",
      materials_30: sMedia.materials || "",
      lighting_atmosphere_30: sMedia.lighting_atmosphere || "",
    };
  }

  const nameResolution = {};
  if (pRes.match_note) nameResolution.primary = pRes.match_note;
  if (sRes.match_note) nameResolution.secondary = sRes.match_note;

  return {
    mix_ratio: `骨架/结构/运镜 70% (${p.name}) × 色彩/材质/光影 30% (${s.name})`,
    ...(Object.keys(nameResolution).length ? { name_resolution: nameResolution } : {}),
    topic,
    target_media: mediaKey,
    primary_master: {
      id: p.id,
      name: p.name,
      english_name: p.english_name,
      chapter: p.chapter,
      copyright_level: p.copyright_level,
      iron_laws: toArray(p.visual_iron_laws).slice(0, 3),
    },
    secondary_master: {
      id: s.id,
      name: s.name,
      english_name: s.english_name,
      chapter: s.chapter,
      copyright_level: s.copyright_level,
      iron_laws: toArray(s.visual_iron_laws).slice(0, 2),
    },
    combined_palette: {
      primary_structure_colors: primaryColors,
      secondary_atmosphere_colors: secondaryColors,
    },
    media_execution: mediaExecution,
    ...(wcagAudit ? { wcag_contrast_audit: wcagAudit } : {}),
    combined_anti_patterns: combinedAntiPatterns,
    copyright_guardrails: {
      primary: `${p.name} (${p.copyright_level}): ${p.copyright_guardrail}`,
      secondary: `${s.name} (${s.copyright_level}): ${s.copyright_guardrail}`,
    },
  };
}

function inferScenarioRoute(subject, mood) {
  const combined = `${subject || ""} ${mood || ""}`.toLowerCase();
  const matchedRoutes = [];
  for (const r of SCENARIO_ROUTES) {
    const hitCount = r.triggers.filter((kw) => combined.includes(kw.toLowerCase())).length;
    if (hitCount > 0) {
      matchedRoutes.push({ hitCount, route: r });
    }
  }
  matchedRoutes.sort((a, b) => b.hitCount - a.hitCount);
  if (matchedRoutes.length > 0) {
    return matchedRoutes[0].route;
  }
  return SCENARIO_ROUTES[4]; // 默认偏精密现代构成稳妥方案
}

function toolDesignBriefPlanner(args = {}) {
  const scenarioType = String(args.scenario_type || "product_video").trim();
  const subject = String(args.subject || "").trim();
  if (!subject) {
    throw new Error("subject（产品名称、景点名称或项目主题）不能为空");
  }
  const mood = String(args.mood || "").trim();
  const copyFilter = args.copyright_level ? String(args.copyright_level).trim().toLowerCase() : "";
  const limit = Math.min(Math.max(Number(args.limit) || 3, 2), 5);

  const { catalog, profiles } = loadLibrary();
  const route = inferScenarioRoute(subject, mood);
  const moodTokens = mood ? mood.toLowerCase().split(/\s+/).filter(Boolean) : [];
  const subjTokens = subject.toLowerCase().split(/\s+/).filter(Boolean);

  // 为 110 位大师打分筛选最契合该产品/景点/交互场景的候选
  const scored = [];
  for (const a of catalog.artists || []) {
    if (copyFilter && a.copyright_level !== copyFilter) continue;
    const prof = profiles.get(a.id) || a;
    const ms = prof.media_specs || {};
    const hay = [
      a.name,
      a.movement,
      a.one_liner,
      ...toArray(a.mood_tags),
      ...toArray(a.form_tags),
      ...toArray(prof.visual_iron_laws),
      ...toArray(ms.ui_web?.best_for),
      ...toArray(ms.poster_brand?.brand_fit),
      ms.spatial_product?.materials || "",
    ]
      .join(" ")
      .toLowerCase();

    let score = 0;
    const boostIdx = route.boostIds.indexOf(a.id);
    if (boostIdx !== -1) score += 20 - boostIdx * 2;
    for (const kw of route.expandTokens) {
      if (hay.includes(kw)) score += 3;
    }
    for (const kw of [...subjTokens, ...moodTokens]) {
      if (hay.includes(kw)) score += 5;
    }
    if (!copyFilter && a.copyright_level === "green") score += 2.5;
    if (a.copyright_level === "yellow") score += 0.5;
    scored.push({ score, artist: a, prof });
  }

  scored.sort((x, y) => y.score - x.score);
  const picked = scored.slice(0, limit);
  if (!picked.length) {
    throw new Error("未找到满足当前版权或情绪限制的风格方案，请放宽 copyright_level 后重试");
  }

  const primaryProf = picked[0].prof;
  // 为方案 B 挑选最优库内搭档或第二名
  const partnerNames = (primaryProf.recommended_mixes || []).map((m) => m.partner);
  let secondaryEntry = picked.find(
    (x) => x.prof.id !== primaryProf.id && partnerNames.includes(x.prof.name)
  );
  if (!secondaryEntry && picked.length > 1) {
    secondaryEntry = picked[1];
  } else if (!secondaryEntry) {
    const anyPartner = partnerNames.find((n) => {
      try {
        resolveMasterWithMeta(n);
        return true;
      } catch {
        return false;
      }
    });
    if (anyPartner) {
      const r = resolveMasterWithMeta(anyPartner);
      secondaryEntry = { prof: r.prof, artist: r.prof };
    }
  }

  const routesOverview = picked.map((entry, idx) => ({
    option: idx === 0 ? "方案 A（主推标杆）" : idx === 1 ? "方案 B（跨界平衡）" : `方案 ${String.fromCharCode(65 + idx)}（差异化备选）`,
    id: entry.prof.id,
    name: entry.prof.name,
    english_name: entry.prof.english_name,
    chapter: entry.prof.chapter,
    movement: entry.prof.movement,
    copyright_level: entry.prof.copyright_level,
    copyright_note: entry.prof.copyright_guardrail,
    one_liner: entry.prof.one_liner,
    primary_colors: (entry.prof.color_palette || []).map((c) => `${c.name}(${c.hex})`),
    why_fit: `造型标签[${toArray(entry.prof.form_tags).slice(0, 3).join("、")}] 契合「${subject}」视觉表达`,
  }));

  if (secondaryEntry && secondaryEntry.prof.id !== primaryProf.id) {
    routesOverview.splice(1, 0, {
      option: "黄金 7:3 混搭推荐",
      primary_70: `${primaryProf.name} (${primaryProf.id})`,
      secondary_30: `${secondaryEntry.prof.name} (${secondaryEntry.prof.id})`,
      formula: `70% ${primaryProf.name}骨架与构图节奏 × 30% ${secondaryEntry.prof.name}色彩与光影质感`,
    });
  }

  const baseResult = {
    scenario_type: scenarioType,
    subject,
    mood_preference: mood || "未限定（由艺术库智能匹配）",
    copyright_filter: copyFilter || "all (优先推荐 green 公有领域)",
    candidate_routes: routesOverview.slice(0, limit + 1),
  };

  if (scenarioType === "product_video" || scenarioType === "scenic_video") {
    const vSpec = (primaryProf.media_specs || {}).ai_video || {};
    const secProf = secondaryEntry ? secondaryEntry.prof : null;
    const secPalette = secProf ? (secProf.color_palette || []).slice(0, 2) : [];
    const paletteGuide = (primaryProf.color_palette || []).map(
      (c) => `${c.name} ${c.hex} (${c.role})`
    );
    const subjHint = sanitizeEnglishTopicHint(subject);

    baseResult.recommended_visual_bible = {
      lead_master: `${primaryProf.name} (${primaryProf.english_name})`,
      accent_master: secProf ? `${secProf.name} (${secProf.english_name})` : null,
      color_palette_distribution: paletteGuide.concat(
        secPalette.map((c) => `[30% 点睛] ${c.name} ${c.hex}`)
      ),
      camera_syntax: vSpec.camera_motion || "",
      lighting_mood: `${vSpec.lighting_mood || ""}；场景补充：${route.lightingHint}`,
      motion_texture: vSpec.motion_texture || "",
      editing_pacing: vSpec.pacing || "3–5 秒叙事呼吸节奏",
    };

    baseResult.four_shot_storyboard = [
      {
        shot: "Shot 1 · 开场建立镜（Establish）",
        purpose: `建立「${subject}」宏观环境与${primaryProf.name}标志性空间骨架`,
        camera: vSpec.camera_motion || "稳健慢推入镜",
        prompt_zh: `${subject}全景开场镜头。严格采用${primaryProf.name}的构图骨架（${toArray(primaryProf.visual_iron_laws)[0] || ""}），主色调为${(primaryProf.color_palette || []).slice(0, 3).map((c) => c.name + c.hex).join("、")}，${route.lightingHint}，8K电影摄影质感。`,
        prompt_en: `Opening wide establishing shot of ${subjHint}. Framed strictly with the spatial discipline of ${primaryProf.english_name} (${extractEnglishLabel(primaryProf.movement)}), curated palette ${(primaryProf.color_palette || []).slice(0, 3).map((c) => c.hex).join(", ")}, atmospheric daylight and tactile depth, 8k cinema.`,
      },
      {
        shot: "Shot 2 · 核心质地微距镜（Tactile Macro）",
        purpose: `聚焦「${subject}」材质细节与手工/物理纹理`,
        camera: "极缓微距滑轨推进（Shallow DOF Macro Glide）",
        prompt_zh: `${subject}核心材质微距特写。展现${vSpec.motion_texture || "真实材料肌理与光影微动"}，光线角度柔缓掠过表面，8K超清电影微距质感。`,
        prompt_en: `Intimate macro slider close-up on the core material texture of ${subjHint}, highlighting subtle surface tactility and delicate ambient micro-motion under refined studio or natural raking light, 8k cinema.`,
      },
      {
        shot: "Shot 3 · 动态情绪转场高潮（Climax Transition）",
        purpose: "制造视觉记忆锤与情绪峰值转场",
        camera: "节奏匹配跟拍 / 几何遮罩转场",
        prompt_zh: `动态高潮镜头：${subject}处于运动或光影流变之中，结合${secProf ? secProf.name + "的高级氛围色调" : primaryProf.name + "的色彩张力"}，光影粒子与层次感全面释放，节奏${vSpec.pacing || "利落有力"}。`,
        prompt_en: `Dynamic climax transition featuring ${subjHint} in graceful motion, infused with atmospheric color accents and dramatic rhythmic lighting contrast, crisp motion choreography, 8k film.`,
      },
      {
        shot: "Shot 4 · 品牌/景点落版定帧（Hero Lockup）",
        purpose: "为标题、Slogan 或 Logo 预留纯净负空间构图",
        camera: "极稳对称或非对称黄金分割缓停定格",
        prompt_zh: `定格收尾镜头：将${subject}稳置于画面一侧或下三分之一，上方或另一侧预留 35% 纯净${primaryProf.color_palette?.[0]?.name || "留白"}负空间用于后期叠加标题，无任何AI生成文字。`,
        prompt_en: `Serene closing lockup frame with ${subjHint} composed asymmetrically, leaving 35% clean uncluttered negative space for post-production typography, zero generated text, 8k.`,
      },
    ];
    baseResult.anti_patterns = toArray(primaryProf.anti_patterns);
    baseResult.copyright_guardrail = primaryProf.copyright_guardrail;
  } else if (scenarioType === "ui_web") {
    const wcag = computeWcagAudit(primaryProf.color_palette || []);
    baseResult.ui_engineering_spec = {
      lead_master: `${primaryProf.name} (${primaryProf.english_name})`,
      normalized_css_tokens: normalizeCssTokensBlock(
        primaryProf.media_specs?.ui_web?.css_tokens,
        primaryProf.color_palette || []
      ),
      wcag_contrast_audit: wcag,
      ui_blueprint: buildUiBlueprint(primaryProf, wcag),
      best_for: toArray(primaryProf.media_specs?.ui_web?.best_for),
    };
  } else {
    const pb = primaryProf.media_specs?.poster_brand || {};
    baseResult.poster_guidance = {
      lead_master: `${primaryProf.name} (${primaryProf.english_name})`,
      composition: pb.composition || "",
      craft_finish: pb.craft_finish || "",
      typography_pairing: primaryProf.typography_pairing || {},
      next_step_tip: `请直接调用 craft_safe_image_prompt(subject="${subject}", primary_master="${primaryProf.id}") 生成防乱码防塑料感平面生图 Prompt。`,
    };
  }

  return baseResult;
}

function getMediumLockedKeywords(prof) {
  const hay = `${prof.chapter} ${prof.movement} ${toArray(prof.form_tags).join(" ")}`;
  if (/浮世绘|木刻|美人画|版画/.test(hay)) {
    return {
      positiveEn: "authentic handmade washi paper grain, flat woodblock mineral ink, crisp carved linework",
      positiveZh: "纯正手漉和纸微纤肌理、平涂矿物木刻墨色、干净利落线描",
      antiPlasticEn: "3d octane render, glossy plastic skin, harsh western chiaroscuro shading, digital airbrush blur",
    };
  }
  if (/琳派|金箔|大漆|漆/.test(hay)) {
    return {
      positiveEn: "hand-applied matte square gold-leaf tactility, velvety mineral azurite and lacquer finish, outline-free flat planes",
      positiveZh: "手贴方格亚光金箔微光质感、丝绒矿石岩彩或天然生漆光泽",
      antiPlasticEn: "cheap shiny yellow chrome plastic, harsh neon reflections, cluttered 3d photo sky",
    };
  }
  if (/剪纸|水粉|野兽/.test(hay)) {
    return {
      positiveEn: "opaque chalky matte gouache cut-paper texture on warm cotton paper, razor-crisp scissor edges",
      positiveZh: "温润棉纸上哑光粉质水粉剪纸质感、锐利干脆剪裁边缘",
      antiPlasticEn: "glossy vinyl sticker, 3d plastic balloon bevel, muddy grey shadow, black cartoon outline",
    };
  }
  if (/瑞士|包豪斯|构成|极简|网格|Unigrid/i.test(hay)) {
    return {
      positiveEn: "precision Swiss screenprint matte cardstock, crisp geometric alignment, clean architectural daylight",
      positiveZh: "精密瑞士丝网印刷哑光卡纸质感、严密几何对齐与克制影棚漫射光",
      antiPlasticEn: "sloppy crooked layout, ornate baroque curls, cheap shiny metallic gradients, bloated 3d gloss",
    };
  }
  if (/工艺美术|红砖|哥特|乡土|自然/.test(hay)) {
    return {
      positiveEn: "authentic uncoated cotton rag paper, honest tactile stone, brick, oak and botanical linework",
      positiveZh: "无涂布棉浆特种纸触感、诚实石木矿砂与天然植物手造质感",
      antiPlasticEn: "cheap synthetic plastic veneer, glossy laminated surface, neon cyberpunk colors",
    };
  }
  return {
    positiveEn: "museum-grade editorial photography and fine uncoated matte print materiality, authentic tactile grain",
    positiveZh: "博物馆级高端平面摄影与无涂布特种哑光印刷材质肌理",
    antiPlasticEn: "cheap plastic sheen, generic AI oversaturated gloss, muddy dark artifacts, blurry edges",
  };
}

function toolCraftSafeImagePrompt(args = {}) {
  const subject = String(args.subject || "").trim();
  if (!subject) {
    throw new Error("subject（需要生成的画面主体）不能为空");
  }
  const pRes = resolveMasterWithMeta(args.primary_master);
  const p = pRes.prof;
  let s = null;
  let sRes = null;
  if (args.secondary_master) {
    sRes = resolveMasterWithMeta(args.secondary_master);
    s = sRes.prof;
    if (s.id === p.id) s = null;
  }

  const aspectRatio = String(args.aspect_ratio || "3:4").trim();
  const textMode = args.text_mode === "native_text" ? "native_text" : "clean_layout";
  const safeZone = ["top", "bottom", "left", "right", "center"].includes(args.layout_safe_zone)
    ? args.layout_safe_zone
    : "top";
  const headline = String(args.headline_text || "").trim();
  const targetModel = String(args.target_model || "general").trim();

  const mediumLock = getMediumLockedKeywords(p);
  const palette = s
    ? [...(p.color_palette || []).slice(0, 3), ...(s.color_palette || []).slice(0, 2)]
    : p.color_palette || [];
  const hexList = palette.map((c) => c.hex).join(", ");
  const colorZh = palette.map((c) => `${c.role || "主色调"}(${c.hex})`).join("、");

  const zoneTextEn = {
    top: "upper 30% clean uncluttered solid negative space reserved for later typography",
    bottom: "bottom 30% clean uncluttered solid negative space reserved for later typography",
    left: "left 35% clean uncluttered solid negative space reserved for later typography",
    right: "right 35% clean uncluttered solid negative space reserved for later typography",
    center: "balanced framing with generous breathing room around the focal subject",
  }[safeZone];

  const zoneTextZh = {
    top: "画面上方预留 30% 纯净无杂物负空间作为后期标题排版安全区",
    bottom: "画面下方预留 30% 纯净无杂物负空间作为后期标题排版安全区",
    left: "画面左侧预留 35% 纯净无杂物负空间作为后期标题排版安全区",
    right: "画面右侧预留 35% 纯净无杂物负空间作为后期标题排版安全区",
    center: "中心主体四周保留充足干净呼吸留白区",
  }[safeZone];

  let textRuleEn = `${zoneTextEn}, strictly no embedded text, zero letters or logos`;
  let textRuleZh = `${zoneTextZh}，画面内严禁生成任何文字、字母或虚假水印标`;
  let textNegative =
    "garbled text, gibberish letters, random chinese characters, misspelled words, cluttered typography, watermark, signature, fake logo";

  if (textMode === "native_text" && headline) {
    textRuleEn = `clean editorial composition with bold, crisp, minimal typography placing the short title "${headline}" cleanly inside the ${safeZone} safe zone, zero extra unreadable subtext`;
    textRuleZh = `在画面${safeZone}留白安全区清晰排版极简短标题「${headline}」，严禁生成多余小号乱码副文案`;
    textNegative =
      "garbled tiny subtext, overlapping messy letters, broken strokes, misspelled words, watermark";
  }

  const subjEn = sanitizeEnglishTopicHint(subject);
  const pLawsZh = toArray(p.visual_iron_laws).slice(0, 2).join("；");
  const pFormsZh = toArray(p.form_tags).slice(0, 4).join("、");

  const promptZh = [
    `平面海报级高精度创意视觉，画面主体为【${subject}】`,
    `核心美学骨架（${p.name}，${p.movement}）：运用${pFormsZh}，遵循${pLawsZh}`,
    s ? `辅以（${s.name}）的色彩氛围与材质调性` : null,
    `考证色域严格锁定：${colorZh}`,
    `物理材质与媒介规范：${mediumLock.positiveZh}`,
    textRuleZh,
    `画面严禁出现原历史名作的无关杂物（如与「${subject}」无关的植物/人物原型），8K 超清。`,
  ]
    .filter(Boolean)
    .join("；") + "。";

  const promptEn = [
    `High-craft poster design artwork featuring ${subjEn}`,
    `composed strictly through the geometric skeleton, spatial balance and visual principles of ${p.english_name} (${extractEnglishLabel(p.movement)})`,
    s ? `harmonized with the surface mood and palette sensibilities of ${s.english_name}` : null,
    `curated color palette (${hexList})`,
    mediumLock.positiveEn,
    textRuleEn,
    `clean focal clarity, zero unrelated archival motifs, 8k resolution`,
  ]
    .filter(Boolean)
    .join(", ") + ".";

  const rawNegParts = [
    textNegative,
    mediumLock.antiPlasticEn,
    p.media_specs?.ai_image?.negative_prompt,
    s?.media_specs?.ai_image?.negative_prompt,
  ].filter(Boolean);
  const negTokens = [];
  const seenNeg = new Set();
  for (const part of rawNegParts) {
    for (const tok of String(part).split(/[,，]\s*/)) {
      const clean = tok.trim();
      if (clean && !seenNeg.has(clean.toLowerCase())) {
        seenNeg.add(clean.toLowerCase());
        negTokens.push(clean);
      }
    }
  }
  const negativePrompt = negTokens.join(", ");

  const modelParams = {
    aspect_ratio: aspectRatio,
    midjourney: `--ar ${aspectRatio} --style raw --stylize 150 --no ${negTokens.slice(0, 14).join(", ")}`,
    flux: "建议使用 CFG 3.5–4.5，clean_layout 模式下可先出纯净无字底图，再叠入真实中英文字体图层（字体建议见 typography_pairing）",
    jimeng_or_keling:
      textMode === "clean_layout"
        ? `推荐选 ${aspectRatio} 比例直接粘入 prompt_zh 与 negative_prompt，出图后在 Figma / PS 中叠字零错别字`
        : `仅支持原生汉字渲染模型可用 prompt_zh 直出短标题「${headline}」，若标题出错立刻退回 clean_layout 模式`,
  };

  return {
    target_model: targetModel,
    text_mode: textMode,
    layout_safe_zone: safeZone,
    aspect_ratio: aspectRatio,
    masters_used: {
      primary: `${p.name} (${p.copyright_level})`,
      ...(s ? { secondary: `${s.name} (${s.copyright_level})` } : {}),
    },
    ...(pRes.match_note || (sRes && sRes.match_note)
      ? {
          name_resolution: {
            ...(pRes.match_note ? { primary: pRes.match_note } : {}),
            ...(sRes && sRes.match_note ? { secondary: sRes.match_note } : {}),
          },
        }
      : {}),
    prompt_zh: promptZh,
    prompt_en: promptEn,
    negative_prompt: negativePrompt,
    typography_for_post_layout: p.typography_pairing || {},
    model_params: modelParams,
    copyright_guardrails: {
      primary: p.copyright_guardrail,
      ...(s ? { secondary: s.copyright_guardrail } : {}),
    },
    qa_checklist: [
      "检查文字区：clean_layout 模式下画面是否干净无 AI 鬼画符乱码",
      "检查主体隔离：画面主角是否严格聚焦于当前产品/主题，无旧画作花鸟人物串台",
      "检查质感：是否呈真实印刷/和纸/哑光材质感，无廉价 3D 塑料反光",
      "检查色域：是否严格落在考证五色板比例内，未偏色为夜店霓虹光",
      "检查版权红线：yellow/red 大师已确保未生成受保护的经典原型与注册商标",
    ],
  };
}

function toolMixTwoMastersWrapper(args = {}) {
  return toolMixTwoMasters(args);
}

function toolListChapters(args = {}) {
  const includeNames = args.include_names !== false;
  const { catalog } = loadLibrary();
  const artists = catalog.artists || [];
  const copyrightTotals = { green: 0, yellow: 0, red: 0 };
  const byChapter = new Map();

  for (const a of artists) {
    if (copyrightTotals[a.copyright_level] != null) {
      copyrightTotals[a.copyright_level]++;
    }
    const ch = a.chapter || "未分类";
    if (!byChapter.has(ch)) byChapter.set(ch, []);
    byChapter.get(ch).push(a);
  }

  const chapters = [];
  for (const [chapter, list] of byChapter.entries()) {
    const entry = {
      chapter,
      count: list.length,
    };
    if (includeNames) {
      entry.masters = list.map((x) => ({
        id: x.id,
        name: x.name,
        copyright_level: x.copyright_level,
      }));
    }
    chapters.push(entry);
  }

  return {
    generated_at: catalog.generated_at,
    total_artists: artists.length,
    chapters_count: chapters.length,
    copyright_totals: copyrightTotals,
    paths: {
      library_root: LIB_ROOT.replace(/\\/g, "/"),
      workbench_html: path.join(LIB_ROOT, "workbench", "index.html").replace(/\\/g, "/"),
      overview_md: path.join(LIB_ROOT, "00 艺术库总览与全书脉络.md").replace(/\\/g, "/"),
    },
    chapters,
  };
}

function runPythonBuild() {
  const candidates = [
    ["python", [BUILD_SCRIPT]],
    ["py", ["-3", BUILD_SCRIPT]],
    ["python3", [BUILD_SCRIPT]],
  ];
  const env = {
    ...process.env,
    PYTHONIOENCODING: "utf-8",
    PYTHONUTF8: "1",
  };
  let lastErr = null;
  for (const [cmd, cmdArgs] of candidates) {
    try {
      return execFileSync(cmd, cmdArgs, {
        cwd: LIB_ROOT,
        encoding: "utf8",
        timeout: 60000,
        env,
      });
    } catch (err) {
      lastErr = err;
      if (err && err.code === "ENOENT") continue;
      throw err;
    }
  }
  throw lastErr || new Error("未在系统中找到可用的 Python 3 解释器");
}

function toolRebuildArtLibrary() {
  if (!fs.existsSync(BUILD_SCRIPT)) {
    throw new Error(`未找到编译脚本: ${BUILD_SCRIPT}`);
  }
  const stdout = runPythonBuild();
  cacheState = {
    mtimeMs: -1,
    phoneticMtimeMs: -1,
    catalog: null,
    profiles: new Map(),
    phonetic: { alias_map: {}, hanzi_pinyin: {} },
  };
  const { catalog } = loadLibrary(true);
  const lines = stdout.trim().split(/\r?\n/);
  return {
    status: "ok",
    total_artists: catalog.total_artists,
    generated_at: catalog.generated_at,
    summary_lines: lines.slice(0, 3).concat(lines.slice(-3)),
  };
}

const TOOLS = [
  {
    name: "search_masters",
    description:
      "在 110 位 S 级《世界现代设计史》大师库中按关键词（支持中文连词切分、中英文异译、场景词如“耳机/香水/茶饮”）、章节、版权等级或媒介反推大师，带出黄金搭档列表。",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description:
            "检索关键词，支持多词或连词（如 '日本金箔'、'暗黑 奢华'、'耳机'、'包豪斯 几何'、'Korin'）",
        },
        chapter: {
          type: "string",
          description: "可选章节过滤关键字，如 '第03章'、'包豪斯'、'第98章'、'第99章'",
        },
        copyright_level: {
          type: "string",
          enum: ["green", "yellow", "red"],
          description: "可选版权安全等级过滤：green(公有领域)/yellow(谨慎衍生)/red(强版权保护)",
        },
        media: {
          type: "string",
          description:
            "可选优先媒介过滤，如 'AI 视频'、'UI/网页'、'平面/包装'、'AI 图像'、'空间/工业产品'",
        },
        limit: {
          type: "integer",
          description: "返回结果上限（默认 8，最大 25）",
          default: 8,
        },
      },
    },
    handler: toolSearchMasters,
  },
  {
    name: "get_master_style",
    description:
      "精确提取单大师视觉语法（支持中文同音/近音识别如“木夏”→穆夏、异译及英文拼写容错如“Korin”/“Bierdsley”）。在 ui_web 模式下自动附带合法 :root CSS Variables 与实时 WCAG 色彩对比度审计。",
    inputSchema: {
      type: "object",
      properties: {
        name_or_id: {
          type: "string",
          description: "大师中文名、同音异译名、英文名/拼写、或 slug id",
        },
        media: {
          type: "string",
          enum: [
            "all",
            "ai_video",
            "ui_web",
            "poster_brand",
            "ai_image",
            "spatial_product",
          ],
          description: "指定需要提取的媒介，默认 'all'；单任务强烈建议传对应媒介节省上下文",
          default: "all",
        },
        include_full_markdown: {
          type: "boolean",
          description: "是否附带原文完整 Markdown（默认 false，建议优先用 markdown_section 按节取用）",
          default: false,
        },
        markdown_section: {
          type: "string",
          enum: ["none", "history", "works", "visual_dna", "all"],
          description:
            "按节提取 Obsidian 原文考证：none(不返回)、history(时代理念)、works(代表作拉片)、visual_dna(形式语法与色彩排版)、all(全文)",
          default: "none",
        },
      },
      required: ["name_or_id"],
    },
    handler: toolGetMasterStyle,
  },
  {
    name: "mix_two_masters",
    description:
      "按 70% 主大师骨架 + 30% 辅大师肌理/色域融合两位大师（支持同音与英文识别、禁止同人自混），产出无原画物象污染的中英文融合指令、合并版合法 :root CSS Tokens（含 WCAG 审计）与联合避坑版权红线。",
    inputSchema: {
      type: "object",
      properties: {
        primary: {
          type: "string",
          description: "主大师（占 70% 骨架/构图/运镜/栅格），支持中文同音/英文/id",
        },
        secondary: {
          type: "string",
          description: "辅大师（占 30% 色彩/材质/光影情绪），支持中文同音/英文/id",
        },
        media: {
          type: "string",
          enum: [
            "ai_video",
            "ui_web",
            "poster_brand",
            "ai_image",
            "spatial_product",
          ],
          description: "目标媒介（默认 ai_video）",
          default: "ai_video",
        },
        topic: {
          type: "string",
          description: "你的创作主题或产品/景点名称",
        },
      },
      required: ["primary", "secondary"],
    },
    handler: toolMixTwoMastersWrapper,
  },
  {
    name: "design_brief_planner",
    description:
      "针对具体产品或景点视频（product_video/scenic_video）、UI交互网页（ui_web）或平面海报（poster_image），自动从 110 位大师库中规划 3 套风格备选路线，并输出完整视觉圣经、四段式镜头结构蓝图或 WCAG 网页工程规范。",
    inputSchema: {
      type: "object",
      properties: {
        scenario_type: {
          type: "string",
          enum: ["product_video", "scenic_video", "ui_web", "poster_image"],
          description: "策划场景类型：产品视频 / 景点文旅视频 / UI交互网页 / 平面海报",
        },
        subject: {
          type: "string",
          description: "具体的产品、品牌或景点地貌，如 '主动降噪钛金属头戴耳机'、'西湖秋日晨雾山水'",
        },
        mood: {
          type: "string",
          description: "可选期望情绪或氛围关键词，如 '清冷高级'、'东方金箔奢华'、'温暖治愈'",
        },
        copyright_level: {
          type: "string",
          enum: ["green", "yellow", "red"],
          description: "可选版权过滤（商业投放强烈建议传 'green'）",
        },
        limit: {
          type: "integer",
          description: "候选路线数量（默认 3）",
          default: 3,
        },
      },
      required: ["scenario_type", "subject"],
    },
    handler: toolDesignBriefPlanner,
  },
  {
    name: "craft_safe_image_prompt",
    description:
      "平面/海报 AI 出图防错专用编译器：默认预留 25–40% 纯净文字排版安全区（clean_layout）彻底防 AI 乱码鬼画符，锁死物理印刷材质反塑料感，净化纯英文 Prompt，去除旧画作元素串台并叠加版权去原型负向封杀。",
    inputSchema: {
      type: "object",
      properties: {
        subject: {
          type: "string",
          description: "需要出图的核心产品或海报主题，如 '极简钛金属降噪耳机新品上市海报'",
        },
        primary_master: {
          type: "string",
          description: "主控大师（支持中文同音/英文/id）",
        },
        secondary_master: {
          type: "string",
          description: "可选辅控大师（提供 30% 色彩与肌理）",
        },
        aspect_ratio: {
          type: "string",
          description: "画幅比例，如 '3:4'（默认）、'2:3'、'1:1'、'16:9'、'9:16'",
          default: "3:4",
        },
        text_mode: {
          type: "string",
          enum: ["clean_layout", "native_text"],
          description:
            "文字处理策略：clean_layout(默认，留出纯净排版区后期叠字，绝对零乱码) / native_text(直出短标题)",
          default: "clean_layout",
        },
        headline_text: {
          type: "string",
          description: "仅当 text_mode='native_text' 时填入 2–8 字短标题",
        },
        layout_safe_zone: {
          type: "string",
          enum: ["top", "bottom", "left", "right", "center"],
          description: "排版留白安全区方位（默认 'top'）",
          default: "top",
        },
        target_model: {
          type: "string",
          enum: ["general", "midjourney", "flux", "jimeng"],
          description: "目标生图模型以适配参数建议（默认 'general'）",
          default: "general",
        },
      },
      required: ["subject", "primary_master"],
    },
    handler: toolCraftSafeImagePrompt,
  },
  {
    name: "list_chapters",
    description:
      "查看《世界现代设计史艺术库》全 12 个章节脉络、各章大师分布、版权分布统计及本地 Obsidian/离线工作台路径。",
    inputSchema: {
      type: "object",
      properties: {
        include_names: {
          type: "boolean",
          description: "是否列出每章下的大师 ID 与姓名列表，默认 true",
          default: true,
        },
      },
    },
    handler: toolListChapters,
  },
  {
    name: "rebuild_art_library",
    description:
      "在 Obsidian 中新增或修改大师 .md 档案后，立即运行全库 Schema 校验并重新生成 catalog.json、ai_profiles 与离线工作台 HTML，同时热刷新服务缓存。",
    inputSchema: {
      type: "object",
      properties: {},
    },
    handler: toolRebuildArtLibrary,
  },
];

const TOOL_MAP = new Map(TOOLS.map((t) => [t.name, t]));

function writeJsonRpc(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

function handleJsonRpc(req) {
  const { id, method, params } = req || {};
  const hasId = id !== undefined && id !== null;

  try {
    if (method === "initialize") {
      if (hasId) {
        writeJsonRpc({
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: (params && params.protocolVersion) || "2024-11-05",
            capabilities: { tools: {} },
            serverInfo: {
              name: "design-history-engine-artlib",
              version: "1.2.0",
            },
          },
        });
      }
      return;
    }

    if (method === "notifications/initialized" || method === "notifications/cancelled") {
      return;
    }

    if (method === "ping") {
      if (hasId) writeJsonRpc({ jsonrpc: "2.0", id, result: {} });
      return;
    }

    if (method === "tools/list") {
      if (hasId) {
        writeJsonRpc({
          jsonrpc: "2.0",
          id,
          result: {
            tools: TOOLS.map(({ name, description, inputSchema }) => ({
              name,
              description,
              inputSchema,
            })),
          },
        });
      }
      return;
    }

    if (method === "tools/call") {
      const toolName = params && params.name;
      const toolArgs = (params && params.arguments) || {};
      const tool = TOOL_MAP.get(toolName);
      if (!tool) {
        if (hasId) {
          writeJsonRpc({
            jsonrpc: "2.0",
            id,
            error: { code: -32601, message: `Unknown tool: ${toolName}` },
          });
        }
        return;
      }
      try {
        const resultObj = tool.handler(toolArgs);
        if (hasId) {
          writeJsonRpc({
            jsonrpc: "2.0",
            id,
            result: {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(resultObj, null, 2),
                },
              ],
            },
          });
        }
      } catch (toolErr) {
        if (hasId) {
          writeJsonRpc({
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              content: [
                {
                  type: "text",
                  text: `工具执行失败: ${toolErr && toolErr.message ? toolErr.message : String(toolErr)}`,
                },
              ],
            },
          });
        }
      }
      return;
    }

    if (hasId) {
      writeJsonRpc({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      });
    }
  } catch (err) {
    process.stderr.write(`[design-history-engine] Error: ${err.stack || err}\n`);
    if (hasId) {
      writeJsonRpc({
        jsonrpc: "2.0",
        id,
        error: { code: -32603, message: err.message || "Internal error" },
      });
    }
  }
}

function runCli(argv) {
  const sub = argv[0];
  if (!sub || sub === "--help" || sub === "-h" || sub === "list") {
    const summary = TOOLS.map((t) => ({
      name: t.name,
      description: t.description,
      properties: Object.keys(t.inputSchema.properties || {}),
    }));
    process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
    return;
  }
  const tool = TOOL_MAP.get(sub);
  if (!tool) {
    process.stderr.write(`Unknown CLI tool: ${sub}\n`);
    process.exit(1);
  }
  const rawArg = argv[1] || "{}";
  const parsed = JSON.parse(rawArg);
  const out = tool.handler(parsed);
  process.stdout.write(JSON.stringify(out, null, 2) + "\n");
}

function startStdioServer() {
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });
  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const msg = JSON.parse(trimmed);
      handleJsonRpc(msg);
    } catch (parseErr) {
      process.stderr.write(`[design-history-engine] Invalid JSON line: ${parseErr.message}\n`);
    }
  });
}

const isMain =
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const args = process.argv.slice(2);
  if (args[0] === "--cli") {
    runCli(args.slice(1));
  } else {
    startStdioServer();
  }
}

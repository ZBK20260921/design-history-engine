#!/usr/bin/env python3
"""世界现代设计史艺术库编译与质量校验脚本（零第三方依赖）"""

from __future__ import annotations

import datetime
import json
import re
import sys
from pathlib import Path

LIB_ROOT = Path(__file__).resolve().parent.parent
ARTISTS_DIR = LIB_ROOT / "艺术家"
DATA_DIR = LIB_ROOT / "data"
PROFILES_DIR = DATA_DIR / "ai_profiles"
WORKBENCH_TEMPLATE = LIB_ROOT / "workbench" / "template.html"
WORKBENCH_OUT = LIB_ROOT / "workbench" / "index.html"

START_MARKER = "<!-- AI_PROFILE_JSON_START -->"
END_MARKER = "<!-- AI_PROFILE_JSON_END -->"

REQUIRED_KEYS = [
    "id",
    "name",
    "english_name",
    "tier",
    "chapter",
    "movement",
    "copyright_level",
    "one_liner",
    "visual_iron_laws",
    "color_palette",
    "typography_pairing",
    "media_specs",
    "anti_patterns",
    "recommended_mixes",
    "museum_links",
]

REQUIRED_MEDIA_KEYS = [
    "ai_video",
    "ui_web",
    "poster_brand",
    "ai_image",
    "spatial_product",
]

HEX_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")
CJK_RE = re.compile(r"[\u4e00-\u9fff]")

STANDARD_MEDIA_TAGS = [
    "AI 视频",
    "UI/网页",
    "平面/包装",
    "AI 图像",
    "空间/工业产品",
]


def normalize_str_list(val: object, split_pattern: str = r"[、，,]\s*") -> list[str]:
    """统一将字符串或列表归一化为非空字符串列表"""
    if isinstance(val, list):
        return [str(x).strip() for x in val if str(x).strip()]
    if isinstance(val, str):
        text = val.strip()
        if not text:
            return []
        parts = [p.strip() for p in re.split(split_pattern, text) if p.strip()]
        return parts or [text]
    return []


def normalize_profile_schema(profile: dict) -> dict:
    """保证输出给工作台与 MCP 的 Profile 字段结构 100% 强一致"""
    out = json.loads(json.dumps(profile, ensure_ascii=False))
    out["media_tags"] = list(STANDARD_MEDIA_TAGS)

    tp = out.get("typography_pairing")
    if isinstance(tp, dict):
        tp["chinese"] = normalize_str_list(tp.get("chinese"), r"[、，,]\s*")
        tp["latin"] = normalize_str_list(tp.get("latin"), r"[、，,]\s*")

    ms = out.get("media_specs")
    if isinstance(ms, dict):
        ui = ms.get("ui_web")
        if isinstance(ui, dict):
            ui["best_for"] = normalize_str_list(ui.get("best_for"), r"[、，,]\s*")
        pb = ms.get("poster_brand")
        if isinstance(pb, dict):
            pb["brand_fit"] = normalize_str_list(pb.get("brand_fit"), r"[、，,]\s*")
    return out


def extract_json_block(text: str, file_path: Path) -> dict:
    """提取并解析 AI_PROFILE_JSON_START 与 AI_PROFILE_JSON_END 之间的 JSON"""
    start_idx = text.find(START_MARKER)
    end_idx = text.find(END_MARKER)
    if start_idx == -1 or end_idx == -1 or end_idx <= start_idx:
        raise ValueError(f"{file_path.name}: 缺少有效的 AI_PROFILE_JSON_START / END 标记")

    raw_block = text[start_idx + len(START_MARKER) : end_idx].strip()
    # 剥离 ```json ... ``` 包裹
    raw_block = re.sub(r"^```(?:json)?\s*", "", raw_block)
    raw_block = re.sub(r"\s*```$", "", raw_block).strip()

    try:
        return json.loads(raw_block)
    except json.JSONDecodeError as exc:
        raise ValueError(f"{file_path.name}: AI_PROFILE_JSON 解析失败: {exc}") from exc


def count_body_cjk(text: str) -> int:
    """计算正文有效汉字数（去除 YAML Frontmatter 与 AI_PROFILE_JSON 块）"""
    cleaned = text
    if cleaned.startswith("---"):
        parts = cleaned.split("---", 2)
        if len(parts) == 3:
            cleaned = parts[2]
    start_idx = cleaned.find(START_MARKER)
    if start_idx != -1:
        cleaned = cleaned[:start_idx]
    return len(CJK_RE.findall(cleaned))


def validate_profile(profile: dict, file_path: Path) -> list[str]:
    """校验 Schema 完整性，返回错误列表"""
    errors: list[str] = []
    for key in REQUIRED_KEYS:
        if key not in profile or profile[key] in (None, "", []):
            errors.append(f"{file_path.name}: 缺少必填字段 '{key}'")

    if profile.get("copyright_level") not in {"green", "yellow", "red"}:
        errors.append(f"{file_path.name}: copyright_level 必须为 green/yellow/red")

    palette = profile.get("color_palette", [])
    if not isinstance(palette, list) or len(palette) < 3:
        errors.append(f"{file_path.name}: color_palette 至少需要 3 个颜色对象")
    else:
        for idx, item in enumerate(palette):
            hex_val = item.get("hex", "")
            if not HEX_RE.match(hex_val):
                errors.append(f"{file_path.name}: color_palette[{idx}].hex '{hex_val}' 非法")

    media_specs = profile.get("media_specs", {})
    for m_key in REQUIRED_MEDIA_KEYS:
        if m_key not in media_specs or not isinstance(media_specs[m_key], dict):
            errors.append(f"{file_path.name}: media_specs 缺少 '{m_key}'")

    return errors


def chapter_sort_key(chapter: str) -> tuple[int, str]:
    """按章节编号（02..11, 98, 99）与名称稳定排序"""
    m = re.search(r"(\d+)", chapter or "")
    num = int(m.group(1)) if m else 999
    return (num, chapter or "")


def main() -> int:
    if not ARTISTS_DIR.exists():
        print(f"[ERROR] 未找到艺术家目录: {ARTISTS_DIR}", file=sys.stderr)
        return 1

    md_files = sorted(ARTISTS_DIR.rglob("*.md"))
    if not md_files:
        print("[ERROR] 艺术家目录下没有任何 .md 文件", file=sys.stderr)
        return 1

    PROFILES_DIR.mkdir(parents=True, exist_ok=True)
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    all_errors: list[str] = []
    warnings: list[str] = []
    seen_ids: set[str] = set()
    catalog_entries: list[dict] = []
    full_profiles: list[dict] = []

    for md_path in md_files:
        text = md_path.read_text(encoding="utf-8")
        try:
            profile = extract_json_block(text, md_path)
        except ValueError as exc:
            all_errors.append(str(exc))
            continue

        errs = validate_profile(profile, md_path)
        if errs:
            all_errors.extend(errs)
            continue

        artist_id = profile["id"]
        if artist_id in seen_ids:
            all_errors.append(f"{md_path.name}: 发现重复 id '{artist_id}'")
            continue
        seen_ids.add(artist_id)

        cjk_count = count_body_cjk(text)
        if profile.get("tier") == "S" and cjk_count < 2200:
            warnings.append(
                f"[WARN] {md_path.name} ({profile['name']}) 为 S 级档案，但正文仅 {cjk_count} 汉字（建议 >= 2500 汉字）"
            )

        rel_md = md_path.relative_to(LIB_ROOT).as_posix()
        rel_profile = f"data/ai_profiles/{artist_id}.json"

        enriched_profile = normalize_profile_schema(profile)
        enriched_profile["char_count"] = cjk_count
        enriched_profile["markdown_rel_path"] = rel_md
        full_profiles.append(enriched_profile)

        # 写入独立 AI Profile JSON
        profile_out = PROFILES_DIR / f"{artist_id}.json"
        profile_out.write_text(
            json.dumps(enriched_profile, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )

        # 写入轻量 catalog 路由条目
        catalog_entries.append(
            {
                "id": artist_id,
                "name": enriched_profile["name"],
                "english_name": enriched_profile["english_name"],
                "aliases": enriched_profile.get("aliases", []),
                "tier": enriched_profile["tier"],
                "chapter": enriched_profile["chapter"],
                "movement": enriched_profile["movement"],
                "era": enriched_profile.get("era", ""),
                "copyright_level": enriched_profile["copyright_level"],
                "one_liner": enriched_profile["one_liner"],
                "mood_tags": enriched_profile.get("mood_tags", []),
                "form_tags": enriched_profile.get("form_tags", []),
                "media_tags": enriched_profile.get("media_tags", []),
                "primary_colors": [c["hex"] for c in enriched_profile.get("color_palette", [])],
                "char_count": cjk_count,
                "markdown_rel_path": rel_md,
                "profile_rel_path": rel_profile,
            }
        )

    if all_errors:
        print("=== Schema 校验失败 ===", file=sys.stderr)
        for err in all_errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    catalog_entries.sort(key=lambda item: (chapter_sort_key(item.get("chapter", "")), item.get("name", "")))
    full_profiles.sort(key=lambda item: (chapter_sort_key(item.get("chapter", "")), item.get("name", "")))

    today_str = datetime.date.today().isoformat()
    catalog_data = {
        "generated_at": today_str,
        "total_artists": len(catalog_entries),
        "artists": catalog_entries,
    }
    (DATA_DIR / "catalog.json").write_text(
        json.dumps(catalog_data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    # 编译离线 HTML 工作台
    if not WORKBENCH_TEMPLATE.exists():
        print(f"[ERROR] 缺少 HTML 模板: {WORKBENCH_TEMPLATE}", file=sys.stderr)
        return 1

    template_html = WORKBENCH_TEMPLATE.read_text(encoding="utf-8")
    if "__ART_LIBRARY_DATA_JSON__" not in template_html:
        print("[ERROR] HTML 模板缺少占位符 __ART_LIBRARY_DATA_JSON__", file=sys.stderr)
        return 1

    workbench_payload = {
        "generated_at": today_str,
        "total_artists": len(full_profiles),
        "artists": full_profiles,
    }
    safe_json = json.dumps(workbench_payload, ensure_ascii=False).replace("</", "<\\/")
    out_html = template_html.replace("__ART_LIBRARY_DATA_JSON__", safe_json)
    WORKBENCH_OUT.write_text(out_html, encoding="utf-8")

    print("=== 世界现代设计史艺术库 编译校验通过 ===")
    print(f"收录大师总数: {len(full_profiles)}")
    for item in catalog_entries:
        print(
            f"  [OK] {item['name']} ({item['id']}) | {item['tier']}级 | 版权:{item['copyright_level']} | 正文 {item['char_count']} 汉字"
        )
    for w in warnings:
        print(w)
    print(f"生成索引: {DATA_DIR / 'catalog.json'}")
    print(f"生成工作台: {WORKBENCH_OUT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

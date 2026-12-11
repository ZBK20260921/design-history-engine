#!/usr/bin/env python3
"""从私人 Obsidian 艺术库单向脱敏同步到开源仓库 library/ 目录。"""

from __future__ import annotations

import argparse
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
LIB_DEST = REPO_ROOT / "library"

SYNC_DIRS = ["艺术家", "流派与运动", "模板"]
SYNC_TOP_FILES = [
    "00 艺术库总览与全书脉络.md",
    "01 设计实战场景反查表.md",
    "02 艺术家风格看板.base",
]


def sanitize_overview_md(text: str) -> str:
    """脱敏 00 总览文档中的本机路径和插件路径描述。"""
    text = re.sub(
        r'```powershell\s*\n\s*python\s+"[^"]*build_art_library\.py"\s*\n\s*```',
        "```bash\npython library/scripts/build_art_library.py\n```",
        text,
        flags=re.MULTILINE,
    )
    text = re.sub(
        r"位于\s*`[^`]*\.gemini/config/plugins/design-history-engine/`",
        "支持 Antigravity、Claude Code/Desktop、Cursor、Windsurf、Cline 与 `--cli` 模式",
        text,
    )
    return text


def sanitize_base_file(text: str) -> str:
    """将 Obsidian Base 文件夹过滤条件转为相对 library/ 根目录的写法。"""
    return re.sub(
        r'file\.inFolder\("[^"]*艺术家"\)',
        'file.inFolder("艺术家")',
        text,
    )


def copy_tree_clean(src: Path, dst: Path) -> None:
    if dst.exists():
        shutil.rmtree(dst)
    shutil.copytree(src, dst)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="单向同步 Obsidian 源艺术库到开源仓库 library/ 并自动脱敏重建校验"
    )
    parser.add_argument(
        "--source",
        default=os.environ.get("DESIGN_HISTORY_SOURCE", ""),
        help="源艺术库目录路径（也可通过环境变量 DESIGN_HISTORY_SOURCE 指定）",
    )
    parser.add_argument(
        "--skip-test",
        action="store_true",
        help="仅同步与编译，不运行 node tests/verify.mjs",
    )
    args = parser.parse_args()

    if not args.source:
        print(
            "[ERROR] 请通过 --source <路径> 或环境变量 DESIGN_HISTORY_SOURCE 指定源艺术库目录。",
            file=sys.stderr,
        )
        return 1

    src_root = Path(args.source).expanduser().resolve()
    if not (src_root / "艺术家").is_dir():
        print(
            f"[ERROR] 源目录中未找到 '艺术家/' 子目录: {src_root}",
            file=sys.stderr,
        )
        return 1

    print(f"[sync] 源目录: {src_root}")
    print(f"[sync] 目标目录: {LIB_DEST}")

    for dirname in SYNC_DIRS:
        s_dir = src_root / dirname
        if s_dir.is_dir():
            copy_tree_clean(s_dir, LIB_DEST / dirname)
            print(f"[sync] 已同步目录: {dirname}/")

    src_build_script = src_root / "scripts" / "build_art_library.py"
    if src_build_script.is_file():
        (LIB_DEST / "scripts").mkdir(parents=True, exist_ok=True)
        shutil.copy2(src_build_script, LIB_DEST / "scripts" / "build_art_library.py")
        print("[sync] 已同步: scripts/build_art_library.py")

    for filename in SYNC_TOP_FILES:
        s_file = src_root / filename
        if not s_file.is_file():
            continue
        raw = s_file.read_text(encoding="utf-8")
        if filename == "00 艺术库总览与全书脉络.md":
            raw = sanitize_overview_md(raw)
        elif filename == "02 艺术家风格看板.base":
            raw = sanitize_base_file(raw)
        (LIB_DEST / filename).write_text(raw, encoding="utf-8")
        print(f"[sync] 已同步并脱敏: {filename}")

    print("[sync] 运行全库校验与编译...")
    build_cmd = [sys.executable, str(LIB_DEST / "scripts" / "build_art_library.py")]
    if subprocess.run(build_cmd, cwd=str(REPO_ROOT)).returncode != 0:
        print("[ERROR] 编译校验失败！", file=sys.stderr)
        return 1

    if not args.skip_test:
        print("[sync] 运行全量回归测试与隐私扫描...")
        test_cmd = ["node", str(REPO_ROOT / "tests" / "verify.mjs")]
        if subprocess.run(test_cmd, cwd=str(REPO_ROOT)).returncode != 0:
            print("[ERROR] 回归测试未通过！", file=sys.stderr)
            return 1

    print("[sync] 全部同步、脱敏、编译与验收通过。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

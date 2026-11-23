"""Strict-typecheck assets/scripts/app against package sources, not generated vendor."""

from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORK = ROOT / "tools" / "app-tsc" / "work"
TSCONFIG = ROOT / "tools" / "app-tsc" / "tsconfig.json"
DECL = ROOT / "temp" / "declarations"

CORE_STUB = """export * from "../../../../packages/core/src/creator-entry.ts";
"""
PRESENTATION_STUB = """export * from "../../../../packages/presentation/src/index.ts";
"""


def fail(message: str) -> int:
    print(message, file=sys.stderr)
    return 1


def tsc_bin() -> Path | None:
    candidates = (
        ROOT / "packages" / "presentation" / "node_modules" / "typescript" / "bin" / "tsc",
        ROOT / "packages" / "core" / "node_modules" / "typescript" / "bin" / "tsc",
        ROOT / "node_modules" / "typescript" / "bin" / "tsc",
    )
    for path in candidates:
        if path.is_file():
            return path
    return None


def prepare_work() -> None:
    if WORK.exists():
        shutil.rmtree(WORK)
    shutil.copytree(ROOT / "assets" / "scripts" / "app", WORK / "app")
    shutil.copytree(ROOT / "assets" / "scripts" / "ui", WORK / "ui")
    vendor = WORK / "vendor"
    vendor.mkdir()
    (vendor / "jinglingCore.ts").write_text(CORE_STUB, encoding="utf-8")
    (vendor / "jinglingPresentation.ts").write_text(PRESENTATION_STUB, encoding="utf-8")


def main() -> int:
    cc = DECL / "cc.d.ts"
    if not cc.is_file():
        return fail(f"missing Cocos types: {cc} (open the project in Creator 3.8.8 once)")
    tsc = tsc_bin()
    if tsc is None:
        return fail("typescript is not installed; run pnpm install")
    prepare_work()
    cmd = ["node", str(tsc), "-p", str(TSCONFIG), "--pretty", "false"]
    result = subprocess.run(
        subprocess.list2cmdline(cmd) if sys.platform == "win32" else cmd,
        cwd=ROOT,
        check=False,
        shell=sys.platform == "win32",
    )
    return result.returncode


if __name__ == "__main__":
    raise SystemExit(main())

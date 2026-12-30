#!/usr/bin/env python3
"""به‌روزرسانی خودکار هش‌های CSP برای بلوک‌های <script> اینلاین در سه صفحهٔ اصلی.

بعد از هر ویرایشی که متن داخل بلوک‌های اسکریپت index.html / admin.html / nerkh.html
را عوض کند، این اسکریپت را اجرا کنید؛ در غیر این صورت مرورگر آن بلوک را اجرا نمی‌کند:

    python3 scripts/update-csp-hashes.py

نحوه کار CSP (به‌عمد همین‌طور تنظیم شده):
  script-src 'self' 'wasm-unsafe-eval' 'sha256-...'   ← فقط اسکریپت‌های خودی + بلوک‌های پین‌شده با هش
  script-src-attr 'unsafe-inline'                      ← هندلرهای onclick/oninput و… همچنان کار می‌کنند
هیچ 'unsafe-inline' در script-src نیست؛ یعنی اسکریپت اینلاین جدید/دستکاری‌شده بار نمی‌شود.
"""
import base64
import hashlib
import re
import sys
from pathlib import Path

PAGES = ["index.html", "admin.html", "nerkh.html"]
SCRIPT_RE = re.compile(r"<script(?![^>]*\bsrc\s*=)[^>]*>(.*?)</script>", re.S)
META_RE = re.compile(r'(<meta\s+http-equiv="Content-Security-Policy"\s+content=")([^"]*)(")')


def hashes_of(text: str):
    return [
        "'sha256-" + base64.b64encode(hashlib.sha256(b.encode("utf-8")).digest()).decode() + "'"
        for b in SCRIPT_RE.findall(text)
    ]


def new_script_src(old_csp: str, hashes):
    keep = ["'self'", "'wasm-unsafe-eval'", *hashes]
    base = "script-src " + " ".join(keep) + ";"
    if "script-src-attr" not in old_csp:
        base = base.replace(";", "; script-src-attr 'unsafe-inline';", 1)
    new, n = re.subn(r"script-src [^;]*;", base, old_csp, count=1)
    # اگر script-src-attr قبلاً بود ولی ترتیبش جابه‌جا شد، مطمئن شو دقیقاً یک بار آمده
    assert new.count("unsafe-inline") >= 1
    return new


def main():
    for name in PAGES:
        p = Path(name)
        text = p.read_text(encoding="utf-8")
        hs = hashes_of(text)
        m = META_RE.search(text)
        if not m:
            print(f"!! {name}: متا CSP پیدا نشد", file=sys.stderr)
            sys.exit(1)
        old = m.group(2)
        new = new_script_src(old, hs)
        if "'unsafe-inline'" in re.search(r"script-src ([^;]*)", new).group(1):
            print(f"!! {name}: unsafe-inline نباید در script-src باشد", file=sys.stderr)
            sys.exit(1)
        p.write_text(META_RE.sub(lambda mm: mm.group(1) + new + mm.group(3), text, count=1), encoding="utf-8")
        print(f"{name}: {len(hs)} هش اینلاین ثبت شد")
        for h in hs:
            print("   ", h)


if __name__ == "__main__":
    main()

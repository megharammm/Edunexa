import concurrent.futures
import hashlib
import json
import os
import sys
import urllib.request
from pathlib import Path
from urllib.parse import urlparse


def download(item):
    index, url = item
    parsed = urlparse(url)
    name = Path(parsed.path).name or f"script-{index}.js"
    if not name.endswith(".js"):
        name += ".js"
    target = Path(sys.argv[3]) / name
    req = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/158.0.0.0 Safari/537.36",
        "Accept": "*/*",
    })
    with urllib.request.urlopen(req, timeout=30) as response:
        data = response.read()
    target.write_bytes(data)
    return {
        "url": url,
        "file": name,
        "bytes": len(data),
        "sha256": hashlib.sha256(data).hexdigest(),
        "status": response.status,
    }


def main():
    source = Path(sys.argv[1])
    output = Path(sys.argv[3])
    output.mkdir(parents=True, exist_ok=True)
    summary = json.loads(source.read_text(encoding="utf-8"))
    seen = set()
    items = []
    for script in summary.get("scripts", []):
        url = script.get("url")
        if url and url not in seen:
            seen.add(url)
            items.append((len(items), url))
    results = []
    errors = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        futures = {pool.submit(download, item): item for item in items}
        for future in concurrent.futures.as_completed(futures):
            item = futures[future]
            try:
                results.append(future.result())
            except Exception as exc:
                errors.append({"url": item[1], "error": str(exc)})
    results.sort(key=lambda row: row["file"])
    manifest = {
        "count": len(results),
        "errors": errors,
        "total_bytes": sum(row["bytes"] for row in results),
        "scripts": results,
    }
    Path(sys.argv[2]).write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps({"count": len(results), "errors": len(errors), "total_bytes": manifest["total_bytes"]}))


if __name__ == "__main__":
    main()

import json
import sys
from collections import Counter, defaultdict
from urllib.parse import urlparse


def load(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def header_map(headers):
    return {h.get("name", "").lower(): h.get("value", "") for h in headers or []}


def json_shape(text):
    try:
        value = json.loads(text)
    except Exception:
        return None
    if isinstance(value, dict):
        return {"type": "object", "keys": sorted(value.keys())[:100]}
    if isinstance(value, list):
        item = next((v for v in value if isinstance(v, dict)), None)
        return {"type": "array", "length": len(value), "item_keys": sorted(item.keys())[:100] if item else []}
    return {"type": type(value).__name__}


def main():
    source, destination = sys.argv[1], sys.argv[2]
    data = load(source)
    exchanges = data.get("exchanges", [])
    by_type = Counter()
    by_method = Counter()
    by_status = Counter()
    by_host = Counter()
    first_party = Counter()
    scripts = []
    api_candidates = []
    websocket_urls = set()
    documents = []
    failures = []
    json_shapes = []

    for ex in exchanges:
        req = ex.get("request", {})
        res = ex.get("response", {})
        method = req.get("method", "")
        url = req.get("url", "")
        parsed = urlparse(url)
        host = parsed.netloc.lower()
        rtype = req.get("resourceType", "Unknown")
        status = res.get("status")
        by_type[rtype] += 1
        by_method[method] += 1
        by_status[str(status)] += 1
        by_host[host] += 1
        if host.endswith("shop.com"):
            first_party[host] += 1
        if "websocket" in rtype.lower() or url.startswith(("ws://", "wss://")):
            websocket_urls.add(url)
        if rtype == "Script" or parsed.path.endswith((".js", ".mjs")):
            scripts.append({"url": url, "status": status, "size": (res.get("body") or {}).get("size")})
        if rtype == "Document":
            rh = header_map(res.get("headers"))
            documents.append({
                "url": url,
                "status": status,
                "server": rh.get("server"),
                "x_ssr": rh.get("x-ssr"),
                "x_streaming": rh.get("x-streaming"),
                "cache_control": rh.get("cache-control"),
                "hsts": rh.get("strict-transport-security"),
                "x_content_type_options": rh.get("x-content-type-options"),
                "csp_present": bool(rh.get("content-security-policy")),
                "csp_report_only_present": bool(rh.get("content-security-policy-report-only")),
                "referrer_policy": rh.get("referrer-policy"),
                "permissions_policy": rh.get("permissions-policy"),
                "frame_options": rh.get("x-frame-options"),
                "server_timing": rh.get("server-timing"),
            })
        body = res.get("body") or {}
        mime = (body.get("mimeType") or "").lower()
        if mime.startswith("application/json") or mime.endswith("+json"):
            shape = json_shape(body.get("text", ""))
            json_shapes.append({"method": method, "url": url, "status": status, "shape": shape})
            api_candidates.append({"method": method, "url": url, "status": status, "mime": mime, "size": body.get("size")})
        elif rtype in ("XHR", "Fetch", "WebSocket"):
            api_candidates.append({"method": method, "url": url, "status": status, "mime": mime, "size": body.get("size")})
        if status is None or status >= 400:
            failures.append({"method": method, "url": url, "status": status, "type": rtype, "failure": ex.get("failure")})

    def cpath(counter):
        return dict(counter.most_common())

    output = {
        "capture": {k: data.get(k) for k in ("startedAt", "stoppedAt", "entryCount", "responseCount", "failureCount", "capturedBodyBytes", "truncatedBodyCount", "droppedEntryCount")},
        "counts": {
            "resource_types": cpath(by_type),
            "methods": cpath(by_method),
            "statuses": cpath(by_status),
            "hosts": cpath(by_host),
            "shop_com_hosts": cpath(first_party),
        },
        "documents": documents,
        "scripts": scripts,
        "api_candidates": api_candidates,
        "json_shapes": json_shapes,
        "websocket_urls": sorted(websocket_urls),
        "failures": failures,
    }
    with open(destination, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)


if __name__ == "__main__":
    main()

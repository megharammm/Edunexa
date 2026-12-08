import json
import re
import sys
from collections import Counter, defaultdict
from urllib.parse import urlparse, parse_qsl


def load(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def body_json(ex):
    body = (ex.get("response") or {}).get("body") or {}
    text = body.get("text")
    if not text:
        return None
    try:
        return json.loads(text)
    except Exception:
        return None


def request_json(ex):
    body = (ex.get("request") or {}).get("body") or {}
    text = body.get("text")
    if not text:
        return None
    try:
        return json.loads(text)
    except Exception:
        return None


def normalized_url(url):
    p = urlparse(url)
    params = sorted({key for key, _ in parse_qsl(p.query, keep_blank_values=True)})
    return {
        "origin": f"{p.scheme}://{p.netloc}",
        "path": p.path,
        "query_parameter_names": params,
    }


def gql_operation(text):
    if not text:
        return None
    match = re.search(r"(?:query|mutation|subscription)\s+([A-Za-z0-9_]+)", text)
    name = match.group(1) if match else None
    return {
        "operation_name": name,
        "document_preview": re.sub(r"\s+", " ", text)[:2000],
        "operation_count": len(re.findall(r"\b(?:query|mutation|subscription)\b", text)),
    }


def main():
    source, destination = sys.argv[1], sys.argv[2]
    data = load(source)
    exchanges = data.get("exchanges", [])
    endpoints = defaultdict(lambda: {
        "methods": set(), "statuses": set(), "content_types": set(), "occurrences": 0,
        "query_parameter_names": set(), "response_json_shapes": [], "gql_operations": set(),
    })
    manifest_routes = {}
    graphql_responses = []
    dux = []
    documents = []
    html_links = Counter()

    for ex in exchanges:
        req = ex.get("request") or {}
        res = ex.get("response") or {}
        method = req.get("method", "")
        url = req.get("url", "")
        p = urlparse(url)
        body = res.get("body") or {}
        mime = body.get("mimeType") or ""
        key = (method, f"{p.scheme}://{p.netloc}{p.path}")
        endpoints[key]["methods"].add(method)
        endpoints[key]["statuses"].add(str(res.get("status")))
        endpoints[key]["content_types"].add(mime)
        endpoints[key]["occurrences"] += 1
        endpoints[key]["query_parameter_names"].update(key for key, _ in parse_qsl(p.query, keep_blank_values=True))

        rjson = body_json(ex)
        qjson = request_json(ex)
        if p.path == "/__manifest" and rjson is not None:
            for route_id, route in rjson.items():
                if route_id.startswith("routes/") and isinstance(route, dict):
                    manifest_routes[route_id] = {
                        "id": route_id,
                        "path": route.get("path"),
                        "has_loader": bool(route.get("loader")),
                        "has_action": bool(route.get("action")),
                        "has_error_boundary": bool(route.get("errorBoundary")),
                        "module": route.get("module"),
                        "has_client_action": bool(route.get("clientAction")),
                        "has_client_loader": bool(route.get("clientLoader")),
                        "keys": sorted(route.keys()),
                    }
        if p.path == "/web/api/graphql" and qjson is not None:
            op = gql_operation(qjson.get("query"))
            if op:
                endpoints[key]["gql_operations"].add(op["operation_name"] or op["document_preview"][:100])
        if p.path == "/web/api/graphql" and rjson is not None:
            response_data = rjson.get("data") if isinstance(rjson, dict) else None
            graphql_responses.append({
                "status": res.get("status"),
                "top_level_keys": sorted(rjson.keys()) if isinstance(rjson, dict) else [],
                "data_keys": sorted(response_data.keys()) if isinstance(response_data, dict) else [],
                "errors": bool(rjson.get("errors")) if isinstance(rjson, dict) else False,
            })
        if p.path == "/.well-known/dux" and rjson is not None:
            dux.append({"status": res.get("status"), "keys": sorted(rjson.keys()) if isinstance(rjson, dict) else []})

        if req.get("resourceType") == "Document":
            documents.append({
                "method": method, "url": url, "status": res.get("status"), "mime": mime,
                "bytes": body.get("size"), "server": next((h.get("value") for h in res.get("headers", []) if h.get("name", "").lower() == "server"), None),
                "x_ssr": next((h.get("value") for h in res.get("headers", []) if h.get("name", "").lower() == "x-ssr"), None),
            })

    endpoint_rows = []
    for (method, base), info in sorted(endpoints.items()):
        if any(token in base for token in ("/web/api/", "/api/", "/.well-known/", "/__manifest", "/feed", "/graphql")):
            p = urlparse(base)
            endpoint_rows.append({
                "method": method,
                "url": base,
                "path": p.path,
                "statuses": sorted(info["statuses"]),
                "content_types": sorted(info["content_types"]),
                "occurrences": info["occurrences"],
                "query_parameter_names": sorted(info["query_parameter_names"]),
                "gql_operations": sorted(x for x in info["gql_operations"] if x),
            })

    output = {
        "documents": documents,
        "api_endpoints": endpoint_rows,
        "graphql_responses": graphql_responses,
        "manifest_routes": sorted(manifest_routes.values(), key=lambda r: r["id"]),
        "dux": dux,
    }
    with open(destination, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)


if __name__ == "__main__":
    main()

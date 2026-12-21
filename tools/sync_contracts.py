"""Refresh the operation catalogue from Main's Milestone 2 OpenAPI drafts."""

import argparse
import json
from pathlib import Path

import yaml


SERVICES = {
    "catalogue_api": "Catalogue",
    "inventory-orders_api": "Inventory & Orders",
    "payments_api": "Payments",
    "ticketing_api": "Ticketing",
    "notifications_api": "Notifications",
}


def build_catalogue(directory: Path) -> list[dict]:
    operations = []
    for file in sorted(directory.glob("*_api.yaml")):
        if file.stem not in SERVICES:
            continue
        document = yaml.safe_load(file.read_text(encoding="utf-8-sig"))

        def resolve(value, depth=0):
            if depth > 16:
                return {}
            if isinstance(value, list):
                return [resolve(item, depth + 1) for item in value]
            if not isinstance(value, dict):
                return value
            if "$ref" in value:
                target = document
                for part in value["$ref"].removeprefix("#/").split("/"):
                    target = target[part]
                return resolve({**target, **{k: v for k, v in value.items() if k != "$ref"}}, depth + 1)
            return {k: resolve(v, depth + 1) for k, v in value.items() if k not in ("example", "examples", "externalDocs")}

        service = SERVICES[file.stem]
        for path, methods in document["paths"].items():
            for method, operation in methods.items():
                if method not in ("get", "post", "put", "patch", "delete"):
                    continue
                params = resolve(operation.get("parameters", []))
                params = [
                    {"name": p["name"], "in": p["in"], "required": p.get("required", False),
                     "schema": p.get("schema", {}), "description": p.get("description", "")}
                    for p in params
                    if p.get("in") in ("path", "query") or (
                        p.get("in") == "header" and p.get("name", "").lower() in
                        ("if-match", "if-none-match", "idempotency-key"))
                ]
                content = operation.get("requestBody", {}).get("content", {})
                mime = next(iter(content), None)
                schema = resolve(content[mime].get("schema", {})) if mime else None
                operations.append({
                    "id": operation["operationId"], "service": service, "method": method.upper(),
                    "path": path, "summary": operation.get("summary", operation["operationId"]),
                    "description": operation.get("description", ""), "params": params,
                    "contentType": mime, "schema": schema,
                    "internal": service == "Notifications" or path == "/psp-events",
                })
    return operations


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="Directory containing the API YAML files")
    args = parser.parse_args()
    catalogue = build_catalogue(args.directory)
    if not catalogue:
        parser.error("No API contracts found")
    output = Path(__file__).resolve().parents[1] / "src" / "shared" / "api" / "operations.json"
    output.write_text(json.dumps(catalogue, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(catalogue)} operations to {output}")

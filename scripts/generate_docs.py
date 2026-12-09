"""Writes docs/modules/*.md and the Billed and Country columns of docs/support-matrix.md from the Python SDK.

The Python docstrings and TypedDicts are the source. Run it after you change a method:

    uv run --project python python scripts/generate_docs.py

With ``--check``, the script writes nothing and fails if a generated file is out of date.
"""

from __future__ import annotations

import ast
import inspect
import json
import re
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from lendsqr import types as param_types
from lendsqr._resources import sync

sys.path.insert(0, str(Path(__file__).resolve().parent))
import method_examples as examples

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
TYPES_SOURCE = ROOT / "python" / "src" / "lendsqr" / "types.py"

MODULES = [
    ("system", "SystemModule"),
    ("reference", "ReferenceModule"),
    ("verification", "VerificationModule"),
    ("credit_bureaus", "CreditBureausModule"),
    ("decisioning", "DecisioningModule"),
    ("profile", "ProfileModule"),
    ("bank_statements", "BankStatementsModule"),
    ("statement_analysis", "StatementAnalysisModule"),
    ("sms", "SmsModule"),
    ("data", "DataModule"),
    ("customers", "CustomersModule"),
    ("wallets", "WalletsModule"),
    ("loans", "LoansModule"),
    ("direct_debit", "DirectDebitModule"),
]

NIGERIAN = {
    "account_number": "0123456789",
    "bank_code": "058",
    "contact": "+2348012345678",
    "image": "https://example.com/ado-sule-selfie.jpg",
    "phone_number": "+2348012345678",
    "bvn_phone_number": "+2348012345678",
    "phone": "+2348012345678",
    "dob": "1990-01-31",
    "email": "ado.sule@example.com",
    "city": "Lekki",
    "address": "12 Admiralty Way, Lekki, Lagos",
    "first_name": "Ado",
    "middle_name": "John",
    "last_name": "Sule",
    "applicant_name": "Ado John Sule",
    "amount": 50000,
    "requested_amount": 50000,
    "principal": 50000,
    "interest": 2500,
}
GLOBAL = {
    **NIGERIAN,
    "contact": "+12025550123",
    "phone_number": "+12025550123",
    "phone": "+12025550123",
    "email": "john.doe@example.com",
    "city": "Springfield",
    "address": "1 Main Street, Springfield",
    "first_name": "John",
    "middle_name": None,
    "last_name": "Doe",
    "applicant_name": "John Doe",
    "amount": 500,
    "requested_amount": 500,
    "principal": 500,
    "interest": 25,
}
FIXED = {
    "proposed_tenor": 3,
    "proposed_tenor_period": "months",
    "start_date": "2026-12-01",
    "end_date": "2027-05-31",
    "due_date": "2026-12-31",
    "comments": "December repayment",
    "reason": "Customer request",
    "narration": "Loan repayment",
    "provider": "lendsqr",
    "country": "NGA",
    "page": 1,
    "limit": 20,
}
OPTION_KEYS = frozenset(param_types.RequestOptions.__annotations__)
VARIABLES = {"user_id": "customer_id"}
EXTRA_FIELDS = {
    "loans.book": ["user_id", "product_id", "proposed_tenor_period"],
    "direct_debit.create_mandate": ["user_id", "account_number", "bank_code", "provider"],
    "reference.list_states": ["country"],
    "profile.list_audit": ["page", "limit"],
    "wallets.list_transactions": ["page", "limit"],
    "customers.update": ["email", "address"],
}
PASS_THROUGH_NOTE = {
    "decisioning.score": "the fields of your decision model",
    "decisioning.score_with_model": "the fields of the decision model",
    "loans.get_offers": "the fields of your loan product",
    "direct_debit.lookup_balance": "the fields of the provider",
    "direct_debit.activate_mandate": "the fields of the provider",
    "direct_debit.deactivate_mandate": "the fields of the provider",
    "direct_debit.cancel_mandate": "the fields of the provider",
}


@dataclass
class Method:
    module: str
    name: str
    http: str
    route: str
    summary: str
    notes: list[str]
    args: dict[str, str]
    billed: str
    country: str
    deprecated_for: str | None
    params_type: Any
    path_params: list[str]
    query_param: str | None


def camel(name: str) -> str:
    head, *rest = name.split("_")
    return head + "".join(part.title() for part in rest)


def plain(text: str) -> str:
    text = re.sub(r":(?:meth|class|data):`~?(?:[\w.]+\.)?(\w+)`", r"`\1`", text)
    return text.replace("``", "`")


def field_docs() -> dict[str, dict[str, str]]:
    tree = ast.parse(TYPES_SOURCE.read_text())
    docs: dict[str, dict[str, str]] = {}
    for node in tree.body:
        if not isinstance(node, ast.ClassDef):
            continue
        fields: dict[str, str] = {}
        body = node.body
        for index, item in enumerate(body):
            if not isinstance(item, ast.AnnAssign) or not isinstance(item.target, ast.Name):
                continue
            following = body[index + 1] if index + 1 < len(body) else None
            is_doc = isinstance(following, ast.Expr) and isinstance(following.value, ast.Constant)
            fields[item.target.id] = " ".join(following.value.value.split()) if is_doc else ""  # type: ignore[union-attr]
        docs[node.name] = fields
    return docs


def annotation_text(source: str, class_name: str) -> dict[str, str]:
    tree = ast.parse(source)
    for node in tree.body:
        if isinstance(node, ast.ClassDef) and node.name == class_name:
            return {
                item.target.id: re.sub(r"^(Required|NotRequired)\[(.*)\]$", r"\2", ast.unparse(item.annotation))
                for item in node.body
                if isinstance(item, ast.AnnAssign) and isinstance(item.target, ast.Name)
            }
    return {}


def required_fields(class_name: str) -> list[str]:
    """``from __future__ import annotations`` hides ``Required`` from ``__required_keys__``, so read the source."""
    for node in ast.parse(TYPES_SOURCE.read_text()).body:
        if not isinstance(node, ast.ClassDef) or node.name != class_name:
            continue
        total = not any(k.arg == "total" and ast.unparse(k.value) == "False" for k in node.keywords)
        fields = []
        for item in node.body:
            if not isinstance(item, ast.AnnAssign) or not isinstance(item.target, ast.Name):
                continue
            wrapper = ast.unparse(item.annotation).split("[")[0]
            if wrapper == "Required" or (total and wrapper != "NotRequired"):
                fields.append(item.target.id)
        return fields
    return []


def badges(line: str) -> tuple[str, str]:
    if line.startswith("Free"):
        billed = "Free"
    elif line.startswith("Billed only when"):
        billed = "Billed on a match"
    elif "The price depends on your country" in line:
        billed = "Price by country"
    elif line.startswith("Billed"):
        billed = "Billed"
    elif "subscription plan covers it" in line:
        billed = "In your plan"
    else:
        raise SystemExit(f"No billing in: {line}")
    if line.startswith("Global with"):
        country = "Global, Nigeria only with a BVN"
    elif "Nigeria only" in line:
        country = "Nigeria only"
    elif "Global" in line:
        country = "Global"
    else:
        raise SystemExit(f"No country in: {line}")
    return billed, country


def parse_method(module: str, cls: type, name: str) -> Method:
    function = getattr(cls, name)
    doc = inspect.getdoc(function) or ""
    sections = doc.split("\n\n")
    summary = " ".join(sections[0].split())
    args: dict[str, str] = {}
    notes: list[str] = []
    deprecated_for = None
    for section in sections[1:]:
        if section.startswith("Args:"):
            for match in re.finditer(r"^    (\w+): (.*(?:\n        .*)*)", section, re.MULTILINE):
                args[match.group(1)] = " ".join(match.group(2).split())
        elif section.startswith(".. deprecated::"):
            deprecated_for = re.search(r":meth:`(\w+)`", section).group(1)  # type: ignore[union-attr]
        else:
            notes.append(" ".join(section.split()))
    source = inspect.getsource(function)
    send = re.search(r'_send\(\s*"(\w+)",', source)
    path_literal = re.search(r'target = f"(/[^"]*)"', source) or re.search(
        r'f?"(/[^"]*)"', source[send.end() :] if send else ""
    )
    if send is None or path_literal is None:
        raise SystemExit(f"No route in {module}.{name}")
    http, path = send.group(1), path_literal.group(1)
    path = path.replace("{join_path(path)}", "<path>")
    params = inspect.signature(function).parameters
    keywords = next((p for p in params.values() if p.kind is inspect.Parameter.VAR_KEYWORD), None)
    path_params = [p for p, v in params.items() if p != "self" and v is not keywords]
    if name in ("fetch", "fetch_custom"):
        path_params = []
    params_type = None
    if keywords is not None and isinstance(keywords.annotation, str):
        unpacked = re.fullmatch(r"Unpack\[(\w+)\]", keywords.annotation)
        if unpacked:
            params_type = getattr(param_types, unpacked.group(1), None)
    return Method(
        module=module,
        name=name,
        http=http,
        route=path,
        summary=summary,
        notes=notes,
        args=args,
        billed="",
        country="",
        deprecated_for=deprecated_for,
        params_type=params_type,
        path_params=path_params,
        query_param="query" if keywords is not None and keywords.name == "query" else None,
    )


BADGE_SENTENCE = re.compile(
    r"^(Free|Billed.*|Global.*|Nigeria only.*|Your subscription plan covers it.*|With ``bvn``, Nigeria only|"
    r"The price depends on your country)$"
)


def collect() -> list[Method]:
    methods: list[Method] = []
    for module, class_name in MODULES:
        cls = getattr(sync, class_name)
        names = [n for n in cls.__dict__ if not n.startswith("_") and inspect.isfunction(cls.__dict__[n])]
        parsed = {n: parse_method(module, cls, n) for n in names}
        first_lines = {n: (m.notes[0] if m.notes else "") for n, m in parsed.items()}
        for name, method in parsed.items():
            method.billed, method.country = badges(first_lines[method.deprecated_for or name])
            if method.deprecated_for or not method.notes:
                continue
            sentences = re.split(r"(?<=\.) ", method.notes[0])
            kept = " ".join(x for x in sentences if not BADGE_SENTENCE.match(x.rstrip(".").split(", see")[0]))
            method.notes = ([kept] if kept else []) + method.notes[1:]
            methods.append(method)
        methods.extend(m for m in parsed.values() if m.deprecated_for)
    return methods


def literal(value: Any, language: str) -> str:
    if isinstance(value, str):
        return f"'{value}'" if language == "node" else f'"{value}"'
    if value is None:
        return "null" if language == "node" else "None"
    return str(value)


def variable(name: str, language: str) -> str:
    name = VARIABLES.get(name, name)
    return camel(name) if language == "node" else name


def example_fields(method: Method, typed: Any) -> list[str]:
    required = required_fields(typed.__name__)
    for extra in EXTRA_FIELDS.get(f"{method.module}.{method.name}", []):
        if extra not in required:
            required.append(extra)
    return required


def field_value(field: str, method: Method, language: str) -> str:
    persona = NIGERIAN if method.country.startswith("Nigeria") else GLOBAL
    if field in persona and persona[field] is not None:
        return literal(persona[field], language)
    if field in FIXED:
        return literal(FIXED[field], language)
    return variable(field, language)


def object_literal(fields: list[tuple[str, str]], language: str) -> str:
    if language == "node":
        inner = ", ".join(key if key == value else f"{key}: {value}" for key, value in fields)
        return "{ " + inner + " }"
    return ", ".join(f"{key}={value}" for key, value in fields)


def call_example(method: Method, language: str) -> str:
    args = [variable(p, language) for p in method.path_params]
    key = f"{method.module}.{method.name}"
    if method.module == "data" and method.name == "fetch":
        args = ["'/loans'" if language == "node" else '"/loans"']
        args.append(object_literal([("status", literal("active", language)), ("limit", "20")], language))
    elif method.module == "data" and method.name == "fetch_custom":
        args = ["'/remita/loan-products'" if language == "node" else '"/remita/loan-products"']
    elif key == "statement_analysis.submit":
        if language == "node":
            args = ["{ files: [{ data: await openAsBlob('statement.pdf'), filename: 'statement.pdf' }] }"]
        else:
            args = ['files=[{"data": open("statement.pdf", "rb"), "filename": "statement.pdf"}]']
    elif key in PASS_THROUGH_NOTE:
        note = PASS_THROUGH_NOTE[key]
        args.append(f"{{ /* {note} */ }}" if language == "node" else "**fields")
    elif method.params_type is not None:
        typed = method.params_type
        fields = [(f, field_value(f, method, language)) for f in example_fields(method, typed)]
        if fields:
            args.append(object_literal(fields, language))
    elif method.query_param and key in EXTRA_FIELDS:
        fields = [(f, field_value(f, method, language)) for f in EXTRA_FIELDS[key]]
        args.append(object_literal(fields, language))
    if language == "node":
        return f"const {{ body }} = await lendsqr.{camel(method.module)}.{camel(method.name)}({', '.join(args)});"
    comment = f"  # {PASS_THROUGH_NOTE[key]}" if key in PASS_THROUGH_NOTE else ""
    return f"res = lendsqr.{method.module}.{method.name}({', '.join(args)}){comment}"


def params_table(method: Method, docs: dict[str, dict[str, str]]) -> list[str]:
    rows: list[str] = []
    for name in method.path_params:
        rows.append(f"| `{name}` | path | Yes | {plain(method.args.get(name, ''))} |")
    typed = method.params_type
    if typed is not None and hasattr(typed, "__required_keys__"):
        annotations = annotation_text(TYPES_SOURCE.read_text(), typed.__name__)
        place = "query" if method.http == "GET" else "body"
        required_names = required_fields(typed.__name__)
        for field in typed.__annotations__:
            if field in OPTION_KEYS:
                continue
            required = "Yes" if field in required_names else "No"
            description = plain(docs.get(typed.__name__, {}).get(field, ""))
            kind = annotations.get(field, "").replace(" | ", " or ")
            rows.append(f"| `{field}` | {place}, `{kind}` | {required} | {description} |")
    elif method.query_param and method.args.get("query"):
        rows.append(f"| `**query` | query | No | {plain(method.args['query'])} |")
    elif method.args.get("fields") or method.args.get("params"):
        text = method.args.get("fields") or method.args["params"]
        rows.append(f"| `**fields` | body | Yes | {plain(text)} |")
    if not rows:
        return ["This method takes no parameters."]
    return ["| Name | In | Required | Description |", "| --- | --- | --- | --- |", *rows]


TITLES = {
    "system": "System",
    "reference": "Reference",
    "verification": "Verification",
    "credit_bureaus": "Credit bureaus",
    "decisioning": "Decisioning",
    "profile": "Profile",
    "bank_statements": "Bank statements",
    "statement_analysis": "Statement analysis",
    "sms": "SMS",
    "data": "Data",
    "customers": "Customers",
    "wallets": "Wallets",
    "loans": "Loans",
    "direct_debit": "Direct debit",
}


SUBSCRIPTION_EXPIRED = (
    "`Your request could not be processed because you do not have an active subscription or the subscription for"
    " this service has expired`"
)


def cost_line(method: Method) -> str:
    key = f"{method.module}.{method.deprecated_for or method.name}"
    cost = examples.COSTS.get(key, examples.PLAN if method.billed == "In your plan" else None)
    if cost == examples.PLAN:
        return "Cost: no charge for each call. Your organization needs an active subscription plan."
    if cost == "country":
        return "Cost: NGN 200 for each analysis in Nigeria. Free in other countries."
    if cost is None:
        return "Cost: not on the price list yet. Call `profile.list_pricing()` for your price."
    if cost == 0:
        return "Cost: free."
    if method.billed == "Billed on a match":
        return f"Cost: NGN {cost} when a record matches. No charge when nothing matches."
    return f"Cost: NGN {cost} for each successful call. Lendsqr takes it from your Wallet."


def response_block(method: Method) -> list[str]:
    key = f"{method.module}.{method.name}"
    status = 202 if key == "statement_analysis.submit" else 200
    body = json.dumps(examples.RESPONSES[key], indent=2, ensure_ascii=False)
    return [f"Example response body, HTTP {status}:", "", "```json", body, "```"]


def errors_table(method: Method) -> list[str]:
    key = f"{method.module}.{method.deprecated_for or method.name}"
    cost = examples.COSTS.get(key, examples.PLAN if method.billed == "In your plan" else None)
    has_input = bool(method.path_params or method.params_type or method.query_param or method.name.startswith("fetch"))
    rows: list[tuple[str, str, str]] = []
    if has_input:
        rows.append(("400", "`LendsqrApiError`", "A field is missing or not valid. The message names the field."))
    if (isinstance(cost, int) and cost > 0) or cost in (None, "country"):
        rows.append(("400", "`LendsqrApiError`", "Your Wallet balance is lower than the price. Fund the Wallet."))
    if key in examples.NOT_FOUND:
        status, _, text = examples.NOT_FOUND[key].partition(": ")
        rows.append((status, "`LendsqrApiError`", text[0].upper() + text[1:]))
    rows.append(
        (
            "403",
            "`LendsqrApiError`",
            "The API key is not valid: `We couldn't verify your access. Please check your api key and try again.`",
        )
    )
    rows.append(
        (
            "403",
            "`LendsqrApiError`",
            "Your organization cannot use this service:"
            " `Access denied. You do not have permission to access this resource.`",
        )
    )
    if cost == examples.PLAN:
        rows.append(("403", "`LendsqrApiError`", f"Your subscription plan is not active: {SUBSCRIPTION_EXPIRED}"))
    rows.append(("429", "`LendsqrRateLimitError`", "Too many requests. Wait `rate_limit.retry_after` seconds."))
    rows.append(
        ("No response", "`LendsqrTransportError`", "No response arrived, because of a network error or the timeout.")
    )
    return [
        "Errors:",
        "",
        "| Status | Error | When |",
        "| --- | --- | --- |",
        *(f"| {status} | {error} | {when} |" for status, error, when in rows),
    ]


def module_page(module: str, class_name: str, methods: list[Method], docs: dict[str, dict[str, str]]) -> str:
    cls = getattr(sync, class_name)
    lines = [
        "<!-- Generated by scripts/generate_docs.py from the Python SDK. Do not edit by hand. -->",
        "",
        f"# {TITLES[module]}",
        "",
        plain(" ".join((inspect.getdoc(cls) or "").split())),
        "",
        f"Node: `lendsqr.{camel(module)}`. Python: `lendsqr.{module}`.",
        "",
        "Each method returns the full response. See [Responses and errors](../responses-and-errors.md).",
        "",
        "Prices are in NGN, from the price list of December 2026. Prices can change. Call `profile.list_pricing()`"
        " for your current prices. You pay only for HTTP 200 responses, and `meta.cost` in the response gives the"
        " charge.",
        "",
        "The example responses use sample data. Long lists show one item, and the API can send more fields.",
        "",
    ]
    for method in methods:
        node_name = camel(method.name)
        heading = f"`{node_name}`" if node_name == method.name else f"`{node_name}` / `{method.name}`"
        lines += [f"## {heading}", ""]
        if method.deprecated_for:
            replacement = f"`{camel(method.deprecated_for)}` in Node or `{method.deprecated_for}` in Python"
            lines += [f"Deprecated. Use {replacement}.", ""]
        lines += [plain(method.summary), ""]
        lines += [f"`{method.http} {method.route}`", ""]
        lines += [f"{cost_line(method)} Country: {method.country}.", ""]
        for note in method.notes:
            lines += [plain(note), ""]
        lines += [*params_table(method, docs), ""]
        lines += [
            "Node.js:",
            "",
            "```ts",
            call_example(method, "node"),
            "```",
            "",
            "Python:",
            "",
            "```python",
            call_example(method, "python"),
            "```",
            "",
            *response_block(method),
            "",
            *errors_table(method),
            "",
        ]
    return "\n".join(lines)


def matrix(text: str, methods: list[Method]) -> str:
    by_node = {f"{camel(m.module)}.{camel(m.name)}": m for m in methods}
    out = []
    for line in text.splitlines():
        match = re.match(r"^\| `(\w+\.\w+)\(", line)
        if match and match.group(1) in by_node:
            method = by_node[match.group(1)]
            cells = line.strip().strip("|").split(" | ")
            cells[-2:] = [method.billed, method.country]
            line = "| " + " | ".join(cell.strip() for cell in cells) + " |"
        out.append(line)
    return "\n".join(out) + "\n"


def main() -> int:
    check = "--check" in sys.argv
    docs = field_docs()
    methods = collect()
    missing = [f"{m.module}.{m.name}" for m in methods if f"{m.module}.{m.name}" not in examples.RESPONSES]
    if missing:
        raise SystemExit(f"No example response in scripts/method_examples.py for: {', '.join(missing)}")
    outputs: dict[Path, str] = {}
    for module, class_name in MODULES:
        page = module_page(module, class_name, [m for m in methods if m.module == module], docs)
        outputs[DOCS / "modules" / f"{module.replace('_', '-')}.md"] = page
    support = DOCS / "support-matrix.md"
    outputs[support] = matrix(support.read_text(), methods)
    stale = [path for path, content in outputs.items() if not path.exists() or path.read_text() != content]
    if check:
        for path in stale:
            print(f"Out of date: {path.relative_to(ROOT)}. Run scripts/generate_docs.py.")
        return 1 if stale else 0
    for path in stale:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(outputs[path])
        print(f"Wrote {path.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

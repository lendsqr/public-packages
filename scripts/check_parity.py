"""Fails when a method exists in one SDK and not the other.

Build the Node package (``npm run build`` in ``node/``) and install the Python package (``uv sync`` in ``python/``)
first. Run from the repo root: ``uv run --project python python scripts/check_parity.py``.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

from lendsqr import AsyncLendsqr, Lendsqr

ROOT = Path(__file__).resolve().parent.parent

NODE_LISTING = """
import('./node/dist/index.js').then(({ Lendsqr }) => {
  const client = new Lendsqr({ apiKey: 'parity' });
  const names = Object.entries(client).flatMap(([moduleName, module]) =>
    Object.getOwnPropertyNames(Object.getPrototypeOf(module))
      .filter(name => name !== 'constructor')
      .map(name => `${moduleName}.${name}`)
  );
  console.log(JSON.stringify(names));
});
"""


def snake_case(name: str) -> str:
    return re.sub(r"(?<!^)(?=[A-Z])", "_", name).lower()


def node_methods() -> set[str]:
    output = subprocess.run(["node", "-e", NODE_LISTING], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    return {".".join(snake_case(part) for part in name.split(".")) for name in json.loads(output)}


def python_methods(client: Lendsqr | AsyncLendsqr) -> set[str]:
    names = set()
    for module_name, module in vars(client).items():
        if module_name.startswith("_"):
            continue
        names.update(
            f"{module_name}.{name}"
            for name in dir(type(module))
            if not name.startswith("_") and callable(getattr(module, name))
        )
    return names


def main() -> int:
    node = node_methods()
    failed = False
    for label, client in (("Lendsqr", Lendsqr(api_key="parity")), ("AsyncLendsqr", AsyncLendsqr(api_key="parity"))):
        python = python_methods(client)
        for name in sorted(node - python):
            print(f"Missing in Python {label}: {name}")
            failed = True
        for name in sorted(python - node):
            print(f"Missing in Node: {name} (from Python {label})")
            failed = True
    if not failed:
        print(f"Node and Python have the same {len(node)} methods.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())

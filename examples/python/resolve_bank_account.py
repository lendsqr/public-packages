"""Billed. Nigeria only. Looks up the name on a NUBAN account.

Set EXAMPLE_ACCOUNT_NUMBER and EXAMPLE_BANK_CODE to a test account of your environment.
"""

import os

from lendsqr import Lendsqr

account = {
    "account_number": os.environ["EXAMPLE_ACCOUNT_NUMBER"],
    "bank_code": os.environ.get("EXAMPLE_BANK_CODE", "058"),
}

with Lendsqr() as lendsqr:
    body = lendsqr.verification.resolve_bank_account(account).body
    meta = body.get("meta", {})
    print("Account name:", body["data"]["account_name"])
    print("Cost:", meta.get("cost"), meta.get("currency"))

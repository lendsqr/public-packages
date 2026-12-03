"""Writes data. Works in every country. The price depends on your plan.

Books a loan of 50,000 over 3 months for an existing customer. It does not approve the loan, so no money moves.
Set EXAMPLE_CUSTOMER_ID and EXAMPLE_PRODUCT_ID to a test customer and a loan product of your test environment.
"""

import os

from lendsqr import Lendsqr

with Lendsqr() as lendsqr:
    res = lendsqr.loans.book(
        {
            "user_id": int(os.environ["EXAMPLE_CUSTOMER_ID"]),
            "product_id": int(os.environ["EXAMPLE_PRODUCT_ID"]),
            "requested_amount": 50000,
            "proposed_tenor": 3,
            "proposed_tenor_period": "months",
        }
    )
    print(res.body["data"])

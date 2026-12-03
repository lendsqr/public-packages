"""Read only. Works in every country. The price depends on your plan. Lists your loan products."""

from lendsqr import Lendsqr

with Lendsqr() as lendsqr:
    print(lendsqr.loans.list_products().body["data"])

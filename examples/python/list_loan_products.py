"""Read only. Works in every country. Your subscription plan covers it, so it has no charge. Lists your loan products."""

from lendsqr import Lendsqr

with Lendsqr() as lendsqr:
    print(lendsqr.loans.list_products().body["data"])

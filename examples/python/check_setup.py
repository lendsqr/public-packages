"""Free. Works in every country. Shows the API status, your API wallet and the number of priced services."""

from lendsqr import Lendsqr

with Lendsqr() as lendsqr:
    status = lendsqr.system.get_status()
    print("API status:", status.status)

    wallet = lendsqr.profile.get_wallet().body
    print("Wallet:", wallet["data"])

    pricing = lendsqr.profile.list_pricing().body
    print("Priced services:", len(pricing["data"]))

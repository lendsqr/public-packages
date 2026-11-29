"""Free. Shows the balance of your organization's Adjutor wallet."""

from lendsqr import Lendsqr

with Lendsqr() as lendsqr:
    res = lendsqr.profile.get_wallet()
    print("Wallet:", res.body["data"])
    print("Request ID:", res.request_id)

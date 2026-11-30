"""Free. Shows the API status and the first Nigerian banks with their codes."""

from lendsqr import Lendsqr

with Lendsqr() as lendsqr:
    status = lendsqr.system.get_status()
    print("API status:", status.status)

    banks = lendsqr.reference.list_banks().body["data"]
    for bank in banks[:5]:
        print(bank["shortcode"], bank["name"])

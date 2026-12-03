"""Free. Works in every country. Reads the newest page of your organization's loans."""

from lendsqr import Lendsqr

with Lendsqr() as lendsqr:
    res = lendsqr.data.fetch("/loans", {"orderby": "created_on", "orderdir": "desc", "page": 1, "limit": 5})
    meta = res.body["meta"]
    print(f"Page {meta['page']} of {meta['total_pages']}, {meta['total']} loans in all")

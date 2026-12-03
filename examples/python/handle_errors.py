"""Free. Works in every country. Asks for a data path that does not exist and shows the typed error."""

from lendsqr import Lendsqr, LendsqrApiError

with Lendsqr() as lendsqr:
    try:
        lendsqr.data.fetch_custom("/no-such-path")
    except LendsqrApiError as error:
        print("Status:", error.status)
        print("Message:", error)
        print("Route:", error.route)
        print("Request ID:", error.request_id)

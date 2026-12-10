"""Free. Works in every country. Calls two endpoints at the same time with the async client."""

import asyncio

from lendsqr import AsyncLendsqr


async def main() -> None:
    async with AsyncLendsqr() as lendsqr:
        status, wallet = await asyncio.gather(lendsqr.system.get_status(), lendsqr.profile.get_wallet())
        print("API status:", status.status)
        print("Wallet:", wallet.body["data"])


asyncio.run(main())

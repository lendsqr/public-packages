"""Free. Calls two endpoints at the same time with the async client."""

import asyncio

from lendsqr import AsyncLendsqr


async def main() -> None:
    async with AsyncLendsqr() as lendsqr:
        status, states = await asyncio.gather(lendsqr.system.get_status(), lendsqr.reference.list_states())
        print("API status:", status.status)
        print("States:", len(states.body["data"]))


asyncio.run(main())

# Lendsqr SDKs

The official libraries for the Lendsqr API, for Node.js and Python. Use them to onboard customers, lend, collect repayments, score customers and analyze bank statements. Most calls work in every country where Lendsqr operates.

| Language | Package | Install | Folder |
| --- | --- | --- | --- |
| Node.js and TypeScript | `lendsqr` on npm | `npm install lendsqr` | [node/](node/) |
| Python | `lendsqr` on PyPI | `pip install lendsqr` | [python/](python/) |

Both SDKs have the same 14 modules and the same 77 methods. If the method lists differ, a CI check fails.

```ts
import { Lendsqr } from 'lendsqr';

const lendsqr = new Lendsqr();
const { body } = await lendsqr.loans.listProducts();
```

```python
from lendsqr import Lendsqr

lendsqr = Lendsqr()
res = lendsqr.loans.list_products()
```

Both clients read the secret key from `LENDSQR_SECRET_KEY`. Use the SDKs on a server only, because the key authorizes billed calls against your organization's wallet.

## Repository layout

| Folder | Contents |
| --- | --- |
| [node/](node/) | The Node.js and TypeScript SDK |
| [python/](python/) | The Python SDK |
| [docs/](docs/) | The guides and the reference for each module |
| [examples/](examples/) | Runnable examples in both languages |
| [scripts/](scripts/) | The parity check and the docs generator |

## Documentation

- [Quickstart](docs/quickstart.md)
- [Lend to a customer](docs/guides/lend-to-a-customer.md)
- [Analyze a bank statement](docs/guides/analyze-a-bank-statement.md)
- [Nigeria](docs/countries/nigeria.md), for the calls that work only in Nigeria
- [Support matrix](docs/support-matrix.md), which lists each method, its route, whether it is billed, and where it works
- [Node README](node/README.md) and [Python README](python/README.md)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)

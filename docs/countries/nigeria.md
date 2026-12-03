# Nigeria

Some calls use Nigerian identity and bank data, so they work only for organizations in Nigeria. This page shows these calls in the order of a typical loan. The customer is Ado John Sule, in Lekki, Lagos. The amounts are in Naira.

| Module | Nigeria-only calls |
| --- | --- |
| [Verification](../modules/verification.md) | BVN, NIN, selfie match, bank account lookup, ecosystem |
| [Credit bureaus](../modules/credit-bureaus.md) | Credit Registry, CRC, FirstCentral |
| [Bank statements](../modules/bank-statements.md) | Statements requested from the customer's bank |
| [SMS](../modules/sms.md) | Accounts and transactions from the customer's SMS alerts |
| [Direct debit](../modules/direct-debit.md) | Mandates and debits on Nigerian bank accounts |
| [Customers](../modules/customers.md) | `customers.create` and `customers.getOrCreate`, which need a BVN |
| [Reference](../modules/reference.md) | `reference.listBanks`, the Nigerian banks and their codes |

The calls on this page are billed, except where the page says otherwise. The examples use `bvn` for the customer's BVN. A BVN is the 11-digit Bank Verification Number. Never put a real BVN in code, tests or docs.

## 1. Get the customer's consent

The API sends an OTP to the phone number or email linked to the BVN. The customer gives you the OTP.

=== "Node"

    ```ts
    await lendsqr.verification.startBvnConsent(bvn, { contact: '+2348012345678' });

    // Later, with the OTP from the customer:
    const { body: identity } = await lendsqr.verification.completeBvnConsent(bvn, { otp });
    ```

=== "Python"

    ```python
    lendsqr.verification.start_bvn_consent(bvn, {"contact": "+2348012345678"})

    # Later, with the OTP from the customer:
    identity = lendsqr.verification.complete_bvn_consent(bvn, {"otp": otp}).body
    ```

The customer has 5 attempts in 15 minutes.

## 2. Match the selfie

Compare a selfie of the customer with the photo on the BVN record. The image must be at a public URL.

=== "Node"

    ```ts
    const { body: match } = await lendsqr.verification.compareBvnSelfie(bvn, {
      image: 'https://example.com/ado-sule-selfie.jpg'
    });
    ```

=== "Python"

    ```python
    match = lendsqr.verification.compare_bvn_selfie(bvn, {"image": "https://example.com/ado-sule-selfie.jpg"}).body
    ```

## 3. Look up the bank account

Make sure that the name on the account matches the name on the BVN. The account number is a NUBAN, the 10-digit Nigerian account number. To get the bank codes, call `reference.listBanks()`, which is free.

=== "Node"

    ```ts
    const { body: account } = await lendsqr.verification.resolveBankAccount({
      account_number: '0123456789',
      bank_code: '058'
    });
    ```

=== "Python"

    ```python
    account = lendsqr.verification.resolve_bank_account({"account_number": "0123456789", "bank_code": "058"}).body
    ```

## 4. Look for unpaid loans

Karma is the Lendsqr list of borrowers who did not repay. Karma works in every country. A 404 means that the customer is not on Karma, and a 404 is free.

=== "Node"

    ```ts
    import { LendsqrApiError } from 'lendsqr';

    let onKarma = true;
    try {
      await lendsqr.verification.getKarma(bvn);
    } catch (error) {
      if (!(error instanceof LendsqrApiError) || error.status !== 404) throw error;
      onKarma = false;
    }
    ```

=== "Python"

    ```python
    from lendsqr import LendsqrApiError

    try:
        lendsqr.verification.get_karma(bvn)
        on_karma = True
    except LendsqrApiError as error:
        if error.status != 404:
            raise
        on_karma = False
    ```

## 5. Read a credit report

=== "Node"

    ```ts
    const { body: report } = await lendsqr.creditBureaus.getCreditRegistry(bvn);
    ```

=== "Python"

    ```python
    report = lendsqr.credit_bureaus.get_credit_registry(bvn).body
    ```

## 6. Lend

Follow [Lend to a customer](../guides/lend-to-a-customer.md). In Nigeria, you can also create the customer with `customers.create`, which takes the BVN. You can also book the loan with `bvn` in place of `user_id`.

## 7. Set up a direct debit mandate

A mandate lets you debit the customer's bank account on the due dates. The price depends on your plan.

=== "Node"

    ```ts
    const { body: mandate } = await lendsqr.directDebit.createMandate({
      user_id: customerId,
      account_number: '0123456789',
      bank_code: '058',
      amount: 50000,
      start_date: '2026-12-01',
      provider: 'lendsqr'
    });
    ```

=== "Python"

    ```python
    mandate = lendsqr.direct_debit.create_mandate({
        "user_id": customer_id,
        "account_number": "0123456789",
        "bank_code": "058",
        "amount": 50000,
        "start_date": "2026-12-01",
        "provider": "lendsqr",
    }).body
    ```

If a debit times out, the API can still complete it. Look up the mandate before you call again.

# Verify a Nigerian customer

This guide verifies a new customer, Ado John Sule, before you lend. Every call in this guide is billed and works only in Nigeria.

The guide uses `bvn` for the customer's BVN. A BVN is the 11-digit Bank Verification Number. Never put a real BVN in code, tests or docs.

## 1. Get the customer's consent

Adjutor sends an OTP to the phone number or email linked to the BVN. The customer gives you the OTP.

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

## 3. Check the bank account

Make sure that the name on the account matches the name on the BVN.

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

## 4. Look for bad loans

Karma is the Lendsqr list of borrowers who did not repay. A 404 means that the customer is not on Karma, and a 404 is free.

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

## Next step

[Lend to a customer](lend-to-a-customer.md)

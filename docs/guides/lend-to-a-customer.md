# Lend to a customer

This guide creates a customer, books a loan of ₦50,000, sets up a direct debit mandate and records a repayment. The customer is Ado John Sule, in Nigeria.

The prices of these calls depend on your plan. Most of the calls send a webhook. See [Webhooks](../webhooks.md).

## 1. Create the customer

`customers.create` needs a BVN, so it works only in Nigeria. Outside Nigeria, use `customers.onboard`.

=== "Node"

    ```ts
    const { body: created } = await lendsqr.customers.create({
      bvn,
      bvn_phone_number: '+2348012345678',
      phone_number: '+2348012345678',
      dob: '1990-01-31',
      email: 'ado.sule@example.com',
      account_number: '0123456789',
      bank_code: '058',
      city: 'Lekki',
      address: '12 Admiralty Way, Lekki, Lagos'
    });
    const customerId = created.data.user.id;
    ```

=== "Python"

    ```python
    created = lendsqr.customers.create({
        "bvn": bvn,
        "bvn_phone_number": "+2348012345678",
        "phone_number": "+2348012345678",
        "dob": "1990-01-31",
        "email": "ado.sule@example.com",
        "account_number": "0123456789",
        "bank_code": "058",
        "city": "Lekki",
        "address": "12 Admiralty Way, Lekki, Lagos",
    }).body
    customer_id = created["data"]["user"]["id"]
    ```

## 2. Pick a loan product

=== "Node"

    ```ts
    const { body: products } = await lendsqr.loans.listProducts();
    ```

=== "Python"

    ```python
    products = lendsqr.loans.list_products().body
    ```

## 3. Book the loan

=== "Node"

    ```ts
    const { body: booked } = await lendsqr.loans.book({
      user_id: customerId,
      product_id: productId,
      requested_amount: 50000,
      proposed_tenor: 3,
      proposed_tenor_period: 'months'
    });
    ```

=== "Python"

    ```python
    booked = lendsqr.loans.book({
        "user_id": customer_id,
        "product_id": product_id,
        "requested_amount": 50000,
        "proposed_tenor": 3,
        "proposed_tenor_period": "months",
    }).body
    ```

Approval disburses the money. Run `loans.approve` only after your own checks pass.

## 4. Set up a direct debit mandate

A mandate lets you debit the customer's bank account on the due dates.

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

## 5. Record a repayment

=== "Node"

    ```ts
    await lendsqr.loans.repay(loanId, { amount: 50000 });
    ```

=== "Python"

    ```python
    lendsqr.loans.repay(loan_id, {"amount": 50000})
    ```

If the repayment times out, Adjutor can still complete it. Read the loan with `loans.getCustomerLoan` before you call again. See [Retries, timeouts and request IDs](../retries-timeouts-and-request-ids.md).

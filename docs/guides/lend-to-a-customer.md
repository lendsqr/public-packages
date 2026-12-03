# Lend to a customer

This guide takes a new customer from sign-up to a repaid loan. The calls work in every country where Lendsqr operates. The customer is John Doe, and the amounts are in your organization's currency.

The prices of these calls depend on your plan. Most of the calls send a webhook. See [Webhooks](../webhooks.md).

## Before you start

Set up a loan product in the Lendsqr dashboard. A loan product sets the amounts, the tenors, the interest and the fees that you offer. The API has no call that creates a loan product.

## 1. Create the customer

`customers.onboard` creates the customer with the onboarding rules of your organization. Your rules decide which optional fields are required.

=== "Node"

    ```ts
    const { body: onboarded } = await lendsqr.customers.onboard({
      first_name: 'John',
      last_name: 'Doe',
      phone_number: '+12025550123',
      email: 'john.doe@example.com',
      dob: '1990-01-31',
      address: '1 Main Street, Springfield'
    });
    ```

=== "Python"

    ```python
    onboarded = lendsqr.customers.onboard({
        "first_name": "John",
        "last_name": "Doe",
        "phone_number": "+12025550123",
        "email": "john.doe@example.com",
        "dob": "1990-01-31",
        "address": "1 Main Street, Springfield",
    }).body
    ```

The response holds the new customer. The next steps use the customer's ID as `customerId` in Node and `customer_id` in Python.

If a required field is missing, the call fails with `LendsqrApiError`. The message names one missing field.

## 2. Pick a loan product

=== "Node"

    ```ts
    const { body: products } = await lendsqr.loans.listProducts();
    ```

=== "Python"

    ```python
    products = lendsqr.loans.list_products().body
    ```

Each product has an ID. The next steps use it as `productId` in Node and `product_id` in Python.

## 3. Show the offers

`loans.getOffers` returns the amounts and tenors that the customer can get. Your loan products set the offers. The SDK sends the body unchanged, and the fields in it depend on your loan products. The example sends the customer ID and the product ID.

=== "Node"

    ```ts
    const { body: offers } = await lendsqr.loans.getOffers({ user_id: customerId, product_id: productId });
    ```

=== "Python"

    ```python
    offers = lendsqr.loans.get_offers({"user_id": customer_id, "product_id": product_id}).body
    ```

## 4. Book the loan

The customer picks an offer. Book the loan with the amount and the tenor of that offer.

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

The response holds the new loan. The next steps use its ID as `loanId` in Node and `loan_id` in Python.

## 5. Approve the loan

Approval sends the money to the customer. Approve the loan only when the customer meets your own lending rules.

=== "Node"

    ```ts
    await lendsqr.loans.approve(loanId);
    ```

=== "Python"

    ```python
    lendsqr.loans.approve(loan_id)
    ```

## 6. Record a repayment

=== "Node"

    ```ts
    await lendsqr.loans.repay(loanId, { amount: 50000 });
    ```

=== "Python"

    ```python
    lendsqr.loans.repay(loan_id, {"amount": 50000})
    ```

If the repayment times out, the API can still complete it. Read the loan with `loans.getCustomerLoan` before you call again. See [Retries, timeouts and request IDs](../retries-timeouts-and-request-ids.md).

## 7. Read the loan

=== "Node"

    ```ts
    const { body: loan } = await lendsqr.loans.getCustomerLoan(loanId);
    ```

=== "Python"

    ```python
    loan = lendsqr.loans.get_customer_loan(loan_id).body
    ```

## Next steps

- To decide with your customer's bank history, [analyze a bank statement](analyze-a-bank-statement.md).
- To list all your loans, use [`data.fetch('/loans')`](../modules/data.md).
- In Nigeria, you can also look up the customer's BVN and collect with a direct debit mandate. See [Nigeria](../countries/nigeria.md).

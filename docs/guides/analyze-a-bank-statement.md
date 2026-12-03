# Analyze a bank statement

This guide sends a bank statement for analysis and reads the result. The calls work in every country. The price of `statementAnalysis.submit` depends on the country of your organization.

The customer is John Doe.

## 1. Submit the statement

You can send a PDF or the transactions as JSON. The SDK sends files as multipart form data.

=== "Node"

    ```ts
    import { openAsBlob } from 'node:fs';

    const { body } = await lendsqr.statementAnalysis.submit({
      files: [{ data: await openAsBlob('john-doe-statement.pdf'), filename: 'john-doe-statement.pdf' }],
      request_id: 'john-doe-2026-11'
    });
    const { analysis_id: analysisId } = body.data as { analysis_id: string };
    ```

=== "Python"

    ```python
    with open("john-doe-statement.pdf", "rb") as statement:
        body = lendsqr.statement_analysis.submit({
            "files": [{"data": statement, "filename": "john-doe-statement.pdf"}],
            "request_id": "john-doe-2026-11",
        }).body
    analysis_id = body["data"]["analysis_id"]
    ```

The API returns HTTP 202. The analysis runs after the response.

If the PDF has a password, send it in `password`.

## 2. Read the result

Read the result with the analysis ID. The call is free.

=== "Node"

    ```ts
    const { body: analysis } = await lendsqr.statementAnalysis.get(analysisId);
    ```

=== "Python"

    ```python
    analysis = lendsqr.statement_analysis.get(analysis_id).body
    ```

While `data.status` is `"processing"`, read the result again later. A finished analysis has the status `"completed"`.

## Nigerian statements from the bank

In Nigeria, you can also ask the customer's bank for the statement. See [Bank statements](../modules/bank-statements.md).

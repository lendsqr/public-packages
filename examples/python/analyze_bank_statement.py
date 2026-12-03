"""Billed. Works in every country. The price depends on the country of your organization.

Sends a PDF bank statement for analysis and reads the status of the analysis.
Set EXAMPLE_STATEMENT_PATH to a test statement. Never use a real customer's statement.
"""

import os
from pathlib import Path

from lendsqr import Lendsqr

path = Path(os.environ["EXAMPLE_STATEMENT_PATH"])

with Lendsqr() as lendsqr, path.open("rb") as statement:
    body = lendsqr.statement_analysis.submit({"files": [{"data": statement, "filename": path.name}]}).body
    analysis_id = body["data"]["analysis_id"]
    print("Analysis ID:", analysis_id)

    analysis = lendsqr.statement_analysis.get(analysis_id).body
    print("Status:", analysis["data"]["status"])

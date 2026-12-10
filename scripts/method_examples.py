"""Costs, example responses and method-specific errors for docs/modules/*.md.

generate_docs.py reads this file. Every method of the SDK must have an entry in COSTS and RESPONSES.

The responses come from live calls and from docs.lendsqr.com. Personal data is replaced with sample people,
and long lists are cut to one item.

COSTS holds the price in NGN of one successful call, from ``profile.list_pricing()`` in December 2026.
``None`` means that the price is not on the price list. ``PLAN`` means that the subscription plan covers the call.
"""

from __future__ import annotations

from typing import Any

PLAN = "plan"
BALANCE = 48500


def billed(data: Any, cost: int) -> dict[str, Any]:
    return {"status": "success", "message": "Successful", "data": data, "meta": {"cost": cost, "balance": BALANCE}}


def plan(data: Any) -> dict[str, Any]:
    return {"status": "success", "message": "Successful", "data": data, "meta": {"currency": "NGN", "cost": 0}}


def free(data: Any) -> dict[str, Any]:
    return {"status": "success", "message": "Successful", "data": data, "meta": {"currency": "NGN", "cost": 0}}


COSTS: dict[str, int | str | None] = {
    "system.get_status": 0,
    "reference.list_banks": 0,
    "reference.list_states": 0,
    "reference.list_lgas": 0,
    "reference.list_banks_legacy": 0,
    "verification.resolve_bank_account": 0,
    "verification.resolve_bank_account_with_bvn": 100,
    "verification.get_bvn": 100,
    "verification.start_bvn_consent": 100,
    "verification.complete_bvn_consent": 100,
    "verification.start_bvn_accounts_consent": 100,
    "verification.complete_bvn_accounts_consent": 100,
    "verification.compare_bvn_selfie": 30,
    "verification.get_nin": 45,
    "verification.get_ecosystem": 50,
    "verification.get_karma": 25,
    "credit_bureaus.get_credit_registry": 1500,
    "credit_bureaus.get_crc": 100,
    "credit_bureaus.get_first_central": None,
    "credit_bureaus.get_credit_registry_legacy": 1500,
    "credit_bureaus.get_crc_legacy": 100,
    "decisioning.list_models": 0,
    "decisioning.get_model_settings": 0,
    "decisioning.score_with_model": 50,
    "decisioning.score": 50,
    "profile.get_wallet": 0,
    "profile.list_pricing": 0,
    "profile.list_audit": 0,
    "bank_statements.list_banks": 0,
    "bank_statements.request_statement": 0,
    "bank_statements.get_statement": 500,
    "statement_analysis.submit": "country",
    "statement_analysis.get": 0,
    "sms.list_entity_accounts": 0,
    "sms.list_account_transactions": 0,
    "sms.list_session_accounts": 0,
    "sms.list_session_transactions": 0,
    "sms.list_session_account_transactions": 0,
    "data.fetch": 0,
    "data.list_options": 0,
    "data.fetch_custom": 0,
    "direct_debit.lookup_balance": 0,
}

CUSTOMER = {
    "id": 501,
    "org_id": 7030,
    "first_name": "John",
    "last_name": "Doe",
    "phone_number": "+15550100",
    "country": "US",
    "email": "john.doe@example.com",
    "dob": "1990-01-31",
    "gender": "Male",
    "activated": 1,
    "blacklisted": 0,
    "created_on": "2026-11-02T09:15:00.000Z",
}

LOAN = {
    "id": 9001,
    "org_id": 7030,
    "user_id": 501,
    "product_id": 41,
    "currency": "NGN",
    "loan_amount": 50000,
    "interest_rate": 5,
    "interest_period": "month",
    "tenor": 30,
    "tenor_period": "days",
    "status_id": 1,
    "status": {"id": 1, "status": "Pending"},
    "amount_disbursed": 0,
    "paid": 0,
    "total_payable": 52500,
    "created_on": "2026-12-01T10:00:00.000Z",
}

MANDATE = {
    "id": 3301,
    "user_id": 501,
    "mandate_id": "MD-3301",
    "reference": "mandate-3301",
    "currency": "NGN",
    "amount": 50000,
    "mandate_type": "emandate",
    "max_no_of_debits": "6",
    "is_active": 1,
    "status": "active",
    "payer_name": "Ado John Sule",
    "payer_bank_code": "058",
    "payer_account": "0123456789",
    "start_date": "2026-12-01",
    "end_date": "2027-05-31",
}

SMS_ACCOUNT = {
    "uuid": "6f1c2a90-0b7e-4f1e-9d2c-5a8b7c6d5e4f",
    "sender": "GTBank",
    "account_number": "0123456789",
    "balance": 152300.5,
    "currency": "NGN",
}

SMS_TRANSACTION = {
    "id": "c2b1a0f9-8e7d-4c6b-a5f4-e3d2c1b0a9f8",
    "account_number": "0123456789",
    "sender": "GTBank",
    "type": "credit",
    "amount": 75000,
    "balance": 152300.5,
    "narration": "Salary December",
    "date": "2026-12-01T08:30:00.000Z",
}

BUREAU_REPORT = {
    "bvn": "22123456789",
    "name": "ADO JOHN SULE",
    "summary": {"total_loans": 3, "open_loans": 1, "performing_loans": 1, "delinquent_loans": 0},
    "loans": [
        {"lender": "Example Bank", "amount": 200000, "balance": 50000, "status": "Open", "classification": "Performing"}
    ],
}

BVN = {
    "bvn": "22123456789",
    "first_name": "ADO",
    "middle_name": "JOHN",
    "last_name": "SULE",
    "dob": "1990-01-31",
    "mobile": "08012345678",
    "email": "ado.sule@example.com",
    "gender": "Male",
    "enrollment_bank": "058",
    "watchlisted": 0,
}

RESPONSES: dict[str, Any] = {
    "system.get_status": {"status": "operational", "data": {"status": "operational"}},
    "reference.list_banks": free([{"name": "Access Bank", "shortcode": "044", "longcode": "000014"}]),
    "reference.list_states": free([{"id": 125, "name": "Lagos", "ref_code": "NGA-LA", "country": "NGA"}]),
    "reference.list_lgas": free([{"id": 512, "name": "Eti-Osa", "state_id": 125}]),
    "reference.list_banks_legacy": free([{"name": "Access Bank", "shortcode": "044", "longcode": "000014"}]),
    "verification.resolve_bank_account": billed(
        {"bank_code": "058", "account_name": "SULE ADO JOHN", "account_number": "0123456789"}, 0
    ),
    "verification.resolve_bank_account_with_bvn": billed(
        {"bank_code": "058", "account_name": "SULE ADO JOHN", "account_number": "0123456789", "bvn": "22123456789"},
        100,
    ),
    "verification.get_bvn": billed(BVN, 100),
    "verification.start_bvn_consent": {
        "status": "otp",
        "message": "Please provide OTP sent to contact",
        "data": "0801***5678",
        "meta": {"cost": 100, "balance": BALANCE},
    },
    "verification.complete_bvn_consent": billed({"reference": 10000001, **BVN}, 100),
    "verification.start_bvn_accounts_consent": {
        "status": "otp",
        "message": "Please provide OTP sent to contact",
        "data": "0801***5678",
        "meta": {"cost": 100, "balance": BALANCE},
    },
    "verification.complete_bvn_accounts_consent": billed(
        [{"bank_code": "058", "bank_name": "GTBank", "account_number": "0123456789", "account_name": "SULE ADO JOHN"}],
        100,
    ),
    "verification.compare_bvn_selfie": billed({"match": True, "similarity": 99.94}, 30),
    "verification.get_nin": billed(
        {
            "nin": "12345678901",
            "first_name": "ADO",
            "middle_name": "JOHN",
            "last_name": "SULE",
            "dob": "1990-01-31",
            "gender": "Male",
        },
        45,
    ),
    "verification.get_ecosystem": billed(
        {
            "bvn": "22123456789",
            "first_name": "ADO",
            "last_name": "SULE",
            "lenders": 1,
            "loans": 2,
            "loan_amount_maximum": 150000,
            "settled_loans": 2,
            "running_loans": 0,
            "past_due_loans": 0,
            "credit_delinquency": 0,
            "processed_on": "2026-12-01T14:02:33.000Z",
        },
        50,
    ),
    "verification.get_karma": billed(
        {
            "karma_identity": "ado.sule@example.com",
            "amount_in_contention": "0.00",
            "reason": None,
            "default_date": "2025-05-18",
            "karma_type": {"karma": "Others"},
            "karma_identity_type": {"identity_type": "Email"},
            "reporting_entity": {"name": "Example Lender", "email": "risk@example.com"},
        },
        25,
    ),
    "credit_bureaus.get_credit_registry": billed(BUREAU_REPORT, 1500),
    "credit_bureaus.get_crc": billed(BUREAU_REPORT, 100),
    "credit_bureaus.get_first_central": {"status": "success", "message": "Successful", "data": BUREAU_REPORT},
    "credit_bureaus.get_credit_registry_legacy": billed(BUREAU_REPORT, 1500),
    "credit_bureaus.get_crc_legacy": billed(BUREAU_REPORT, 100),
    "decisioning.list_models": free(
        [{"id": 12820, "org_id": 7030, "country": "NGA", "name": "Default decision model", "status": "active"}]
    ),
    "decisioning.get_model_settings": free(
        {
            "id": 12820,
            "name": "Default decision model",
            "decision_setting": {
                "karma": {"required": True, "continue_on_failure": True, "pre_offer": True, "sequence": 1}
            },
            "offer_setting": [
                {"minimum": "10000", "maximum": "500000", "rule": {"offer": [{"amount": [{"var": "amount"}]}]}}
            ],
            "status": "active",
        }
    ),
    "decisioning.score_with_model": billed(
        {
            "credit_score_items": [
                {
                    "score_name": "employment_status",
                    "score_value": "Employed",
                    "weight": "10",
                    "maximum_score": 10,
                    "borrower_score": 10,
                }
            ],
            "total_weight": 110,
            "score": 40.46,
        },
        50,
    ),
    "decisioning.score": billed(
        {
            "credit_score_items": [
                {
                    "score_name": "employment_status",
                    "score_value": "Employed",
                    "weight": "10",
                    "maximum_score": 10,
                    "borrower_score": 10,
                }
            ],
            "total_weight": 110,
            "score": 40.46,
        },
        50,
    ),
    "profile.get_wallet": {
        "status": "success",
        "message": "Successful",
        "data": {"currency": "NGN", "balance": BALANCE},
    },
    "profile.list_pricing": {
        "status": "success",
        "message": "Successful",
        "data": [{"name": "BVN Verification", "amount": 100}, {"name": "NIN Verification", "amount": 45}],
    },
    "profile.list_audit": {
        "status": "success",
        "message": "Successful",
        "data": [
            {
                "request_id": "8a1f0c2e-3b4d-4e5f-a6b7-c8d9e0f1a2b3",
                "url": "/v2/verification/bvn/22123456789",
                "method": "GET",
                "status_code": "200",
                "charge": 100,
                "created_on": "2026-12-01T10:00:00.000Z",
            }
        ],
        "meta": {"pagination": {"limit": 10, "total": 1, "page": 1, "pages": 1}},
    },
    "bank_statements.list_banks": free([{"id": 1, "name": "GTBank", "sort_code": "058"}]),
    "bank_statements.request_statement": free({"request_id": 120034, "message": "Ticket sent to the customer"}),
    "bank_statements.get_statement": billed(
        {
            "account_number": "0123456789",
            "account_name": "SULE ADO JOHN",
            "transactions": [
                {"date": "2026-12-01", "narration": "Salary December", "credit": 75000, "debit": 0, "balance": 152300.5}
            ],
        },
        500,
    ),
    "statement_analysis.submit": {
        "status": "success",
        "message": "Statement received",
        "data": {"analysis_id": "4d2c1b0a-9f8e-4d7c-b6a5-f4e3d2c1b0a9", "status": "processing"},
    },
    "statement_analysis.get": free(
        {
            "analysis_id": "4d2c1b0a-9f8e-4d7c-b6a5-f4e3d2c1b0a9",
            "status": "completed",
            "credit_assessment": {"average_monthly_income": 450000, "average_monthly_expense": 310000},
            "integrity": {"passed": True},
        }
    ),
    "sms.list_entity_accounts": billed([SMS_ACCOUNT], 0),
    "sms.list_account_transactions": billed([SMS_TRANSACTION], 0),
    "sms.list_session_accounts": billed([SMS_ACCOUNT], 0),
    "sms.list_session_transactions": billed([SMS_TRANSACTION], 0),
    "sms.list_session_account_transactions": billed([SMS_TRANSACTION], 0),
    "data.fetch": {
        "success": True,
        "data": [{"id": 9001, "status": "Active", "currency": "NGN", "loan_amount": 50000, "amount_due": 52500}],
        "meta": {"page": 1, "limit": 1, "total": 90, "total_pages": 90},
    },
    "data.list_options": {
        "success": True,
        "data": [
            {"name": "Customer Loans", "description": "Get details of all loans for any Customer.", "path": "/loans"}
        ],
        "meta": {"page": 1, "limit": 100, "total": 18, "total_pages": 1},
    },
    "data.fetch_custom": {
        "success": True,
        "data": [{"id": 1, "name": "Payroll loan"}],
        "meta": {"page": 1, "limit": 1, "total": 1, "total_pages": 1},
    },
    "customers.list": plan({"users": [CUSTOMER]}),
    "customers.get": plan(
        {
            "user": {
                **CUSTOMER,
                "guarantors": [],
                "virtual_accounts": [{"id": 77, "account_number": "9900112233", "bank_name": "Example Bank"}],
                "kin": {"first_name": "Jane", "last_name": "Doe", "relationship": "Sister"},
            }
        }
    ),
    "customers.create": plan({"user": CUSTOMER}),
    "customers.get_or_create": plan({"user": CUSTOMER}),
    "customers.onboard": plan({"user": CUSTOMER}),
    "customers.update": plan({"user": {**CUSTOMER, "city": "Austin"}}),
    "customers.activate": plan(None),
    "customers.list_bank_accounts": plan(
        {
            "banks": [
                {
                    "id": 61,
                    "user_id": 501,
                    "account_number": "0123456789",
                    "account_name": "JOHN DOE",
                    "bank_code": "058",
                    "currency": "NGN",
                    "is_primary": 1,
                }
            ]
        }
    ),
    "customers.add_bank_account": plan({"id": 62, "account_number": "0123456789", "bank_code": "058", "is_primary": 0}),
    "customers.delete_bank_account": plan(None),
    "customers.list_cards": plan(
        {
            "cards": [
                {
                    "id": 88,
                    "card_type": "visa",
                    "card_last4": "4081",
                    "card_exp_month": "12",
                    "card_exp_year": "2028",
                    "disabled": 0,
                }
            ]
        }
    ),
    "customers.deactivate_card": plan(None),
    "customers.delete_card": plan(None),
    "customers.list_logs": plan(
        {
            "logs": [
                {
                    "id": 1201,
                    "user_id": 501,
                    "description": "Customer activated",
                    "entity": "user",
                    "created_on": "2026-12-01T10:00:00.000Z",
                }
            ],
            "page_info": {"page": 1, "limit": 20, "total": 1, "total_pages": 1},
        }
    ),
    "wallets.list_for_customer": plan(
        {
            "wallets": [
                {
                    "id": 301,
                    "user_id": 501,
                    "account_name": "John Doe",
                    "account_no": "9900112233",
                    "currency": "NGN",
                    "account_balance": 0,
                    "is_primary": 1,
                }
            ]
        }
    ),
    "wallets.list_transactions": plan(
        {
            "transactions": [
                {
                    "id": 7001,
                    "wallet_id": 301,
                    "type": "credit",
                    "amount": 50000,
                    "narration": "Loan disbursement",
                    "created_on": "2026-12-01T10:05:00.000Z",
                }
            ],
            "page_info": {"page": 1, "limit": 20, "total": 1, "total_pages": 1},
        }
    ),
    "loans.list_products": plan(
        {
            "filtered": [
                {
                    "id": 41,
                    "name": "Salary advance",
                    "min_amount": 10000,
                    "max_amount": 500000,
                    "currency": "NGN",
                    "interest_rate": 5,
                    "interest_period": "month",
                    "min_tenor_value": 7,
                    "max_tenor_value": 90,
                    "min_tenor_period": "days",
                    "max_tenor_period": "days",
                    "status": 1,
                }
            ]
        }
    ),
    "loans.score_customer": plan(
        {
            "eligible": True,
            "score": 640,
            "offers": [{"product_id": 41, "amount": 100000, "tenor": 30, "tenor_period": "days"}],
        }
    ),
    "loans.get_offers": plan(
        [
            {
                "product_id": 41,
                "amount": 100000,
                "interest_rate": 5,
                "tenor": 30,
                "tenor_period": "days",
                "total_payable": 105000,
            }
        ]
    ),
    "loans.request": plan({"id": 9001, "status": "Pending", "loan_amount": 50000}),
    "loans.book": plan(LOAN),
    "loans.get_customer_loan": plan(LOAN),
    "loans.list_for_customer": plan(
        {"loans": [LOAN], "page_info": {"page": 1, "limit": 20, "total": 1, "total_pages": 1}}
    ),
    "loans.approve": plan(
        {**LOAN, "status_id": 2, "status": {"id": 2, "status": "Approved"}, "approved_on": "2026-12-01T11:00:00.000Z"}
    ),
    "loans.repay": plan({"loan_id": 9001, "amount": 52500, "transaction_id": 88001, "status": "successful"}),
    "loans.reverse_repayment": plan({"loan_id": 9001, "transaction_id": 88001, "status": "reversed"}),
    "loans.terminate": plan({"loan_id": 9001, "status": "Terminated"}),
    "loans.list_products_legacy": plan(
        {
            "filtered": [
                {"id": 41, "name": "Salary advance", "min_amount": 10000, "max_amount": 500000, "currency": "NGN"}
            ]
        }
    ),
    "direct_debit.lookup_balance": billed(
        {"account_number": "0123456789", "bank_code": "058", "balance": 152300.5, "currency": "NGN"}, 0
    ),
    "direct_debit.list_mandate_banks": plan([{"id": 1, "name": "GTBank", "code": "058"}]),
    "direct_debit.create_mandate": plan({"mandate": MANDATE}),
    "direct_debit.get_mandate": plan(
        {
            "mandate": MANDATE,
            "status_history": [{"id": 1, "status": "active", "created_on": "2026-12-01T10:00:00.000Z"}],
            "activities": [],
            "activities_page_info": {"page": 1, "limit": 20, "total": 0, "total_pages": 0},
        }
    ),
    "direct_debit.debit_mandate": plan(
        {"mandate_id": "MD-3301", "amount": 8750, "reference": "debit-0001", "status": "successful"}
    ),
    "direct_debit.activate_mandate": plan({"mandate": {**MANDATE, "status": "active"}}),
    "direct_debit.deactivate_mandate": plan({"mandate": {**MANDATE, "is_active": 0, "status": "inactive"}}),
    "direct_debit.cancel_mandate": plan({"mandate": {**MANDATE, "is_active": 0, "status": "cancelled"}}),
}

# Shapes that no live call or public sample confirmed. Review these first when the API team checks the docs.
UNCONFIRMED = {
    "verification.get_nin",
    "verification.complete_bvn_accounts_consent",
    "credit_bureaus.get_credit_registry",
    "credit_bureaus.get_crc",
    "credit_bureaus.get_first_central",
    "bank_statements.request_statement",
    "bank_statements.get_statement",
    "statement_analysis.get",
    "sms.list_entity_accounts",
    "sms.list_account_transactions",
    "sms.list_session_accounts",
    "sms.list_session_transactions",
    "sms.list_session_account_transactions",
    "customers.add_bank_account",
    "wallets.list_transactions",
    "loans.score_customer",
    "loans.get_offers",
    "loans.request",
    "loans.repay",
    "loans.reverse_repayment",
    "loans.terminate",
    "direct_debit.lookup_balance",
    "direct_debit.list_mandate_banks",
    "direct_debit.debit_mandate",
}

NOT_FOUND: dict[str, str] = {
    "reference.list_lgas": "400: `Invalid state ID provided. Kindly check your state ID and try again.`",
    "verification.get_ecosystem": "404: the BVN has no record in the Lendsqr ecosystem. No charge.",
    "verification.get_karma": '404: the identity is not on Karma. The body still has `"status": "success"`. No charge.',
    "decisioning.get_model_settings": "404: `Decision model not found`",
    "decisioning.score_with_model": "404: `Decision model not found`",
    "statement_analysis.get": "404: `No analysis with this ID exists for this tenant, or it has expired.`",
    "customers.get": (
        "404: `We could not find an account matching the details you provided. Please check your information and try"
        " again.`"
    ),
    "loans.get_customer_loan": "404: no loan with this ID exists for your organization.",
    "wallets.list_transactions": "404: `Wallet not found`",
}

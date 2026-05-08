# Disputes API Specification

> **Base URL:** All routes are relative to your service host.  
> **Authentication:** All endpoints require a valid auth token. The middleware injects `RType` (context + merchant_id) from the token.  
> **Schema:** All SQL queries run against the tenant-specific schema resolved from the `x-tenant` header (or equivalent settings header).

---

## Table of Contents

1. [POST /recon/settlements/disputes/v2/upload/file](#1-post-reconsettlementsdisputesv2uploadfile)
2. [GET /recon/settlements/v2/chargebacks/analytics/timeseries](#2-get-reconsettlementsv2chargebacksanalyticstimeseries)
3. [GET /recon/settlements/v2/chargebacks/summary](#3-get-reconsettlementsv2chargebackssummary)
4. [GET /recon/settlements/v2/chargebacks/tickets/{type}](#4-get-reconsettlementsv2chargebacksticketstype)
5. [GET /recon/settlements/v2/chargebacks/notification-config](#5-get-reconsettlementsv2chargebacksnotification-config)
6. [PUT /recon/settlements/v2/chargebacks/notification-config](#6-put-reconsettlementsv2chargebacksnotification-config)
7. [POST /recon/settlements/v3/chargebacks/{action_taken_by_type}/resolve](#7-post-reconsettlementsv3chargebacksaction_taken_by_typeresolve)
8. [POST /recon/settlements/v3/chargebacks/{action_taken_by_type}/resolve/partial](#8-post-reconsettlementsv3chargebacksaction_taken_by_typeresolvepartial)

---

## 1. POST /recon/settlements/disputes/v2/upload/file

Upload a chargeback / adjustment file for processing.

### Summary

Accepts a multipart form with the raw dispute CSV and an `entity_type` selector. The service:

1. Bulk-inserts raw rows into `{schema}.chargeback_data` via PSQL COPY.
2. Validates and extracts the acquirer from the CSV.
3. Enqueues an async file-parsing job via Process Tracker (with `entity_type` forwarded in the payload).

### Request

**Content-Type:** `multipart/form-data`

| Field         | Type   | Required | Description                                                                              |
| ------------- | ------ | -------- | ---------------------------------------------------------------------------------------- |
| `file`        | File   | ✅       | The chargeback / adjustment CSV file to process. Max size: **20 MB** (`20971520` bytes). |
| `entity_type` | String | ✅       | Selects the downstream parser. See values below.                                         |
| `s3_path`     | String | ❌       | Optional S3 path for archival.                                                           |

**`entity_type` values:**

| Value        | Canonical (internal) | Parser applied                            |
| ------------ | -------------------- | ----------------------------------------- |
| `adjustment` | `ADJUSTMENT`         | Standard adjustment / chargeback CSV      |
| `pgcards`    | `PGCARDS`            | PG-Cards dispute file (Visa / Mastercard) |
| `acquirer`   | `ACQUIRER`           | Acquirer-supplied dispute file            |

### Response

**200 OK**

```json
{
  "status": true
}
```

### Errors

| HTTP Status                 | Condition                                                                   |
| --------------------------- | --------------------------------------------------------------------------- |
| `400 Bad Request`           | `entity_type` is missing or not one of `adjustment`, `pgcards`, `acquirer`. |
| `500 Internal Server Error` | File staging, acquirer validation, or Process Tracker enqueue failed.       |

### Example

```bash
curl -X POST https://<host>/recon/settlements/disputes/v2/upload/file \
  -H "Authorization: Bearer <token>" \
  -F "file=@chb_1.csv" \
  -F "entity_type=adjustment"
```

---

## 2. GET /recon/settlements/v2/chargebacks/analytics/timeseries

Returns dispute trends grouped by day — counts per dispute type, TAT data, and stage breakdown.

### Query Parameters

| Parameter     | Type         | Required | Description                                                                                                                                                    |
| ------------- | ------------ | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `start_date`  | `YYYY-MM-DD` | ✅       | Start of the date window.                                                                                                                                      |
| `end_date`    | `YYYY-MM-DD` | ✅       | End of the date window. Must be ≤ 30 days from `start_date`.                                                                                                   |
| `merchant_id` | String       | ❌       | Filter by merchant/MID. Omit or pass `ALL` for all merchants. For `Merchant` context tokens, this is auto-filled from the auth token and cannot be overridden. |
| `acquirer`    | String       | ❌       | Filter by acquirer. Omit or pass `ALL` for all acquirers.                                                                                                      |
| `pmt`         | String       | ❌       | Comma-separated payment method filter (e.g. `UPI,CARDS`). Omit or pass `ALL` for all.                                                                          |

> **Note:** The date window is capped at **30 days**. Requests with `end_date - start_date > 30` return a `400`.

### Response

**200 OK**

```json
{
  "status": true,
  "data": {
    "counts": [
      {
        "acquirer": "axis",
        "mid": "merchant_xyz",
        "complaints_count": 12,
        "chargeback_count": 5,
        "pre_arbitration_count": 2,
        "arbitration_count": 1,
        "ops_action_req_count": 3,
        "tat_count": 4
      }
    ],
    "data": [
      {
        "dispute_type": "Initial",
        "open_counts": 7,
        "txn_date": "2025-04-01"
      },
      {
        "dispute_type": "PreArbitration",
        "open_counts": 2,
        "txn_date": "2025-04-01"
      }
    ]
  }
}
```

**Schema:**

`counts[]` — `ChargebackCount`

| Field                   | Type   | Description                     |
| ----------------------- | ------ | ------------------------------- |
| `acquirer`              | string | Acquirer identifier.            |
| `mid`                   | string | Merchant ID.                    |
| `complaints_count`      | int    | Total complaint-level disputes. |
| `chargeback_count`      | int    | Initial chargeback count.       |
| `pre_arbitration_count` | int    | Pre-arbitration dispute count.  |
| `arbitration_count`     | int    | Arbitration dispute count.      |
| `ops_action_req_count`  | int    | Disputes requiring ops action.  |
| `tat_count`             | int    | Disputes breaching TAT.         |

`data[]` — `TimeseriesMetadata`

| Field          | Type         | Description                                    |
| -------------- | ------------ | ---------------------------------------------- |
| `dispute_type` | string       | `Initial` \| `PreArbitration` \| `Arbitration` |
| `open_counts`  | int          | Count of open disputes on that date.           |
| `txn_date`     | `YYYY-MM-DD` | Date bucket.                                   |

### Errors

| HTTP Status                 | Condition                                                                      |
| --------------------------- | ------------------------------------------------------------------------------ |
| `400 Bad Request`           | Date window exceeds 30 days, or `start_date`/`end_date` are missing/malformed. |
| `401 Unauthorized`          | Missing or invalid auth token.                                                 |
| `500 Internal Server Error` | DB query failure.                                                              |

### Example

```bash
curl "https://<host>/recon/settlements/v2/chargebacks/analytics/timeseries?start_date=2025-04-01&end_date=2025-04-30&acquirer=axis" \
  -H "Authorization: Bearer <token>"
```

---

## 3. GET /recon/settlements/v2/chargebacks/summary

Returns a summary of chargebacks. The shape of the response depends on the `type` parameter.

### Query Parameters

| Parameter     | Type         | Required | Description                                                       |
| ------------- | ------------ | -------- | ----------------------------------------------------------------- |
| `start_date`  | `YYYY-MM-DD` | ✅       | Start of the date window.                                         |
| `end_date`    | `YYYY-MM-DD` | ✅       | End of the date window.                                           |
| `type`        | String       | ✅       | Response mode. One of `Metrics`, `Tickets`, `OpsAction`.          |
| `merchant_id` | String       | ❌       | Filter by MID. For `Merchant` context tokens this is auto-filled. |
| `acquirer`    | String       | ❌       | Filter by acquirer.                                               |

**`type` values:**

| Value       | Returns                                                                                         |
| ----------- | ----------------------------------------------------------------------------------------------- |
| `Metrics`   | Aggregate metrics: total txns, avg TAT, complaint breakdown, chargeback breakdown.              |
| `Tickets`   | Per-MID/dispute-type merchant action ticket summary.                                            |
| `OpsAction` | Per-MID/dispute-type ops action ticket summary (disputes where `merchant_action <> 'PENDING'`). |

### Response — `type=Metrics`

**200 OK**

```json
{
  "status": true,
  "data": {
    "total_txns": [150000.0],
    "avg_tat": [{ "avg_tat": 4.2, "dispute_type": "Initial" }],
    "complaints": [
      { "mid": "merchant_xyz", "comment": "Duplicate charge", "count": 3 }
    ],
    "chargebacks": [
      {
        "mid": "merchant_xyz",
        "dispute_type": "Initial",
        "merchant_action": "PENDING",
        "count": 10
      }
    ]
  }
}
```

**Schema:**

`total_txns[]` — array of `BigDecimal` (numeric strings in JSON).

`avg_tat[]` — `AvgTatObj`

| Field          | Type   | Description                                    |
| -------------- | ------ | ---------------------------------------------- |
| `avg_tat`      | float  | Average TAT in days for the dispute type.      |
| `dispute_type` | string | `Initial` \| `PreArbitration` \| `Arbitration` |

`complaints[]` — `ComplaintsSummaryObj`

| Field     | Type   | Description                            |
| --------- | ------ | -------------------------------------- |
| `mid`     | string | Merchant ID.                           |
| `comment` | string | Complaint category / reason.           |
| `count`   | int    | Number of complaints in that category. |

`chargebacks[]` — `ChargebackSummaryObj`

| Field             | Type   | Description                                    |
| ----------------- | ------ | ---------------------------------------------- |
| `mid`             | string | Merchant ID.                                   |
| `dispute_type`    | string | `Initial` \| `PreArbitration` \| `Arbitration` |
| `merchant_action` | string | `PENDING` \| `ACCEPTED` \| `REJECTED`          |
| `count`           | int    | Number of disputes.                            |

---

### Response — `type=Tickets` or `type=OpsAction`

**200 OK**

```json
{
  "status": true,
  "data": [
    {
      "mid": "merchant_xyz",
      "dispute_type": "Initial",
      "priority_actions": 5,
      "intermediate_actions": 3,
      "new_actions": 8
    }
  ]
}
```

`data[]` — `ChargebackSummaryData`

| Field                  | Type   | Description                                    |
| ---------------------- | ------ | ---------------------------------------------- |
| `mid`                  | string | Merchant ID.                                   |
| `dispute_type`         | string | `Initial` \| `PreArbitration` \| `Arbitration` |
| `priority_actions`     | int    | Disputes in the priority TAT bucket.           |
| `intermediate_actions` | int    | Disputes in the intermediate TAT bucket.       |
| `new_actions`          | int    | Disputes in the new/fresh bucket.              |

### Errors

| HTTP Status                 | Condition                                                                               |
| --------------------------- | --------------------------------------------------------------------------------------- |
| `400 Bad Request`           | `type` is not one of `Metrics`, `Tickets`, `OpsAction`; or dates are missing/malformed. |
| `401 Unauthorized`          | Missing or invalid auth token.                                                          |
| `500 Internal Server Error` | DB query failure.                                                                       |

### Example

```bash
# Metrics mode
curl "https://<host>/recon/settlements/v2/chargebacks/summary?start_date=2025-04-01&end_date=2025-04-30&type=Metrics" \
  -H "Authorization: Bearer <token>"

# Tickets mode
curl "https://<host>/recon/settlements/v2/chargebacks/summary?start_date=2025-04-01&end_date=2025-04-30&type=Tickets&merchant_id=merchant_xyz" \
  -H "Authorization: Bearer <token>"
```

---

## 4. GET /recon/settlements/v2/chargebacks/tickets/{type}

Returns a paginated list of individual dispute tickets filtered by ticket status type.

### Path Parameters

| Parameter | Type   | Required | Description                      |
| --------- | ------ | -------- | -------------------------------- |
| `type`    | String | ✅       | Ticket filter. See values below. |

**`type` values:**

| Path value          | Filters to                                  |
| ------------------- | ------------------------------------------- |
| `open`              | Open disputes (no merchant action taken).   |
| `in_progress`       | Disputes under review / evidence requested. |
| `accepted`          | Merchant-accepted disputes.                 |
| `rejected`          | Merchant-rejected disputes.                 |
| `deemed_accepted`   | Disputes deemed accepted (TAT breached).    |
| _(empty / omitted)_ | All disputes (`All` mode).                  |

### Query Parameters

| Parameter     | Type                  | Required | Description                                                   |
| ------------- | --------------------- | -------- | ------------------------------------------------------------- |
| `start_date`  | `YYYY-MM-DDTHH:MM:SS` | ✅       | Start datetime (inclusive).                                   |
| `end_date`    | `YYYY-MM-DDTHH:MM:SS` | ✅       | End datetime (inclusive).                                     |
| `limit`       | int                   | ✅       | Number of records to return (pagination).                     |
| `offset`      | int                   | ✅       | Number of records to skip (pagination).                       |
| `merchant_id` | String                | ❌       | Filter by MID. Auto-filled from token for `Merchant` context. |
| `acquirer`    | String                | ❌       | Filter by acquirer.                                           |
| `stage`       | String                | ✅       | Dispute stage: `Initial`, `PreArbitration`, or `Arbitration`. |

### Response

**200 OK**

```json
{
  "status": true,
  "data": [
    {
      "txn_identifier": "YJPe76778d523f040059534b287d7a85492",
      "acquirer": "axis",
      "adjustment_date": "2025-04-10T00:00:00",
      "tat": "2025-04-25T00:00:00",
      "mid": "merchant_xyz",
      "dispute_status": "OPEN",
      "dispute_type": "Initial",
      "dispute_stage": "Chargeback",
      "amount_1": "1500.00",
      "txn_type": "chargeback",
      "txn_date": "2025-04-08T00:00:00",
      "txn_amount": "1500.00",
      "amount_accepted": "0.00",
      "fee_amount": "0.00",
      "tax_amount": "0.00",
      "currency": "356",
      "created_at": "2025-04-10T10:30:00",
      "updated_at": "2025-04-10T10:30:00",
      "settlement_currency": "356",
      "file_uuid": "abc123",
      "dispute_id": "YJPe76778d523f040059534b287d7a85492",
      "remitter": "",
      "beneficiery": "",
      "response": "",
      "rrn": "",
      "transaction_indicator": "",
      "payer_psp": "",
      "payee_psp": "",
      "dispute_flag": "",
      "reason_code": "4853",
      "mcc": "",
      "originating_channel": "",
      "is_resolved": false,
      "metadata": "{}",
      "txn_basket": null,
      "merchant_action": "PENDING",
      "ops_action": "PENDING",
      "acquirer_action": "PENDING",
      "resolved_by": "",
      "dispute_reason_code": "4853",
      "dispute_reason": "Cardholder dispute"
    }
  ],
  "count": 42
}
```

Each item is a `DisputeStatusTxnData` record. Key fields:

| Field                 | Type           | Description                                    |
| --------------------- | -------------- | ---------------------------------------------- |
| `txn_identifier`      | string         | Internal transaction ID.                       |
| `dispute_id`          | string         | Dispute reference ID.                          |
| `mid`                 | string         | Merchant ID.                                   |
| `acquirer`            | string         | Acquirer name.                                 |
| `dispute_status`      | string         | `OPEN` \| `CLOSED` \| `PENDING` etc.           |
| `dispute_type`        | string         | `Initial` \| `PreArbitration` \| `Arbitration` |
| `dispute_stage`       | string         | Stage within the dispute lifecycle.            |
| `amount_1`            | decimal string | Dispute amount.                                |
| `txn_amount`          | decimal string | Original transaction amount.                   |
| `amount_accepted`     | decimal string | Amount accepted by merchant.                   |
| `merchant_action`     | string         | `PENDING` \| `ACCEPTED` \| `REJECTED`          |
| `ops_action`          | string         | `PENDING` \| `APPROVED` \| `REVERTED`          |
| `acquirer_action`     | string         | `PENDING` \| `COMPLETED`                       |
| `is_resolved`         | bool           | Whether the dispute is fully resolved.         |
| `tat`                 | datetime       | Turn-around time deadline.                     |
| `dispute_reason_code` | string \| null | Reason code from the acquirer file.            |
| `dispute_reason`      | string \| null | Human-readable reason description.             |

### Errors

| HTTP Status                 | Condition                                                                                  |
| --------------------------- | ------------------------------------------------------------------------------------------ |
| `400 Bad Request`           | `type` path param is not a valid `TicketType`; or required query params missing/malformed. |
| `401 Unauthorized`          | Missing or invalid auth token.                                                             |
| `500 Internal Server Error` | DB query failure.                                                                          |

### Example

```bash
curl "https://<host>/recon/settlements/v2/chargebacks/tickets/open?start_date=2025-04-01T00:00:00&end_date=2025-04-30T23:59:59&limit=20&offset=0&stage=Initial" \
  -H "Authorization: Bearer <token>"
```

---

## 5. GET /recon/settlements/v2/chargebacks/notification-config

Fetch the stored alert / notification configuration JSON for a given entity.

### Query Parameters

| Parameter   | Type   | Required | Description                                                                                                                       |
| ----------- | ------ | -------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `entity_id` | String | ✅       | The entity (merchant / acquirer) identifier.                                                                                      |
| `module`    | String | ❌       | If provided, fetches the config for this specific module only. Otherwise returns the most recently updated config for the entity. |

### Response

**200 OK — config found**

```json
{
  "status": true,
  "data": {
    "id": "config-uuid",
    "entity_id": "merchant_xyz",
    "payment_entity": "axis",
    "file_type": "adjustment",
    "alert_configurations": {
      "email": ["ops@example.com"],
      "slack_channel": "disputes-alerts",
      "threshold": 100
    },
    "module": "chargebacks",
    "sub_module": "initial",
    "created_at": "2025-01-15T09:00:00",
    "updated_at": "2025-04-10T14:30:00"
  }
}
```

**200 OK — no config found**

```json
{
  "status": true,
  "data": {}
}
```

The `data` object is the raw `alert_configurations` JSONB row from `{schema}.alert_configurations`, plus all metadata fields.

### Errors

| HTTP Status                 | Condition                      |
| --------------------------- | ------------------------------ |
| `400 Bad Request`           | `entity_id` is missing.        |
| `401 Unauthorized`          | Missing or invalid auth token. |
| `500 Internal Server Error` | DB query failure.              |

### Example

```bash
curl "https://<host>/recon/settlements/v2/chargebacks/notification-config?entity_id=merchant_xyz&module=chargebacks" \
  -H "Authorization: Bearer <token>"
```

---

## 6. PUT /recon/settlements/v2/chargebacks/notification-config

Update the alert / notification configuration for a given entity + module combination.

> **Note:** This is a plain **UPDATE** — the row must already exist in `{schema}.alert_configurations`. If no row matches `entity_id + module`, the endpoint returns a `500` with the message `"Update returned no rows — entity_id or module not found"`.

### Request

**Content-Type:** `application/json`

```json
{
  "entity_id": "merchant_xyz",
  "module": "chargebacks",
  "alert_configurations": {
    "email": ["ops@example.com", "risk@example.com"],
    "slack_channel": "disputes-alerts",
    "threshold": 50
  },
  "payment_entity": "axis",
  "file_type": "adjustment",
  "sub_module": "initial"
}
```

**Body Fields:**

| Field                  | Type        | Required | Description                                                                           |
| ---------------------- | ----------- | -------- | ------------------------------------------------------------------------------------- |
| `entity_id`            | String      | ✅       | Entity identifier. Used in the `WHERE` clause.                                        |
| `module`               | String      | ✅       | Module identifier. Used in the `WHERE` clause.                                        |
| `alert_configurations` | JSON object | ✅       | Arbitrary JSON blob to store as the notification config. Replaces the existing value. |
| `payment_entity`       | String      | ❌       | Payment entity (e.g. acquirer name). Updated if provided.                             |
| `file_type`            | String      | ❌       | File type context (e.g. `adjustment`). Updated if provided.                           |
| `sub_module`           | String      | ❌       | Sub-module identifier. Updated if provided.                                           |

### Response

**200 OK**

```json
{
  "status": true,
  "data": {
    "id": "config-uuid",
    "entity_id": "merchant_xyz",
    "payment_entity": "axis",
    "file_type": "adjustment",
    "alert_configurations": {
      "email": ["ops@example.com", "risk@example.com"],
      "slack_channel": "disputes-alerts",
      "threshold": 50
    },
    "module": "chargebacks",
    "sub_module": "initial",
    "created_at": "2025-01-15T09:00:00",
    "updated_at": "2025-05-06T10:00:00"
  }
}
```

The `data` object is the full updated row returned by `RETURNING *`.

### Errors

| HTTP Status                 | Condition                                                                                                                                                     |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `400 Bad Request`           | Request body is missing or malformed JSON; `entity_id` or `module` absent.                                                                                    |
| `401 Unauthorized`          | Missing or invalid auth token.                                                                                                                                |
| `500 Internal Server Error` | No row found for the given `entity_id + module` combination, or DB query failure. Error message: `"Update returned no rows — entity_id or module not found"`. |

### Example

```bash
curl -X PUT "https://<host>/recon/settlements/v2/chargebacks/notification-config" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "entity_id": "merchant_xyz",
    "module": "chargebacks",
    "alert_configurations": {
      "email": ["ops@example.com"],
      "threshold": 50
    }
  }'
```

---

## Appendix — Enum Reference

### `DisputeType` (used in `stage` query param)

| Value            | Description             |
| ---------------- | ----------------------- |
| `Initial`        | First-level chargeback. |
| `PreArbitration` | Pre-arbitration stage.  |
| `Arbitration`    | Full arbitration.       |

### `TicketType` (used in `/tickets/{type}` path)

| Path value        | Description                        |
| ----------------- | ---------------------------------- |
| `open`            | No merchant action taken yet.      |
| `in_progress`     | Under review / evidence requested. |
| `accepted`        | Merchant accepted the dispute.     |
| `rejected`        | Merchant rejected the dispute.     |
| `deemed_accepted` | TAT breached — deemed accepted.    |
| _(empty)_         | All disputes.                      |

### `DisputeSummaryType` (used in `/summary?type=`)

| Value       | Description                               |
| ----------- | ----------------------------------------- |
| `Metrics`   | Aggregate metrics view.                   |
| `Tickets`   | Per-MID merchant action ticket breakdown. |
| `OpsAction` | Per-MID ops action ticket breakdown.      |

### `EntityType` (used in file upload `entity_type` field)

| Value        | Description                              |
| ------------ | ---------------------------------------- |
| `adjustment` | Standard adjustment / chargeback CSV.    |
| `pgcards`    | PG-Cards dispute file (Visa/Mastercard). |
| `acquirer`   | Acquirer-supplied dispute file.          |

### `ActionTakenByType` (used in resolve path param)

| Value             | Actor    | Valid `action_type` values |
| ----------------- | -------- | -------------------------- |
| `merchant_action` | Merchant | `ACCEPTED`, `REJECTED`     |
| `ops_action`      | Ops      | `APPROVED`, `REVERTED`     |
| `acquirer_action` | Acquirer | `COMPLETED`                |

---

## 7. POST /recon/settlements/v3/chargebacks/{action_taken_by_type}/resolve

Full dispute resolution — approve or reject a dispute on behalf of a merchant, ops, or acquirer.

### Path Parameters

| Parameter              | Type   | Required | Description                                            |
| ---------------------- | ------ | -------- | ------------------------------------------------------ |
| `action_taken_by_type` | String | ✅       | `merchant_action` \| `ops_action` \| `acquirer_action` |

### Actor → Action Mapping

| Actor    | `action_taken_by_type` | `action_type` | Stored as                    |
| -------- | ---------------------- | ------------- | ---------------------------- |
| Merchant | `merchant_action`      | `ACCEPTED`    | `merchant_action = ACCEPTED` |
| Merchant | `merchant_action`      | `REJECTED`    | `merchant_action = REJECTED` |
| Ops      | `ops_action`           | `APPROVED`    | `ops_action = APPROVED`      |
| Ops      | `ops_action`           | `REVERTED`    | `ops_action = REVERTED`      |

### Request

**Content-Type:** `multipart/form-data`

| Field             | Type     | Required | Description                                                      |
| ----------------- | -------- | -------- | ---------------------------------------------------------------- |
| `dispute_id`      | String   | ✅       | The dispute's `txn_identifier`.                                  |
| `action_type`     | String   | ✅       | Must match the actor — see mapping above.                        |
| `remarks`         | String   | ✅       | Free-text resolution note.                                       |
| `files`           | File[]   | ❌       | Evidence files (multipart, multiple allowed).                    |
| `links`           | String[] | ❌       | Evidence URLs (multipart text fields, multiple allowed).         |
| `amount_accepted` | Decimal  | ❌       | Not used for full resolve — use the `/partial` endpoint instead. |
| `merchant_id`     | String   | ❌       | Required when calling as Tenant context on behalf of a merchant. |

### Response

**200 OK**

```json
{
  "status": true,
  "message": "Dispute resolved successfully",
  "dispute_id": "YJPe76778d523f040059534b287d7a85492",
  "action_type": "ACCEPTED",
  "action_taken_by": "merchant_action"
}
```

### Errors

| HTTP Status                 | Condition                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------ |
| `400 Bad Request`           | `action_type` doesn't match `action_taken_by_type` (e.g. `APPROVED` sent for `merchant_action`). |
| `400 Bad Request`           | Merchant context attempting to perform ops action or vice versa.                                 |
| `401 Unauthorized`          | Missing or invalid auth token.                                                                   |
| `500 Internal Server Error` | DB update failure or dispute not found.                                                          |

### Example

```bash
# Merchant accepting a dispute
curl -X POST "https://<host>/recon/settlements/v3/chargebacks/merchant_action/resolve" \
  -H "Authorization: Bearer <token>" \
  -F "dispute_id=YJPe76778d523f040059534b287d7a85492" \
  -F "action_type=ACCEPTED" \
  -F "remarks=Verified transaction — accepting chargeback"

# Ops approving a dispute
curl -X POST "https://<host>/recon/settlements/v3/chargebacks/ops_action/resolve" \
  -H "Authorization: Bearer <token>" \
  -F "dispute_id=YJPe76778d523f040059534b287d7a85492" \
  -F "action_type=APPROVED" \
  -F "remarks=Evidence reviewed — approved"
```

---

## 8. POST /recon/settlements/v3/chargebacks/{action_taken_by_type}/resolve/partial

Partial dispute resolution — merchant accepts the dispute but for an amount **less than** the original `txn_amount`.

### Path Parameters

| Parameter              | Type   | Required | Description                                       |
| ---------------------- | ------ | -------- | ------------------------------------------------- |
| `action_taken_by_type` | String | ✅       | Typically `merchant_action` for partial resolves. |

### Request

**Content-Type:** `multipart/form-data`

Same fields as the full resolve endpoint, with the following additional constraint:

| Field             | Type     | Required | Description                                 |
| ----------------- | -------- | -------- | ------------------------------------------- |
| `dispute_id`      | String   | ✅       |                                             |
| `action_type`     | String   | ✅       | `ACCEPTED` \| `REJECTED`                    |
| `remarks`         | String   | ✅       |                                             |
| `amount_accepted` | Decimal  | ✅       | **Must be set and less than `txn_amount`.** |
| `files`           | File[]   | ❌       | Evidence files.                             |
| `links`           | String[] | ❌       | Evidence URLs.                              |
| `merchant_id`     | String   | ❌       | Required for Tenant context.                |

### Response

**200 OK** — same shape as full resolve.

### Errors

| HTTP Status                 | Condition                                              |
| --------------------------- | ------------------------------------------------------ |
| `400 Bad Request`           | `amount_accepted` is missing, zero, or ≥ `txn_amount`. |
| `400 Bad Request`           | `action_type` / `action_taken_by_type` mismatch.       |
| `401 Unauthorized`          | Missing or invalid auth token.                         |
| `500 Internal Server Error` | DB update failure or dispute not found.                |

### Example

```bash
curl -X POST "https://<host>/recon/settlements/v3/chargebacks/merchant_action/resolve/partial" \
  -H "Authorization: Bearer <token>" \
  -F "dispute_id=YJPe76778d523f040059534b287d7a85492" \
  -F "action_type=ACCEPTED" \
  -F "amount_accepted=750.00" \
  -F "remarks=Partial refund agreed — 750 of 1500"
```

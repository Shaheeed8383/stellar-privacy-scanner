export default {
  "withdrawal": {
    "flow": "withdrawal",
    "records": 3,
    "flagged": 2,
    "findings": [
      {
        "event": 2,
        "name": "Test value · bank_account_number",
        "fix": "Remove this test field from the outgoing record.",
        "path": "$.properties.details",
        "kind": "Exact match",
        "encoding": "plain",
        "destination": "Unclassified host",
        "guidance": {
          "why": "A bank identifier can link an account to a withdrawal.",
          "change": "Keep bank details in the required payment request. Build analytics from the event name and status only.",
          "verify": "Run another mock withdrawal and check both analytics and logs for the bank marker."
        }
      },
      {
        "event": 3,
        "name": "Test value · memo",
        "fix": "Remove this test field from the outgoing record.",
        "path": "$.payload",
        "kind": "Exact match",
        "encoding": "base64",
        "destination": "Unclassified host",
        "guidance": {
          "why": "A memo can contain an invoice number or customer reference.",
          "change": "Keep any required routing memo on the payment. Exclude it from event properties and diagnostic logs.",
          "verify": "Retry with a synthetic memo. Confirm the payment receives it and analytics does not."
        }
      }
    ],
    "after": {
      "findings": 0,
      "removedFields": 4
    },
    "nextSteps": [
      "Start with record 2. Confirm which service actually needs this field.",
      "Keep bank details in the required payment request. Build analytics from the event name and status only.",
      "Repeat the same test and scan a fresh export. Check that the expected events still arrive."
    ]
  },
  "onboarding": {
    "flow": "onboarding",
    "records": 3,
    "flagged": 2,
    "findings": [
      {
        "event": 2,
        "name": "Test value · email_address",
        "fix": "Remove this test field from the outgoing record.",
        "path": "$.properties.details",
        "kind": "Exact match",
        "encoding": "plain",
        "destination": "Unclassified host",
        "guidance": {
          "why": "A name, email or ID can identify the person behind a payment.",
          "change": "Send only a completion event. Exclude contact fields and customer profiles from analytics and logs.",
          "verify": "Repeat with a different fictional customer and check the event does not identify them."
        }
      },
      {
        "event": 2,
        "name": "Customer identifier",
        "fix": "Omit direct identifiers and email addresses.",
        "path": "$.properties.details",
        "kind": "Pattern",
        "encoding": "",
        "destination": "Unclassified host",
        "guidance": {
          "why": "A name, email or ID can identify the person behind a payment.",
          "change": "Send only a completion event. Exclude contact fields and customer profiles from analytics and logs.",
          "verify": "Repeat with a different fictional customer and check the event does not identify them."
        }
      },
      {
        "event": 3,
        "name": "Test value · given_name",
        "fix": "Remove this test field from the outgoing record.",
        "path": "$.payload",
        "kind": "Exact match",
        "encoding": "base64",
        "destination": "Unclassified host",
        "guidance": {
          "why": "A name, email or ID can identify the person behind a payment.",
          "change": "Send only a completion event. Exclude contact fields and customer profiles from analytics and logs.",
          "verify": "Repeat with a different fictional customer and check the event does not identify them."
        }
      }
    ],
    "after": {
      "findings": 0,
      "removedFields": 4
    },
    "nextSteps": [
      "Start with record 2. Confirm which service actually needs this field.",
      "Send only a completion event. Exclude contact fields and customer profiles from analytics and logs.",
      "Repeat the same test and scan a fresh export. Check that the expected events still arrive."
    ]
  },
  "transfer": {
    "flow": "transfer",
    "records": 3,
    "flagged": 2,
    "findings": [
      {
        "event": 2,
        "name": "Test value · memo",
        "fix": "Remove this test field from the outgoing record.",
        "path": "$.properties.details",
        "kind": "Exact match",
        "encoding": "plain",
        "destination": "Unclassified host",
        "guidance": {
          "why": "A memo can contain an invoice number or customer reference.",
          "change": "Keep any required routing memo on the payment. Exclude it from event properties and diagnostic logs.",
          "verify": "Retry with a synthetic memo. Confirm the payment receives it and analytics does not."
        }
      },
      {
        "event": 3,
        "name": "Test value · bank_account_number",
        "fix": "Remove this test field from the outgoing record.",
        "path": "$.payload",
        "kind": "Exact match",
        "encoding": "base64",
        "destination": "Unclassified host",
        "guidance": {
          "why": "A bank identifier can link an account to a withdrawal.",
          "change": "Keep bank details in the required payment request. Build analytics from the event name and status only.",
          "verify": "Run another mock withdrawal and check both analytics and logs for the bank marker."
        }
      }
    ],
    "after": {
      "findings": 0,
      "removedFields": 4
    },
    "nextSteps": [
      "Start with record 2. Confirm which service actually needs this field.",
      "Keep any required routing memo on the payment. Exclude it from event properties and diagnostic logs.",
      "Repeat the same test and scan a fresh export. Check that the expected events still arrive."
    ]
  }
};

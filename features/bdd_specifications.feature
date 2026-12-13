

@ui @core @intake @FR-01
Feature: Multi-Channel Intelligent Ingestion and OCR Classification
  As an Intake Operator
  I want the system to unpack, classify, and OCR incoming submissions with field-level confidence indicators
  So that I can verify low-confidence records without retyping paper declarations into the system

  Background:
    Given the Intake Operator is authenticated with role "Intake Operator (SR-01)"
    And the operator navigates to the "Claims Operations Dashboard & Triage" screen

  @ui @happy-path
  Scenario: Successfully triage incoming PDF with high confidence extraction
    Given an incoming claim submission "DOC-2024-001" exists in the intake inbox
    And all extracted metadata fields have confidence scores greater than or equal to 0.85
    When the operator selects "DOC-2024-001" from the Triage queue
    Then the system displays the extracted claimant details, accident date, injury type, club, and IBAN
    And the OCR extraction confidence indicators display green "High Confidence" status
    And the operator can confirm registration with a single click action

  @ui @validation
  Scenario: Flag low-confidence OCR extraction and prompt manual verification
    Given an incoming handwritten medical attestation "DOC-2024-002" contains ambiguous text
    And the extracted IBAN field has a confidence score of 0.58 below the threshold of 0.80
    When the operator opens "DOC-2024-002" for review in the triage panel
    Then the IBAN field is highlighted with an amber warning badge "Verification Required"
    And the "Confirm Registration" action button is disabled until the operator edits or validates the field
    When the operator updates the IBAN to "BE68539007547034" and clicks "Verify Field"
    Then the warning badge transitions to "Manually Verified"
    And the "Confirm Registration" action button becomes enabled

  @ui @validation @fraud
  Scenario: Detect font anomalies and suspected document tampering
    Given an incoming PDF certificate "DOC-2024-003" displays inconsistent embedded fonts in the medical diagnosis block
    When the automated ingestion classifier runs tamper analysis
    Then the document is tagged with "Suspected Tampering / Font Mismatch"
    And the item is placed into the Manager escalation drawer with an urgent review banner

  @responsive @accessibility
  Scenario: Responsive triage view rendering across tablet and desktop
    When the operator accesses the "Claims Operations Dashboard & Triage" on a viewport width of 768px
    Then the triage queue columns collapse into a vertical summary card layout
    And all status badges and action targets maintain minimum touch targets of 44 by 44 pixels
    And keyboard navigation tab orders cycle through unassigned triage items sequentially

#------------------------------------------------------------------------

@ui @registration @coverage @FR-02
Feature: Automated Cover Validation, Duplicate Detection, and Registration
  As a Claims Handler
  I want the system to match federation policies and detect duplicate or relapse claims
  So that claims are registered with accurate initial reserves and proper financial holds

  Background:
    Given the Claims Handler is logged in with active permissions
    And is viewing the "Unified Claim Timeline & Dossier" screen

  @ui @happy-path
  Scenario: Standard claim registration with automated baseline reserve allocation
    Given a verified intake request for victim "Lucas Moreau", DOB "12/04/2002", club "RFC Liege"
    And the accident date is within active policy coverage dates
    And the club membership fee and policy premium are fully paid
    When the claim registration sequence executes
    Then a unique claim reference number is assigned
    And the baseline reserve is set to "€1,200.00" based on the standard knee meniscus injury lookup
    And the Reserve Management widget displays balance "€1,200.00" with status "Active"

  @ui @validation
  Scenario: Match potential duplicate or relapse claim from historical records
    Given a new claim submission for claimant "Jean Dupont", DOB "23/08/1998"
    And an existing closed claim "CLM-BE-2023-889" exists with identical injury type "Right ACL Rupture"
    When the system performs cross-federation historical indexing
    Then a prominent warning modal "Potential Relapse Detected" is displayed on the dossier screen
    And the handler is presented with two explicit actions: "Reopen Prior Claim CLM-BE-2023-889" and "Register as Distinct New Claim"
    And the timeline logs the potential match audit record

  @ui @validation
  Scenario: Premium unpaid triggers automatic financial hold without blocking registration
    Given an incoming claim submission for policyholder "Club Basket Namur"
    And the federation policy records confirm that the policy premium is "Unpaid / Delinquent"
    When the handler completes claim creation
    Then the claim entity is created successfully in Insusoft
    And the Hold Status Banner displays "Financial Hold: Unpaid Federation Premium (BR-05)"
    And all settlement authorization actions are locked until the financial hold is released

#------------------------------------------------------------------------

@ui @calculation @inami @FR-03
Feature: INAMI Tariff Reimbursement Engine and Explanation Breakdown
  As a Claims Handler
  I want the engine to compute line-item reimbursements against INAMI scales and contract limits
  So that settlement statements are generated with transparent deduction codes

  Background:
    Given the Claims Handler opens claim "CLM-2024-1044"
    And navigates to the "Medical Expense Assessment & Reimbursement Breakdown" screen

  @ui @happy-path
  Scenario: Accurate calculation of doctor consultation with INAMI scale and mutuality share
    Given an invoice line item with INAMI code "101010" (General Practitioner Visit) with provider charge "€45.00"
    And the official INAMI tariff is "€32.00" and Mutuality reimbursement is "€26.00"
    When the reimbursement engine calculates the line item
    Then the covered patient contribution is calculated as "€6.00"
    And the excess fee above 150% INAMI cap is disallowed
    And the deduction code "RC-15: Supplement Exceeds Permitted 50% Tariff Limit" is attached to the line item

  @ui @validation
  Scenario: Deduct policy excess franchise once per accident claim
    Given the policy mandates a "€25.00" excess deductible per accident
    And this is the first expense statement submitted for claim "CLM-2024-1044"
    When the handler clicks "Recalculate Statement Décompte"
    Then the total eligible reimbursement has "€25.00" deducted under line item "Policy Deductible"
    And subsequent expense submissions under "CLM-2024-1044" display "€0.00" deductible applied with reason code "RC-01: Deductible Already Exhausted"

  @ui @validation
  Scenario: Override calculated line item with mandatory reason code
    Given an expense line item for "Physiotherapy Rehabilitation" is calculated as "€0.00" covered
    When the handler manually edits the payable amount to "€18.50"
    And attempts to save without entering an override justification
    Then a field validation error displays "Mandatory justification and supervisor code required for manual override"
    When the handler enters "Medical Director exceptional approval on specialized sport recovery" and selects reason "OV-MED-03"
    Then the override amount "€18.50" is accepted and tagged with an "Overridden by Handler" badge
    And the change is logged to the dossier audit timeline

#------------------------------------------------------------------------

@ui @accounting @security @FR-04
Feature: Maker-Checker Bank Account Verification and Fraud Prevention
  As an Accountant
  I want post-declaration IBAN updates and anomalies to mandate secondary maker-checker verification
  So that fraudulent and unverified disbursements are blocked before Isabel export

  Background:
    Given the Accountant is signed in with "Accountant (SR-05)" credentials
    And is on the "Accounting Payment Pre-Check & Bank Verification" screen

  @ui @validation @fraud
  Scenario: Post-declaration IBAN change triggers maker-checker hold
    Given claim "CLM-2024-2099" has an existing IBAN "BE30001234567890"
    And a new bank RIB is uploaded changing the disbursement IBAN to "BE89009876543210"
    When the payment pre-check is initiated for the weekly settlement batch
    Then the claimant entry shows an "IBAN Change Pending Dual-Verification" badge
    And the batch export to Isabel blocks "CLM-2024-2099" with reason "Maker-Checker Required (BR-30)"
    When a second handler reviews claimant signed RIB attestation and clicks "Approve IBAN Authenticity"
    Then the badge changes to "Verified"
    And the payment line item unlocks for final batch release

  @ui @validation
  Scenario: Single-account payout rule rejects attempt to split payment across accounts
    Given an adjudicator attempts to allocate "€300.00" to the victim IBAN and "€150.00" to a physiotherapist IBAN
    When the adjudicator clicks "Save Split Settlement"
    Then the form rejects the operation with error "Single-account payout rule violated: Payments must be disbursed to exactly one verified IBAN (BR-07)"
    And the settlement cannot be submitted to the accounting pre-check queue

#------------------------------------------------------------------------

@ui @approvals @governance @FR-05
Feature: Multi-Tier Settlement Authorization and Insusoft Sync
  As a Claims Approver / Manager
  I want payments over €1,500 and reserves above €7,000 to require explicit in-system sign-off
  So that high-exposure claims are audited before ledger synchronization

  Background:
    Given Claire Controller is logged in as "Claims Approver / Manager (SR-04)"
    And views the "Claims Operations Dashboard & Triage" screen

  @ui @happy-path
  Scenario: Standard settlement under €1,500 approved by handler without manager escalation
    Given a completed medical assessment for claim "CLM-2024-3011" totaling "€740.00"
    When the primary Claims Handler clicks "Approve & Generate Quittance"
    Then the settlement status transitions directly to "Ready for Payment Batch"
    And the transaction is synced with the Insusoft ledger without managerial approval stamp

  @ui @validation
  Scenario: Settlement exceeding €1,500 routes to Manager queue and blocks Insusoft dispatch
    Given a calculated settlement décompte for claim "CLM-2024-4022" totaling "€2,150.00"
    When the Claims Handler attempts to finalize the payment
    Then the UI displays notification "Settlement exceeds €1,500 threshold - routed to Manager Escalation"
    And the item appears in Claire Controller's Manager escalation drawer with badge "Approval Pending: €2,150.00"
    When Claire Controller reviews the line items and enters approval password with comment "Approved after orthopedist report verification"
    Then the quittance is stamped "Manager Approved" with timestamp and approver ID
    And the record is cleared for weekly Isabel export sync

#------------------------------------------------------------------------

@ui @communication @correspondence @FR-06
Feature: Rule-Based Dynamic Correspondence and Chasing Engine
  As a Claims Handler
  I want automated bilingual communications dispatched based on victim employment status and chasing timers
  So that claimants are updated without manual drafting delays

  Background:
    Given the Claims Handler opens the "Unified Claim Timeline & Dossier" screen
    And selects an active file "CLM-2024-5501"

  @ui @happy-path
  Scenario: Automated missing document chase at 14 days in claimant's registered language
    Given the claimant preferred language is configured as "Dutch (NL)"
    And claim "CLM-2024-5501" has been pending mutuality expense receipts for 14 days
    When the automated chasing rule executes at midnight
    Then an email is composed using template "CHASE_MUTUALITY_NL"
    And the footer contains the mandatory EU AI Act disclosure line: "Automated notification generated by Pulse Insurance Claims Engine"
    And the outbound message is logged in the chronological audit timeline with state "Delivered"

  @ui @happy-path
  Scenario: Generate context-aware recovery certificate for employed victim
    Given the victim employment status is marked as "Employed (Worker)"
    When the handler triggers the "Request Certificate of Recovery" action
    Then the preview displays the "Reprise du Travail / Werkhervatting" questionnaire template
    And all claimant personal and employer details are pre-filled
    When the handler clicks "Send to Claimant"
    Then the timeline appends the communication event and resets the 28-day chase timer

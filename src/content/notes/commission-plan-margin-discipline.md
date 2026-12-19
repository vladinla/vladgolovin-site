---
cluster: systems
articleType: answer
noteSlug: commission-plan-margin-discipline
seoTitle: "Sales commission plan design that protects the margin"
h1: "Commission plans that buy revenue you cannot keep"
description: "Most commission plan design advice rewards bookings. Tie payout to collected cash, margin, and payment terms so reps stop buying revenue you cannot keep."
summary: "A commission plan is a control system. If it pays on bookings, it will buy bookings. Here is how to wire payout to cash, margin, and payment terms."
answer: "The right commission structure pays for cash the company keeps, not revenue it books. Set the primary payout on collected revenue or gross profit, add margin and payment-term modifiers, and use accelerators only after cash lands. Base salary protects territory work. Review the plan quarterly, but change mid year only for structural errors, not quota discomfort."
factIds:
  - diy-retailer-turnaround
datePublished: "2026-12-19"
readingTime: 5
faqs:
  - q: "Should commission pay on revenue or gross profit?"
    a: "Gross profit when reps influence price and mix. Collected revenue is a reasonable simpler signal for low-margin, short-cycle products."
  - q: "How do you stop reps from discounting to close?"
    a: "Tie payout to gross profit and hold commission until payment lands. The rep who trades margin for a signature feels the check shrink."
  - q: "Can you change a commission plan mid-year?"
    a: "Only for structural errors like a modifier that pays on returns or a metric nobody can measure. Quota discomfort is not a structural error."
---

A regional DIY retailer once showed me its commission sheet with visible pride. Reps got paid the moment a purchase order cleared, regardless of whether the customer ever paid the invoice or returned half the pallet. The sales floor looked busy. The bank account did not.

## Why do commission plans keep buying revenue you cannot keep?

A commission plan is a control system, not a thank-you note. Whatever the plan pays for is what the sales floor will produce, usually with alarming efficiency. If the payout triggers on bookings, you get bookings; the invoice, the delivery, and the collection become somebody else's problem.

Most of the damage hides in plain sight. A rep discounts to close a quarter-end deal, the customer pays late, and the finance team spends two months cleaning up the receivables. The rep already cashed the commission check. Predictably, the behavior repeats every quarter.

The structural fix is straightforward: pay for the money the company keeps. [Salesforce's guide to sales compensation plans](https://www.salesforce.com/sales/incentive-compensation-management/sales-compensation-plans/?bc=OTH) makes the same point from the enterprise side: the plan reflects the behavior the business needs, not the easiest metric in the CRM. This is a [systems design problem](/notes/systems/) before it is a motivation problem.

## What should a commission plan actually pay on?

Start with the primary payout variable: collected revenue or gross profit. Collected revenue is the cleaner signal for short-cycle, low-margin products. Gross profit, once your sales team can influence price and mix, is stricter and more honest. Either one forces the rep to care about the deal's quality after the signature.

Base salary covers the territory work that never shows up on a closed-won report: discovery, follow-up, relationship maintenance, the unglamorous calls. Commission should not carry the whole compensation package, especially in enterprise or long-cycle sales. On [systems turnaround work](/work/systems/), this split is usually the first fight to settle.

[Salesforce's commission planning checklist](https://www.salesforce.com/blog/sales/5-keys-to-building-an-effective-commission-plan/?bc=OTH) is a useful reference for mechanics, though sequence matters more than the template. Decide what the company needs to protect first, then choose the variable that measures it. The margin leak from discounting usually starts exactly where the plan stops looking, which is a question of [discounting discipline inside the pricing model](/notes/pricing-strategy-segmentation-discipline/).

## How do margin and payment-term modifiers work?

Add two modifiers on top of the primary payout. A margin modifier trims or expands payout based on the gross margin of the deal. A payment-term modifier holds a portion of commission until cash lands, then releases it; if the customer pays late or never, the payout shrinks or disappears.

| Signal | What leadership sees | What is actually happening | Structural fix |
|---|---|---|---|
| Bookings spike at quarter end | Strong momentum | Discounts, late payers, returns | Pay on collected revenue |
| Rep pushes a single big logo | Heroic focus | Territory neglected | Base salary plus pipeline transparency |
| Margin erosion on renewals | Competitive pressure | Reps trading price for signature | Gross profit modifier |
| Cash collection slips | Finance is slow | No one owns the invoice after close | Payment-term payout hold |

The [Salesforce overview of commission mechanics](https://www.salesforce.com/sales/performance-management/sales-commission/?bc=OTH) underlines the same logic: commission is a performance tool, and the plan's shape decides which behaviors get reinforced. This table is the diagnostic version. If the first column keeps exciting leadership while the third column keeps embarrassing finance, the modifiers are doing nothing.

## What does a payout formula look like in practice?

<figure>
<svg viewBox="0 0 680 180" role="img" xmlns="http://www.w3.org/2000/svg">
<title>Commission payout sequencing</title>
<desc>Horizontal bars showing base salary, collected revenue, margin modifier, and payment-term hold.</desc>
<text x="24" y="28" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700" fill="#0B1221">Payout triggers that protect margin</text>
<text x="24" y="62" font-family="Inter, Arial, sans-serif" font-size="12" fill="#3B475C">Base salary</text>
<rect x="170" y="52" width="120" height="14" fill="#0B1221"/>
<text x="300" y="63" font-family="IBM Plex Mono, monospace" font-size="10" fill="#6B788E">territory floor</text>
<text x="24" y="92" font-family="Inter, Arial, sans-serif" font-size="12" fill="#3B475C">Collected revenue</text>
<rect x="170" y="82" width="280" height="14" fill="#2563EB"/>
<text x="460" y="93" font-family="IBM Plex Mono, monospace" font-size="10" fill="#6B788E">primary payout</text>
<text x="24" y="122" font-family="Inter, Arial, sans-serif" font-size="12" fill="#3B475C">Margin modifier</text>
<rect x="170" y="112" width="160" height="14" fill="#0B1221"/>
<text x="340" y="123" font-family="IBM Plex Mono, monospace" font-size="10" fill="#6B788E">trims or expands</text>
<text x="24" y="152" font-family="Inter, Arial, sans-serif" font-size="12" fill="#3B475C">Payment-term hold</text>
<rect x="170" y="142" width="220" height="14" fill="#2563EB"/>
<text x="400" y="153" font-family="IBM Plex Mono, monospace" font-size="10" fill="#6B788E">released when paid</text>
<text x="24" y="176" font-family="IBM Plex Mono, monospace" font-size="10" fill="#6B788E">Payout follows cash, not bookings.</text>
</svg>
<figcaption>Payout sequence: territory floor first, collected revenue as the primary driver, then modifiers that gate the final check.</figcaption>
</figure>

In practice, the formula can be simple: base salary plus a share of collected gross profit, multiplied by a margin factor, with a holdback released on payment. The exact thresholds should follow your own ground truth, not a template copied from a conference slide. Cash collection belongs inside the plan, not in a separate finance memo, which is why the [revenue governance cadence](/notes/pipeline-management-revenue-governance/) matters.

## Where do accelerators belong?

Accelerators belong after cash lands, not after the signature. A rep who beats quota on collected revenue deserves a bigger share. A rep who beats quota on shipments has created a collection problem, not a victory. Most sales incentive misalignment I have seen came from accelerators attached to the wrong event, which is [a system design problem](/notes/commercial-systems-beat-heroics/).

## When should you change the plan mid-year?

Review the plan quarterly. Change it mid-year only for structural errors, like a modifier that pays reps for returns or a metric that no one can measure. Quota discomfort is not a structural error; it is the point of having a quota. Rewriting the plan every time the pipeline softens trains the sales floor to wait for the next revision.

<div class="callout">
<strong>Diagnostic:</strong> If a rep can earn full commission while the customer never pays, the plan is buying receivables, not revenue. Audit the trigger event first, then the modifier stack. The fix is structural, not motivational.
</div>

None of this requires a consulting deck. It requires agreeing on one number the company actually keeps, then wiring the check to it. The sales floor will follow the money with impressive speed.

---
cluster: systems
articleType: standard
noteSlug: mql-sql-handoff-revenue-leak
seoTitle: "MQL vs SQL handoff: the quiet seam where revenue leaks"
h1: "Marketing passes clicks. Sales needs a buyer with a date."
description: "MQL to SQL handoffs break when scoring pays for content clicks. Here is the buyer-signal test and the single pipeline SLA that fixes the seam."
summary: "MQL scoring rewards reading behavior, so sales inherits curious readers. A handoff works when intent, authority and a dated next step are present before the score fires."
answer: "MQL to SQL handoffs collapse because the score measures content consumption, not commercial readiness. Buyers who download a checklist get routed to a rep who calls them about a purchase they never signaled. The fix is structural: replace click scoring with two or three buyer signals (named problem, authority, dated next step) and make sales own the acceptance test."
factIds:
  - powering-leadership
  - workshops-enablement
datePublished: "2026-12-16"
readingTime: 5
faqs:
  - q: "What is the difference between an MQL and an SQL?"
    a: "An MQL is a marketing qualified lead, meaning the contact matched a profile and showed interest through content. An SQL is a sales qualified lead, meaning a human confirmed the buyer has a named problem, the authority to act, and a next step with a date. The difference is between a score and a judgment."
  - q: "What is a good MQL to SQL ratio?"
    a: "Treat the ceiling first. [Salesforce marketing guidance](https://www.salesforce.com/ap/marketing/customer-journey/?bc=OTH) puts handoffs at fewer than 10 percent of all possible leads, because anything above that burns rep hours converting dead ends. The exact ratio comes from your own acceptance test, not from a benchmark table. Publish it and share movement in it with both teams."
  - q: "How do you convert an MQL to SQL without losing the deal?"
    a: "Prequalify before you overinvest, and make the handoff carry a reason to call. The rep needs the named problem, the role of the person who raised it, and the dated next step. Without those three, the lead is not an SQL, and calling it one only creates the reputation of being pushy."
---

A lead scores 42. One checklist download, four email opens, eleven minutes on a webinar tab, and the scoring model decides this person is ready for a conversation. The rep calls Tuesday morning and nobody answers.

Marketing says sales dropped the ball. Sales says marketing sent a student with a library card.

Both teams are describing the same event from opposite sides of a seam neither of them built. The score was assembled from what marketing could observe cheaply: clicks, opens, minutes on a tab. None of that predicts whether someone has a problem with a deadline, a budget attached to it, and the standing to sign.

Here is what the argument looks like when you write it down side by side:

| Signal | What Leadership Sees | What Is Actually Happening | Structural Fix |
|---|---|---|---|
| MQL score crosses threshold | Marketing hit its number, sales says the leads are junk | Score built from page views and asset downloads, weighted the same for a student and a CFO | Weight only named problem, authority, and a dated next step. Cap handoffs under 10 percent of captured leads, per [Salesforce guidance](https://www.salesforce.com/ap/marketing/customer-journey/?bc=OTH) |
| Speed-to-lead under five minutes | Fast follow-up means a healthy process | Rep calls within minutes about a purchase the buyer never raised. Buyer goes quiet and both teams blame the CRM | Prequalify before overinvesting. The handoff carries a reason to call, not a record |
| Handoff rejected | Sales and marketing are fighting again | No acceptance test exists in writing, so every rejection is a private opinion | One acceptance test owned by sales, one mandatory rejection code, reviewed weekly |
| Lead recycled to marketing | The nurture engine will recover it | Rejected MQLs return with no disqualification data, so the same lead re-enters at the same score | Disqualification field is mandatory. Marketing owns the nurture path that starts from it |

## Why do MQL to SQL handoffs collapse between marketing and sales?

The quarterly meeting is almost always the same shape. Marketing presents a number, sales presents a complaint, and somebody proposes a shared definition of a qualified lead. Six weeks later the definition exists in a deck and nothing has moved, because the meeting treated a design problem as a relationship problem.

[Salesforce's breakdown of the MQL versus SQL distinction](https://www.salesforce.com/blog/sales/mql-vs-sql/?bc=OTH) puts the stakes plainly: the handoff is where the race heats up, and leads handled poorly at that seam slip through. Their [marketing guidance](https://www.salesforce.com/ap/marketing/customer-journey/?bc=OTH) sets a ceiling too, fewer than 10 percent of all possible leads should ever reach a rep. Most teams run the other direction and call it being responsive.

For nine years I ran sales and marketing effectiveness as one seat across the US, Japan, and CIS. The same pattern showed up in every market with a local accent. Marketing optimized what it could measure from outside the building: page views, opens, downloads, webinar attendance.

Sales measured what it learned on the phone. Did the person have a problem with a deadline and a budget attached? The two functions were grading different exams and arguing about the curve.

Predictably, that argument gets blamed on the people. A marketing director who has spent years building a scoring model is not being difficult when she defends it. She is protecting the metric she is paid on, which is volume. [Where the acceptance test actually sits](/notes/sales-marketing-alignment-ownership/) is the more useful question, because whoever owns the test owns the definition.

The score was never designed to predict revenue. It was designed to sort a list, and it does that well. The defect sits on the other side of the seam, where nobody wrote an acceptance test, so every rejection becomes a private opinion instead of a record.

<div class="callout">
  <p>An MQL is a score. An SQL is a judgment. Companies keep hiring alignment consultants for a problem that lives in the scoring formula. If nobody wrote down what sales is allowed to reject, the argument will run on schedule every quarter, politely, in a shared channel.</p>
</div>

That ceiling is worth treating as a guardrail rather than a target. Hand over a large share of captured leads and the handoff stops being a pipeline. It becomes a firehose pointed at a rep's calendar, and [commission plans that reward volume](/notes/commission-plan-margin-discipline/) keep the hose open.

## Which buyer signals should trigger a sales handoff?

Compress the decision to three variables and everything else becomes a footnote. Does the person have a named problem? Do they have the authority to move money, or the standing to bring in someone who does? Is there a next step with a date attached?

None of this needs a better CRM. It needs a refusal to call a page view evidence.

What does not count: eleven minutes on a webinar tab, four newsletter opens, a gated whitepaper about industry trends, a conference badge scan, a checklist download. Those are curiosity receipts. [Gated assets reliably produce curious readers](/notes/demand-generation-lead-capture-verdict/), because the price of entry is an email address and nothing more.

What counts is easier to spot than teams expect. The buyer names the problem in their own words. They tell you what role the requester holds, or they are the requester. They ask for price, scope, timeline, or a look at the implementation.

Then there is the giveaway nobody scores: a board meeting, a renewal date, a budget cycle, or a deadline that exists whether or not you show up.

The third gate is the one scoring models ignore. A dated next step costs the buyer something. A link to a customer story is free to accept. A Thursday call with the operations lead on the line is a different commitment, and it only happens when something real is moving.

<figure>
<svg viewBox="0 0 680 180" width="680" height="180" role="img" aria-labelledby="handoff-seam-title" xmlns="http://www.w3.org/2000/svg">
<title id="handoff-seam-title">Captured leads versus leads a sales team can actually accept</title>
<rect x="0" y="0" width="680" height="180" fill="#F7F9FC"/>
<text x="24" y="32" font-family="IBM Plex Mono, monospace" font-size="11" fill="#6B788E" letter-spacing="0.8">CAPTURED LEADS</text>
<rect x="24" y="46" width="300" height="26" rx="4" fill="#D9E2F2"/>
<text x="36" y="63" font-family="IBM Plex Mono, monospace" font-size="10" fill="#2E3A4E">all captured leads, scored by clicks</text>
<text x="24" y="100" font-family="IBM Plex Mono, monospace" font-size="11" fill="#6B788E" letter-spacing="0.8">SALES-ACCEPTED LEADS</text>
<rect x="24" y="114" width="120" height="26" rx="4" fill="#9DB7E8"/>
<text x="36" y="131" font-family="IBM Plex Mono, monospace" font-size="10" fill="#1B2A41">dated next step</text>
<path d="M340 59 L420 59 L420 127 L500 127" fill="none" stroke="#6B788E" stroke-width="2" stroke-dasharray="4 4"/>
<circle cx="340" cy="59" r="4" fill="#6B788E"/>
<circle cx="500" cy="127" r="4" fill="#6B788E"/>
<text x="520" y="70" font-family="IBM Plex Mono, monospace" font-size="10" fill="#6B788E">handoff seam</text>
<text x="520" y="86" font-family="IBM Plex Mono, monospace" font-size="10" fill="#6B788E">acceptance test here</text>
</svg>
<figcaption>Captured leads are not the same as leads a sales team can accept. The handoff seam needs an acceptance test before the score fires.</figcaption>
</figure>

For the broader pattern, read the [systems field notes on handoff design](/notes/systems/). When you want the seam rebuilt inside your own pipeline, [scope a handoff ownership rebuild](/work/systems/).

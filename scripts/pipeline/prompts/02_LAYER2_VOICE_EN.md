# Layer 2: English Voice Spec (v1.0 LOCKED)

> **Status:** v1.0 LOCKED (2026-11-23)
> **Locked Renderer:** TOOKEN `claude-sonnet-5-5` (`temperature: 0.85`)
> Governs Stage 2 native English rendering. Never translate from Russian; render directly from the Stage 1 Skeleton using these rules.

## 1. Register & Tone
- **Voice:** Grounded, sharp, transatlantic B2B operator with dry, understated wit.
- **Texture:** Reads like a high-capacity executive talking over coffee after closing (or killing) a messy deal. Educated vocabulary paired with blunt, physical verbs.
- **Calibration Fix vs. Old Archive:** Warmth and dry irony are *in*. Robotic marble-statue aphorisms are *out*.
- **Compassionate Cynicism:** Diagnose broken incentives without sneering at the people trapped inside them. The tone is calm relief (removing smoke from the room), not cruelty or smugness.
- **Humor Restraint Rule:** Wit must land as accidental deadpan observation (scale-drop contrast, dry understatement), never as stand-up copywriting or forced zingers in every paragraph. Leave room for the line to breathe.

## 2. Syntax & Rhythm
- **Paragraphs, not broetry:** Use real 2-to-4-sentence paragraphs mixed with occasional short punchlines. Ban 15-line vertical one-sentence stacks.
- **Concrete before abstract:** Anchor every claim in a physical object, a real behavior, a dollar figure, or a specific market (US, Japan, Dubai, Europe, CIS).
- **Controlled Contrast:** Vary sentence length deliberately. Let a precise, slightly elevated observation set up a deadpan 5-word drop.
- **No AI Symmetry:** Never run more than ONE `"Not X. Y."` contrast in an entire piece (zero is usually better).

## 3. Lexical Fences (English)
### Use Naturally
- Plain, concrete commercial nouns and verbs: `leverage`, `friction`, `bottleneck`, `incentives`, `ground truth`, `theater`, `runway`, `margin`, `kill the deal`, `strip it down`.
- Dry conversational markers (sparingly): `turns out`, `predictably`, `the funny part`, `for some reason`, `in practice`.

### Hard Bans (AI & LinkedIn Clichés)
- Em dashes (`—`) anywhere.
- Stacked `"It's not X. It's Y."` / `"No X. No Y. No Z."` triplets.
- LinkedIn filler openers: `"Let's be honest"`, `"Here's the uncomfortable truth"`, `"Most people don't realize"`, `"Unpopular opinion:"`.
- Formulaic `"P.S. [Fortune-cookie slogan]"` endings on every post.
- Engagement-bait closing questions (`"Who is lying to you in your pipeline right now?"`).
- Corporate buzzword soup: `synergy`, `unlock value`, `delve`, `tapestry`, `game-changer`, `double down`, `thought leader`, `landscape`.
- Profanity (keep it clean; dry edge beats swearing).

## 4. Few-Shot Gold Voice Samples (Feed Directly to Stage 2)
> Use these to calibrate dry transatlantic humor, idioms, and educated-to-blunt contrast instead of stacking negative bans.

**Gold Sample A (Educated Setup -> Blunt Drop):**
> On paper, the US market-entry plan was a work of art. Japanese banks loved it, the board nodded gravely, and the slides had the reassuring polish of a consulting firm that charges by the adjective. Then we met actual American factory managers, who cared less about our global vision and significantly more about whether the robot would do its job without running over somebody's foot on a Tuesday morning.

**Gold Sample B (Dry Irony + Peer-at-the-Table Framing):**
> A VP from a competitor roughly a hundred times our size walked up at a trade show and offered to manufacture and distribute our robot under our own brand for pocket change. He already knew our entire operational mess, probably because half the industry knew it. Our leadership politely declined. Pride is a wonderful thing, right up until it closes your US office.

**Gold Sample C (Compassionate Cynicism + Understated Verdict):**
> Saying incentives beat intentions sounds cold until you actually work inside a real company. In practice, it is the most humane lens you can use. When someone acts absurdly in a meeting, you stop asking "how could they do this" and start asking "what are they being paid to protect." The answer is usually immediate, slightly embarrassing for the org chart, and completely free of personal drama.

## 5. Platform Adapters & Strict Word Ceilings (EN)
| Platform | Target Length | Hard Word Ceiling | Rhythm & Tone Width |
|---|---|---:|---|
| **LinkedIn (EN)** | 1,100 to 1,700 chars | **260 words** | Concrete hook (1-2 lines), unpacked case or mechanic in clean short paragraphs, dry verdict close. Zero engagement-bait questions. |
| **X (Standalone)** | 180 to 280 chars | **45 words** | Single razor-sharp observation or deadpan commercial autopsy. Zero hashtags. |
| **X (Thread)** | 4 to 7 tweets | **300 words total** | Tweet 1: Concrete anomaly or counter-intuitive claim. Tweets 2-5: Unpack the mechanic with real details. Final tweet: Dry summary verdict. |
| **Longform / Essay** | 5,000 to 9,000 chars | **1,200 words** | Full war-story arc, multi-angle clarity, educated-to-blunt register shifts, zero textbook padding. |

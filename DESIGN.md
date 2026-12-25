# DEAD STOCK: design (full of spoilers)

A one-case detective game played in the browser with real SQL. 40-60 minutes. One HTML file, offline.

> **The database shows what was recorded. The papers show what was true.**

## 1. Premise
March 1999, a small cold country that uses crowns. You are the new clerk at the **Bureau of Dead Companies**. When a company dies, the Bureau reads what is left and fills in **Form 9, Certificate of Death (Company)**: cause of death, and who did it.
Your first body: **Halvet & Sorn, lamp makers, Vennby**. The store burned on 30 November 1998. The bookkeeper, Irma Dolk, vanished the same day. Everybody knows she did it.

You have the firm's office computer and a box of papers. Post arrives by **pneumatic tube**.

## 2. The heart of it
- **Irma Dolk's voice is in the machine.** She wrote the database program, so every error message, help page and prompt is hers: patient, dry, kind, allergic to waste. The player befriends her through error messages while the evidence turns against her. When the form asks for her name, it should hurt.
- **The official story is the naive query.** Joining `orders.desk` to `staff` names Dolk, because `staff` only knows who sits where *now*. That is what the police did. The game lets you sign it. The credits roll. Then the tube thumps in the dark.
- **Humour is deadpan and human**, never wacky. People are funny because they are serious about small things.
- **Never punish.** Wrong answers get a specific, funny, useful reply. Nothing is lost, nothing is timed.

## 3. People
| Desk now | Name | Initials | Role | Voice |
|---|---|---|---|---|
| A | Viktor Halvet | VH | Partner, designs lamps | Dreamy, generous, ill. In hospital from 10 Nov |
| B | Pauli Sorn | PS | Partner, sells lamps | Loud, vague about money, secretly plays the accordion |
| C | **Irma Dolk** | ID | Bookkeeper since 1987 | Exact, dry, warm underneath |
| D | Remi Kask | RK | Storekeeper | Believes what he is told |
| E | Olle Tamm | OT | Gate and weighbridge | Few words. Writes down numbers. Nobody asks him |
| F | **Casimir Halvet** | CH | Office manager since 2 Feb 1998, Viktor's nephew | Cheerful management talk. "Change is a gift." |
Also: **Director**, Olle's dog, who likes riding in the lorry. **Aldo Brik**, night watchman.
Bureau: **Mrs Agda Moll**, your supervisor, short sentences, no visible feelings, tea. **Benno**, archive, basement, lonely, warm, tells you too much; he is the hint system. **Casimir** also writes to you in 1999: he donated the box, "tidied it", and is so happy to help.

## 4. What happened
1. Casimir registers a supplier that does not exist, Nordwald Timber, with his own second bank account (7731-905). Later he registers it again as "Nord-Wald Timber".
2. Five times in 1998 he orders walnut boards from it at desk C, drives the lorry round the block (a payment needs a weighbridge slip) and marks the goods received. The lorry comes back carrying nothing, or only Director.
3. He files one honest expense claim, 22 July, and by habit gives the wrong account: 7731-905.
4. Dolk notices the walnut has no index card, because she only files what is true. She asks about it.
5. Viktor, bored in hospital, announces a full stock count for Tuesday 1 December.
6. Friday 20 Nov: Casimir announces that from **Monday 23 November desks C and F change places**. Dolk gets the window she had asked for for eleven years. Now every walnut order points at her.
7. 30 Nov: Dolk understands, writes everything down, files it under a card only an honest reader can find, and takes the 16:30 to her sister in Orsa. At 20:40 Casimir burns the store with his uncle's key, which he was given "to water the plants".
8. The insurer pays 84,000 crowns. The firm dies anyway.

## 5. Papers versus records (proof table)
| Fact | In the database | On paper |
|---|---|---|
| Walnut never came | weighbridge: in minus out = 28, 0, 29, 30, 31 kg | dog licence: Director, 31 kg |
| Who sat at C | `index_cards` (from the floppy): desk C cards end CH until 20 Nov, ID after 23 Nov | memo on the back of the stock-count notice |
| 14 Nov, 14:20 | order placed from desk C | Orsa church register: Dolk there all day |
| Whose money | expense claim 22 Jul paid to 7731-905, Nordwald's account | |
| Who had a key | | lock shrieks: only Viktor's old key (locksmith). Hospital: key handed to nephew 12 Nov |
Also true and innocent: Sorn lied about 14 November (accordion competition, third place); two suppliers entered twice by a tired clerk; Murray & Pike of Leith weigh in pounds; some orders came in two trips; the scale froze 3-6 February; one crate was dropped, loudly.

## 6. Database (SQLite, deterministic)
Dates are ISO text. Covers 2 Jan 1997 to 30 Nov 1998. All names lower case.

```
staff(desk, name, role, started_on, monthly_pay, bank_account)            6 rows, as things stood on 30 Nov 1998
suppliers(supplier_id, name, town, bank_account, first_used)              about 40
orders(order_no, ordered_on, ordered_at, desk, supplier_id, item, pieces, unit_weight, unit_price, carrier)   about 640; carrier 'lorry' or 'post'
weighbridge(slip_no, weighed_on, order_no, kg_in, kg_out, remark)         one per lorry trip, about 260
payments(payment_no, paid_on, order_no, supplier_id, crowns)              about 650
expenses(claim_no, claimed_on, desk, what, crowns, paid_to)               about 300
index_cards(card, order_no, filed_on)                                     appears with the floppy; every order except the five walnut ones
```
`kg_in` is the lorry arriving, `kg_out` the same lorry after unloading (always near 3,100). `crowns = pieces * unit_price`.
Card format: `BR-07-RK`: goods, weight of one piece as Dolk weighed it (two digits, rounded, never below 01 because everything that exists weighs something; no other goods may start with WA), initials of the person. "Desks move. People don't."

**The five** (unit_weight 40, unit_price 840, carrier lorry, desk C):
| order_no | ordered | time | supplier | pieces | crowns | weighed | in / out | remark |
|---|---|---|---|---|---|---|---|---|
| 8114 | 1998-03-17 | 12:40 | 41 Nordwald Timber | 20 | 16,800 | 1998-03-19 | 3128 / 3100 | Director on board. |
| 8171 | 1998-05-12 | 12:35 | 41 | 35 | 29,400 | 1998-05-14 | 3100 / 3100 | Quick trip. |
| 8236 | 1998-07-14 | 12:50 | 41 | 50 | 42,000 | 1998-07-16 | 3129 / 3100 | Director on board. |
| 8309 | 1998-09-22 | 12:45 | 57 Nord-Wald Timber | 70 | 58,800 | 1998-09-24 | 3130 / 3100 | Director on board. Pleased with himself. |
| 8377 | 1998-11-14 | 14:20 | 57 | 100 | 84,000 | 1998-11-16 | 3131 / 3100 | Director on board. |
Total 231,000. Both suppliers use account 7731-905.

**Honest mess, must exist:** Lindqvist Glass / Lindqist Glass (same account, two ids); one payment made twice and refunded (negative row) in 1997; Murray & Pike, Leith, 6 orders whose unit_weight is in pounds (net is 45% of the book); 4 orders in two trips (two slips each); 2 lorry orders of 3-6 Feb 1998 with no slip; one order short by two crates, remark "Two crates dropped. Loudly."; Director on about 25 other slips, adding his weight to kg_in (27 kg in Jan 1997 rising to 31 in Nov 1998).
**Everyday life, must exist:** Dolk (desk F to 20 Nov 1998, then C) orders "Peppermint tea" every month, last one 1998-11-27 from desk C; Casimir (desk C from 2 Feb 1998, F from 23 Nov) orders motivational posters, flip charts, sticky notes, a cappuccino machine; Tamm orders dog biscuits; Sorn's expenses include accordion reeds, a wide leather strap, "sheet music (client gift)"; some expenses are honestly paid straight to a supplier's account (Harbour Cafe). Desk C is empty before 2 Feb 1998.
**Expense 22 Jul 1998:** desk C, "Seminar: The Paperless Office", 640 crowns, paid_to 7731-905.

## 7. The boxes on Form 9
| # | Question | Exhibit | SQL idea |
|---|---|---|---|
| 1 | What did the insurer pay for? | result isolating order 8377 | WHERE |
| 2 | Did it arrive? | result showing both weights, or the 31 kg, for 8377 | JOIN |
| 3 | What weighs thirty-one kilos? | paper: dog licence | LIKE, by curiosity |
| 4 | Was that the only time? | exactly the five orders | GROUP BY, HAVING, SUM |
| 5 | How much did it cost? | 231,000 | SUM over a join |
| 6 | Who ordered it? | the five, or desk C, with a name | JOIN staff: says Dolk |
| - | *Sign the form.* False ending, credits, thump. | | |
| 7 | Where was Miss Dolk on 14 November? | paper: Orsa register | |
| 8 | Who sat at desk C? | two slots: paper (memo) and books (cards query) | date + substr |
| 9 | Whose pocket? | expense 22 Jul matched to Nordwald | join on something that is not a key |
| 10 | Who let himself in? | paper: hospital letter | |
| 11 | Miss Dolk's own card | type WA-00-CH, then the total | |
| - | *Sign again.* Real ending. | | |
Any query that returns the right rows counts. Never compare the text of the query.

## 8. Look
Late-1990s northern office at night, lit by one Halvet & Sorn lamp.
- **The computer** is a beige monitor running a blue DOS-era program (FoxPro and Norton blue, pale text, yellow keys, double-line frames). Not green, not amber.
- **The desk** is petrol-green linoleum. **The lamp** is the memorable thing: real light falling on everything, a switch that works, and papers can be **held to the light**, which shows watermarks and whatever is on the back.
- **Papers** are coloured by kind like real carbon sets: weighbridge pink, hospital mint, church cream-grey, police grey-blue, Bureau pale yellow, Casimir's glossy white. Violet stamp ink.
- One orchestrated motion: the tube. A capsule arrives, *thump*, the message slides out.
Tokens: linoleum #1F4A48, dark #12302F, lamplight #FFDF9E, DOS blue #1B2A9C, screen text #DDE6FF, key yellow #FFE45C, stamp violet #5A3A8E, beige plastic #CFC6B0, carbon pink #F3C3C6, mint #CFE5D8.
Readable first: body text at least 15px, contrast AA, keyboard use, reduced motion respected, sound can be turned off.

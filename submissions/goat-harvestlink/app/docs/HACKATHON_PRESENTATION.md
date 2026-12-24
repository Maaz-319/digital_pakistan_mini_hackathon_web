# Hackathon Presentation

Assumes 5 minutes plus questions. Adjust when the event's rules are known.

## 1. One sentence

> HarvestLink helps an agricultural agent show a farmer which buyer would really leave the most money in his hands, and then arranges the storage and transport to make it happen.

## 2. Narrative

| Time | Part | Message |
|---|---|---|
| 0:00 | Aslam | "Aslam has 250 maund of potatoes in Okara and a basic phone. His agent Bilal knows four buyers." |
| 0:30 | Problem | Produce, demand, storage and transport exist, but nobody sees them together. Delay costs quality and value |
| 0:50 | Idea | One platform, used by the agent, decided by the farmer |
| 1:05 | Live demonstration | SAMPLE_DATA_AND_DEMO section 7 |
| 4:00 | How it is built | Three architecture points |
| 4:30 | Impact and next | Self-reliance and equal opportunity |
| 4:50 | Close | "The highest price is not always the best deal. Now Aslam can see that." |

## 3. The problem

In Pakistan's agricultural supply chains, produce, demand, storage and transport are often poorly coordinated. Harvest details, buyer needs and transport arrangements sit in separate contacts and manual processes. Options are slow to compare, arrangements are hard to track, and perishable crops lose quality and value while people wait.

## 4. The solution and the principle

The theme is economic self-reliance and equal opportunity. HarvestLink lets participants reach buyers beyond their contacts, use storage and vehicles that already exist, and compare prices **and costs** before deciding. Farmers with limited digital access take part through a local representative and keep the final say.

## 5. The key moment

| Buyer | Offer per maund | Estimated net to farmer |
|---|---|---|
| Multan | **Rs 2,200, highest** | Rs 473,439, third |
| Lahore | Rs 2,130 | Rs 476,940, second |
| Faisalabad, after 9 days in cold storage | Rs 2,190 | **Rs 482,156, best** |

Pause here. Say: "These are sample prices, and the arithmetic is real."

Then: "Faisalabad pays more, but later. If Aslam needs money today, he may choose Lahore. The system ranks. He decides."

## 6. Six features in one journey

1. **Harvest registration:** Bilal enters Aslam's potatoes.
2. **Buyer requirements:** Faisalabad's need is already published.
3. **Matching:** ranked by net return, with reasons.
4. **Storage:** nine days reserved at Okara.
5. **Transport:** the small truck is refused, the right one assigned.
6. **3D network:** the whole chain in one view.

## 7. Architecture highlights for judges

- **The farmer's consent is a database rule.** No screen, bug or direct API call can confirm a sale without it.
- **Nothing can be sold or booked twice.** Reservations are locked transactions, and we show the refusal live.
- **Explainable by design.** The ranking is a published formula, not a black box, and it is tested to the paisa.
- **Three languages from the first day,** including right-to-left Urdu.
- **Private stays private.** Buyers cannot see a farmer's minimum price, even through the API.

Claim only what is true on the day. If a point is not finished, remove it.

## 8. Economic impact

Say what the product changes, without invented statistics:
- **Farmer:** compares net amounts, not only prices.
- **Agent:** handles more farmers with less phone work and a clear record.
- **Buyer:** fills one need from several farms.
- **Storage and transport owners:** fill space and trucks that would stand empty.

If the team wants national figures, for example on post-harvest loss, take them from an official source and put the source on the slide.

**Possible income later:** a subscription for buyers and logistics providers, never a fee that changes a farmer's ranking.

## 9. What comes next

SMS or voice confirmation to the farmer, Punjabi and Sindhi, offline registration, real road distances, verified market prices with sources, and storage booked by date.

## 10. Questions to expect

| Question | Answer |
|---|---|
| Are these prices real? | No. They are labelled samples. Users enter real ones |
| Why not AI? | A farmer deserves an explanation. The design allows a smarter engine later, beside this one |
| What if the agent is dishonest? | Each decision records who, how, when and which figures were shown. SMS confirmation is next |
| How do you make money? | See section 8 |
| How is this different from a listing site? | Listings show prices. We show what remains after transport, storage and loss, then arrange the logistics |
| Does it scale? | Costs grow with open requirements per crop, and the database filters first |
| What about farmers without phones? | That is who it is designed for |

## 11. Presentation checklist

- [ ] Sample data reset, one completed sale prepared
- [ ] All roles signed in, Urdu tested on the projector
- [ ] Notifications off, laptop charging, phone hotspot ready
- [ ] Backup video on the desktop
- [ ] One person speaks, one drives, one answers technical questions
- [ ] Rehearsed three times under five minutes

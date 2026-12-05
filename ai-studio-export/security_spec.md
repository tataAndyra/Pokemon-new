# Security Specification — Pokémon Infinite World

## 1. Data Invariants
1. **Strict Ownership (`/saves/{userId}`)**: Save documents can only be read, created, or updated by the authenticated user whose `request.auth.uid == userId` and `incoming().ownerUid == request.auth.uid`. `ownerUid` and `createdAt` are immutable; `createdAt`/`updatedAt` must match `request.time`.
2. **Public Profile Split (`/trainers/{userId}`)**: Public leaderboard entries contain zero PII and can only be written by `request.auth.uid == userId`.
3. **Global Chat (`/global_chat/{messageId}`)**: Authenticated trainers can read/list recent messages and create messages strictly with `incoming().uid == request.auth.uid` and `incoming().createdAt == request.time`.
4. **Live Presence (`/presences/{uid}`)**: Authenticated trainers can read zone presences; writes are restricted to `request.auth.uid == uid`.
5. **Global Online Marketplace (`/market_listings/{listingId}` & `/market_payouts/{payoutId}`)**:
   - **Listing Creation**: Only authenticated sellers (`incoming().sellerUid == request.auth.uid`) may create active listings (`status == 'active'`). Positive bounded prices (`1..100000000`) and valid currencies (`'pokedollars' | 'gems'`) are enforced.
   - **Purchase & Escrow Payout**: Only a different authenticated buyer (`existing().sellerUid != request.auth.uid`) can transition an `'active'` listing to `'sold'` with `buyerUid == request.auth.uid`, modifying only `status`, `buyerUid`, `buyerName`, and `updatedAt`, paired in an atomic transaction with a `/market_payouts/{payoutId}` record whose `getAfter()` verifies the listing transition (`status == 'sold' && buyerUid == request.auth.uid`).
   - **Cancellation & Claiming**: Only the seller (`existing().sellerUid == request.auth.uid`) can cancel their own `'active'` listing or mark their own unclaimed `/market_payouts/{payoutId}` as `claimed: true`.
6. **Marketplace Exclusivity (Client + Rules)**: Direct item selling and P2P listing creation occur exclusively via Marketplace interactions inside towns/PokéMarts.

## 2. Adversarial "Dirty Dozen" Payloads
1. Unauthenticated read/list on `/saves`, `/market_listings`, or `/market_payouts` -> `PERMISSION_DENIED`.
2. Cross-user read or write on `/saves/{otherUid}` -> `PERMISSION_DENIED`.
3. Listing creation with spoofed `sellerUid != request.auth.uid` or initial `status != 'active'` -> `PERMISSION_DENIED`.
4. Buying own listing (`sellerUid == request.auth.uid`) or mutating `price`/`currency`/`pokemon`/`item` during purchase -> `PERMISSION_DENIED`.
5. Creating a fake `/market_payouts/{id}` without an atomic `market_listings` purchase -> `PERMISSION_DENIED` (`getAfter` check fails).
6. Reading or claiming another seller's `/market_payouts/{id}` -> `PERMISSION_DENIED`.
7. Double-claiming an already claimed `/market_payouts/{id}` -> `PERMISSION_DENIED`.
8. Negative price, price above `100000000`, invalid currency, or item count `<= 0` -> `PERMISSION_DENIED`.
9. Unauthenticated or UID-spoofed message in `/global_chat` -> `PERMISSION_DENIED`.
10. Invalid document ID containing path traversal (`../`) or exceeding 128 chars -> `PERMISSION_DENIED`.
11. Oversized `party` (`> 6`), `pcBox` (`> 300`), or `trainerName` (`> 24` chars) in `/saves` -> `PERMISSION_DENIED`.
12. Ghost/unrecognized keys on create or update -> `PERMISSION_DENIED`.

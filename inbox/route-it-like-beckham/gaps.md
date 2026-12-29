# Gaps: route-it-like-beckham

What has to be true before `status: ready`. Each item names the claim, where it is, and what would close it. Tick an item only
when the evidence is in the reference.

## Evidence to capture

- [ ] **E1 Race code** (Short: "The race", reference 2.8, 2.9, 2.18, 2.23). Commit the player's race logic under
  `assets/lab/` and put the part that opens, waits and closes in the Short. Record the 4 s and 20 s constants where they live.
- [ ] **E2 QUIC vs WebSocket first frame** (Short: "The race", reference 2.12, §4). Rerun with n ≥ 10 per transport, from at
  least two client locations. Record browser and version, client region and network, relay that won, date, median and spread.
  Keep "in one run" wording until this is in §9.
- [ ] **E3 Race results** (reference §3). Capture one race from each of two client locations: handshake time to each relay
  and the winner. Shows the claim the whole Short rests on.
- [ ] **E4 Failover** (Short: "When a relay goes away", reference 2.18). Stop one relay during playback and record time to
  recover on the viewer, and that the dead relay never wins.
- [ ] **E5 Blocked UDP** (Short: "Who doesn't race", reference 2.13). Block UDP on a client and capture the fall back to WebSocket.
- [ ] **E6 Safari and iOS** (reference 2.19). Record versions and what "hangs" means (handshake never completes, or session
  opens and no data). One capture.

## Facts to check

- [ ] **D1 IPv4 viewers** (reference §7). The NLB was IPv6 only in Nov 2026. Check current NLB docs; if still IPv6 only, say
  in the Short that IPv4-only viewers use the fallback, and test it.
- [ ] **D2 NLB health check** (reference 2.7, §7). Which port and protocol the relay's `NetworkLoadBalancerRoute` checks, and
  whether a dead QUIC listener takes the relay out.
- [ ] **D3 Cluster links** (reference 2.16, 2.17, §5). Hub and spoke, or a chain as figure 2 draws it? Do edges pull on demand?
  Fix whichever of text and figure is wrong.
- [ ] **D4 Relay project** (reference 2.5). Name, version and repository of the MoQ relay.
- [ ] **D6 Docs links** (reference §6, §7, §8). Add `**Docs:**` lines for the NLB, ALB, DNS and Compute placement pages that
  back each section. The Labs page's "Related docs" is built from them and is empty until then.
- [ ] **D5 ECS figure** (reference 2.1). Check whether APNIC has published a figure newer than mid-2024.

## Edits that need the author

- [ ] **A1 Title.** Shaped as "Let the player pick the relay". "Route It Like Beckham" works for the blog series; keep it as
  the blog title if this also runs there.
- [ ] **A2 Watch link.** The draft ended with a link to the public watch page. Shorts keep real hostnames out and don't end on a
  call to action. Decide whether the watch page belongs anywhere (a link in the "One publish" caption, or nowhere).
- [ ] **A3 Norsk.** Norsk Studio is a third-party product. Add the trademark and non-affiliation note under the hero, unless the
  partnership means different wording.
- [ ] **A4 Hero.** Draw a hero in the shorts style (MoQ + Datum) and keep figure 1 below the intro.

## Figures

- [ ] **F1 Redraw figures 1 and 2** with regions (`us-east-1`, `us-central-1`, `us-west-1`) instead of Ashburn, Dallas and San
  Jose, and with the cluster links from D3. Keep editable sources next to the PNGs in `assets/`.

## Safety

- [ ] No real hostnames, project names or IDs in any capture added for E1 to E6.

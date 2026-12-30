# Gaps: watch-it-like-victoria

What has to be true before `status: ready`. Each item names the claim, where it is, and what would close it. Tick an item only
when the evidence is in the reference.

## Evidence to capture

- [ ] **E1 Relay log excerpts** (reference 2.6, 2.11, 2.13, 2.17, §6). One redacted excerpt per bug: the race connections then
  silence (Safari), the 123 audio groups sent (crackling), the audio subscribe on each tap (iOS). With timestamps and session keys.
- [ ] **E2 Phone side of the same moments** (reference §5, §6.3). A screenshot or log from the tester's side for at least one bug,
  so the Short can show a real match, not just describe it.
- [ ] **E3 WebSocket cushion** (Short: "Picking the WebSocket cushion", reference 2.16, §6.2). Record stalls and audio underruns
  at 150, 250, 500, 750 and 1,000 ms on at least two networks. Until then the Short keeps calling it a listening test.
- [ ] **E4 Relay timing breakdown** (reference 2.3, §3). Split DNS, QUIC + TLS and WebTransport setup for one session on a normal
  network and one slow one.
- [ ] **E5 Versions** (reference 2.11, 2.18). Safari, iOS and macOS versions for bugs 1 and 3; player version for the screenshot.

## Facts to check

- [ ] **D1 iOS audio rules** (reference §6.3). WebKit activation events and Audio Session types are linked. Say which events
  the fix uses, and confirm on a device that it plays with the silent switch on.
- [ ] **D2 Match dashboard** (figure 2, reference 2.9). Does it exist? If not, remove it from the figure.
- [ ] **D3 Apple and the race** (reference §7). Does the test player race on Apple devices while the public player skips it?
  Make this entry and the Beckham entry agree.
- [ ] **D4 4 s cutoff on slow links** (reference §7). Confirm what the player does when every relay is over 4 s, and say so in
  the Beckham entry too.
- [ ] **D5 Telemetry plumbing** (reference §4, §5). Where logs go, retention, session key, how clocks are aligned.

## Edits that need the author

- [ ] **A1 Title.** Shaped as "Debug live video from one phone screenshot". Keep "Watch it Like Victoria" as the blog title
  if this also runs in the series.
- [ ] **A2 Scot.** The draft quotes a named colleague on Slack and gives his location mid-flight. The Short keeps the plane
  and drops the name, the quote and the city. Put them back only with his OK.
- [ ] **A3 Closing section.** The draft's "What we learned" and "The takeaway" were cut (no closing summary). Its best line
  ("the relay is the dividing line") now leads the reference's mental model. The cushion lesson became its own section.
- [ ] **A4 Series links.** The draft ends by pointing to the earlier tech bites. Decide whether Labs entries link to each other
  in the text, or only through Related shorts.

## Figures

- [ ] **F1 Screenshot** (figure 1). Address bar cropped 30 Dec 2026. The copy is 210 px wide and unreadable at Short size, and
  its relay rows name cities: get the original and relabel with regions. The uncropped image is still in the draft and git history.
- [x] **F2 Diagram** (figure 2). Editable SVG source added 30 Dec 2026. The match dashboard is still D2.

## Safety

- [ ] No real hostnames (the test player and public viewer URLs), session IDs, IPs or names in any log excerpt or screenshot.

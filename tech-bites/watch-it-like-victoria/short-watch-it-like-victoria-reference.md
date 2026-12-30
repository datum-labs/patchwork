---
title: "Technical reference: client and relay telemetry for a MoQ live stream"
author: brett
date: Dec 2026
short file: short-watch-it-like-victoria.md
---

# Technical reference: client and relay telemetry for a MoQ live stream

Companion to the short [Debug live video from one phone screenshot](short-watch-it-like-victoria.md). Shaped from the tech
bite draft "Watch it Like Victoria: from 30,000 feet" (Dec 4, 2026), the second in the AB streaming series after "Route It
Like Beckham" ([entry](../route-it-like-beckham/short-route-it-like-beckham.md)).

| Tag | Meaning |
|---|---|
| **[V]** | Run live in a Datum project. Dates and transcripts in §8 |
| **[D]** | Datum docs |
| **[S]** | Published third-party source or standard, linked |
| **[C]** | CLI or API output |
| **[N]** | Author's statement from building the system, not re-run for this page |
| **[?]** | Open or untested. Listed in §9 |

Contents

1. [Mental model](#1-mental-model)
2. [Claims](#2-claims)
3. [On the device](#3-on-the-device)
4. [At the servers](#4-at-the-servers)
5. [Matching the two views](#5-matching-the-two-views)
6. [The three bugs](#6-the-three-bugs)
7. [The flight sample](#7-the-flight-sample)
8. [Experiments and transcripts](#8-experiments-and-transcripts)
9. [Limits and open questions](#9-limits-and-open-questions)
10. [Sources](#10-sources)

---

## 1. Mental model

The relay is the dividing line [N]. For any one session at any one moment:

| Relay log says | Viewer says | Look |
|---|---|---|
| Sent it | Didn't get it, or it sounds wrong | Downstream: network, browser, device |
| Never got it, or never sent it | Didn't get it | Upstream: encoder, cluster, relay |
| Sent it | Got it, fine | Nothing to fix |

This only works if both sides record the same session and the clocks are close enough to line events up. §5.

## 2. Claims

| # | Claim | Tag | Evidence |
|---|---|---|---|
| 2.1 | From a phone on in-flight Wi-Fi, every relay took over 3 s to answer: `us-central-1` 3.3 s, `us-west-1` 3.3 s, `us-east-1` 3.9 s | [N] | One screenshot (figure 1). Date, airline network and player version not recorded |
| 2.2 | The buffer chart showed repeated stalls during that session | [N] | Same screenshot |
| 2.3 | The race timing covers DNS, the QUIC and TLS handshake, and WebTransport setup, roughly two round trips | [?] | Two round trips covers QUIC + TLS and WebTransport only; DNS is extra and not broken out. §3 |
| 2.4 | The test player shows buffer ahead vs target delay with stalls, per-relay session times, live-tunable delay and buffer, and stall time and play share | [N] | Figure 1 shows the first three |
| 2.5 | The public viewer shows audio state with `?debug=1` | [N] | Not captured |
| 2.6 | Every relay logs each session, which tracks it subscribed to, and when, during a match | [N] | No log excerpt attached |
| 2.7 | Every relay is probed every 30 s, from a home connection and from a monitor on Compute | [N] | Probe config not attached |
| 2.8 | Norsk reports encoder counters every 15 s | [N] | |
| 2.9 | A match dashboard shows all of it on one screen | [?] | Figure 2 only; not in the draft text |
| 2.10 | All three bugs were found on 3 Dec 2026 | [N] | |
| 2.11 | Safari on iPhone and Mac: all three relays accepted the race connection, then no player session reached any relay | [N] | No log excerpt or Safari version |
| 2.12 | Apple devices now go straight to the WebSocket path | [N] | Matches the Beckham entry, reference 2.19 |
| 2.13 | Crackling audio on WebSocket: the hub sent all 123 audio groups with no errors | [N] | No log excerpt |
| 2.14 | Cause: audio queued behind video on one TCP connection, and a cushion under 150 ms | [N] | Inferred from the log plus the listening test; not shown with a capture |
| 2.15 | The WebSocket path now uses a 500 ms delay; WebTransport keeps auto | [N] | |
| 2.16 | 500 ms was picked by listening at 150 ms and 1,500 ms | [N] | Listening test, listeners and n not recorded |
| 2.17 | No sound on iPhone after unmute: the phone requested audio on the tap and the relay sent it | [N] | Relay log line not attached |
| 2.18 | Cause: iOS never started the player's audio engine | [N] | iOS and Safari versions not recorded |
| 2.19 | Fix: resume audio on tap events iOS accepts, play even in silent mode, show a "Tap for sound" hint | [N] | Code not attached |
| 2.20 | With the relay log, the relays were cleared within minutes in each case | [N] | |

## 3. On the device

**Docs:** [Compute overview](https://www.datum.net/docs/compute/overview)

The test player draws four panels [N]:

| Panel | Shows | Question it answers |
|---|---|---|
| Buffer, last 2 minutes | Video buffered ahead, against the target delay; stalls in red | What is happening now |
| Nearest relay | Time to open a WebTransport session to each relay, measured at the same moment | Where are we |
| Tuning | The delay and buffer the player is holding, changeable live (low latency or smooth, auto or fixed) | What can we change |
| Totals | Time stalled, share of time playing | How did we do |

The relay timing is the same measurement the player's race uses to pick a relay (Beckham entry §3). The draft counts it as
roughly two round trips, but it also includes DNS, so on a slow or lossy link it is DNS plus two handshakes plus any
retransmits [?].

The public viewer has a smaller readout: `?debug=1` shows the audio state on the page [N].

## 4. At the servers

**Docs:** [Compute overview](https://www.datum.net/docs/compute/overview), [Monitor Compute workloads](https://www.datum.net/docs/compute/observability), [View Compute logs](https://www.datum.net/docs/datumctl/compute/viewing-logs)

| Source | What | How often |
|---|---|---|
| Relay logs | Each session, the tracks it subscribed to, and when | Every event, captured during each match [N] |
| Probes | Every relay, from a home connection and from a monitor Instance on Compute | Every 30 s [N] |
| Norsk | Encoder input and output counters | Every 15 s [N] |
| Match dashboard | All of the above on one screen | [?] Figure 2 only |

Instance output can be read in the Cloud Portal or with `datumctl compute logs` ([Logs](https://www.datum.net/docs/compute/observability#logs)) [D].
Open: whether the relay logs were read that way or shipped elsewhere, how long they are kept, and whether the monitor runs
in one region or all three.

## 5. Matching the two views

Events are matched on time and session [N]. Example from §6.3: each time the tester tapped unmute, the relay log showed the
phone subscribing to audio at that moment. That one match ruled out the delivery path [N].

Open [?]: what the session key is (a WebTransport session, a player-generated ID, or the source address), and how far apart
the phone and relay clocks can be before matches go wrong.

## 6. The three bugs

### 6.1 Safari: "The stream hasn't started yet"

- Seen: Safari on iPhone and Mac never started playback [N].
- Relay log: all three relays accepted the race connection; no player session reached any relay afterwards [N].
- Conclusion: the failure is in the browser, after the race. Safari's WebTransport session to these relays hangs [N].
- Change: Apple devices skip WebTransport and use the WebSocket path [N].
- Open: Safari and iOS versions; whether this is a Safari bug or something in the relay's WebTransport handling.

### 6.2 Crackling audio on WebSocket

- Seen: crackling audio on the WebSocket path only [N].
- Relay log: the hub sent all 123 audio groups, with no errors [N].
- Conclusion: the problem is after the relay. On WebSocket, audio and video share one TCP connection, so audio waits behind
  video, and a cushion under 150 ms was not enough to absorb it [N].
- Change: a fixed 500 ms delay on the WebSocket path. WebTransport keeps its automatic delay [N].
- How 500 ms was chosen: the team listened at 150 ms and 1,500 ms and picked a margin between them [N]. A measured version
  would record stall count and audio underruns at several delays (for example 150, 250, 500, 750, 1,000 ms) on a few
  networks, and pick the lowest delay with none.

### 6.3 No sound on iPhone after unmute

- Seen: tapping unmute gave no sound on iPhone [N].
- Relay log: on each tap, the phone asked for audio and the relay sent it [N].
- Conclusion: the problem is on the phone. iOS never started the player's audio engine [N].
- Change: resume audio on the tap events iOS accepts, play even in silent mode, and show a "Tap for sound" hint [N].
- Published rules: WebKit lists `keydown`, `mousedown`, `pointerdown` (mouse), `pointerup` (not mouse) and `touchend` as
  events that count as a user action. `touchstart` is not on the list ([User Activation API](https://webkit.org/blog/13862/the-user-activation-api/)) [S].
- The [Audio Session draft](https://www.w3.org/TR/audio-session/) gives Web Audio the default type `ambient` and media elements
  `playback` [S]. It does not say what either does with the silent switch.
- Open: which events the fix uses, how it plays in silent mode, and which iOS versions were tested.

## 7. The flight sample

One screenshot from an iPhone on in-flight Wi-Fi [N]:

| Relay | Session open time |
|---|---|
| `us-central-1` | 3.3 s |
| `us-west-1` | 3.3 s |
| `us-east-1` | 3.9 s |

Two things follow from the Beckham entry, both [?] until checked:

- The race drops a relay that hasn't answered in 4 s (Beckham reference 2.9). `us-east-1` was 0.1 s from the cutoff. On a
  slightly slower link every relay would drop out and the player would fall back to WebSocket.
- That entry says Apple devices skip the race. This screenshot shows race timings from an iPhone. Either the test player
  races even on Apple devices, or the screenshot predates the change in §6.1.

## 8. Experiments and transcripts

None captured. The only evidence is the two figures from the draft: one phone screenshot (§7) and a diagram (figure 2).

## 9. Limits and open questions

From the draft's own framing [N]: one tester, one device, one flight. "Asking someone to QA a live stream from a plane"
is a story, not a test plan.

Open [?]:

- 2.3 What the relay timing includes, broken down.
- 2.9 The match dashboard: does it exist, and what does it show?
- §5 Session key and clock skew.
- §6.1 Safari versions and root cause.
- §6.2 A measured cushion.
- §6.3 Exact iOS events and versions.
- §7 The 4 s cutoff on slow links, and race behavior on Apple devices.

## 10. Sources

- The draft: `inbox/watch-it-like-victoria/source.md`.
- WebKit, [User Activation API](https://webkit.org/blog/13862/the-user-activation-api/), Feb 2023, and W3C
  [Audio Session](https://www.w3.org/TR/audio-session/) working draft. Support §6.3.
- [Beckham entry reference](../route-it-like-beckham/short-route-it-like-beckham-reference.md): race design, 4 s cutoff, Apple
  fallback.
- [Compute overview](https://www.datum.net/docs/compute/overview), linked from the shorts references.

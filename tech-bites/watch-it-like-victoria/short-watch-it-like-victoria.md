---
title: Debug live video from one phone screenshot
author: brett
date: Dec 2026
kind: short
status: evidence-needed
summary: Put the telemetry in the player and log every session at the relay. A tester's screenshot then says which side of the relay to look at.
product: compute
products: [compute]
ecosystem: [moq, norsk]
tags: [Observability, Live video, iOS, WebTransport]
assisted: true
reference file: short-watch-it-like-victoria-reference.md
source: inbox/watch-it-like-victoria/
---

![A phone's test player during a flight. The buffer chart for the last two minutes is striped red with stalls, and the relay panel shows every relay more than 3 seconds away: us-central-1 3.3 s, us-west-1 3.3 s, us-east-1 3.9 s](assets/01-phone-in-flight.png)

<!-- GAP F1: higher-resolution original, address bar cropped, relay labels as regions. -->

"Video looks a little choppy." That's the whole bug report when a tester is on a phone, on someone else's network, with no
debugger. This one came from 30,000 feet. Because the player draws its own telemetry, the screenshot was enough: every
relay over 3 s away, and the buffer running dry. From a plane there is no nearest relay, only the plane's Wi-Fi.
[The flight sample](short-watch-it-like-victoria-reference.md#7-the-flight-sample)

## Two views of one session

![Two columns. On the viewer's device: buffer chart, relay race timings, tuning in use, and a debug readout. At the servers: relay session logs, probes every 30 s, Norsk counters every 15 s, and a match dashboard. Both feed into one step, match on time and session, which splits into "relay sent it, look downstream" or "relay never got it, look upstream"](assets/02-two-views-of-one-session.png)

*The phone shows what the viewer got. The relay log shows what the relay sent. Matched by time and session, the pair says
which side of the relay the problem is on.
[What each side records](short-watch-it-like-victoria-reference.md#3-on-the-device)*

| On the device | At the servers |
|---|---|
| Buffered video ahead of the target delay, stalls in red | Every session at every relay: tracks subscribed and when |
| Time to open a WebTransport session to each relay, at the same moment | Probes of every relay every 30 s, from outside and from Compute |
| The delay and buffer the player is holding, adjustable live | Norsk encoder counters every 15 s |
| Time stalled, share of time playing | |

## Three bugs, one day

All three came up on 3 December, the day before a match. Each time the phone said something was wrong, and the relay log
said which side to look at. [The three bugs](short-watch-it-like-victoria-reference.md#6-the-three-bugs)

| The tester saw | The relay log showed | So the problem was | The fix |
|---|---|---|---|
| Safari on iPhone and Mac: "The stream hasn't started yet" | All three relays accepted the race connection, then no player session arrived | In the browser: Safari's WebTransport session hangs | Apple devices go straight to the WebSocket path |
| Crackling audio on the WebSocket path | The hub sent all 123 audio groups, no errors | After the relay: audio queued behind video on one TCP connection, with under 150 ms of cushion | 500 ms delay on the WebSocket path; WebTransport stays on auto |
| No sound on iPhone after tapping unmute | The phone asked for audio on the tap, and the relay sent it | On the phone: iOS never started the player's audio engine | Resume audio on tap events iOS accepts, play in silent mode, show "Tap for sound" |

Without the relay log, each row reads "the stream is broken". With it, the relays were cleared within minutes and the time
went to the browser.

## Picking the WebSocket cushion

The 500 ms delay wasn't a guess. The team listened to the WebSocket path at 150 ms and at 1,500 ms and picked 500 ms as a
margin between them. That's a listening test, not a measurement, and the reference says what a measured version would need. [How it was chosen](short-watch-it-like-victoria-reference.md#62-crackling-audio-on-websocket)

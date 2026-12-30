---
title: Let the player pick the relay
author: brett
date: Dec 2026
kind: short
status: evidence-needed
summary: A live video player races handshakes to three MoQ relays on Datum and keeps the fastest. Failover is the same race, run again.
product: nlb
products: [nlb, compute, alb, dns]
ecosystem: [moq, norsk]
tags: [QUIC, WebTransport, Live video]
assisted: true
reference file: short-route-it-like-beckham-reference.md
source: inbox/route-it-like-beckham/
---

![A viewer's browser opens three WebTransport handshakes at once, to relays in us-east-1, us-central-1 and us-west-1. The us-east-1 handshake finishes first and playback starts there; the other two sessions are closed](assets/01-handshake-race.png)

A live stream that aims for one to two seconds glass to glass needs every viewer on the relay that is closest to them on the
network, not on the map. This player finds it by racing a handshake to each of three MoQ relays on Datum Compute and keeping
the one that answers first.

## DNS guesses, the race measures

| | DNS-based GSLB | Handshake race |
|---|---|---|
| Decides from | The recursive resolver's address. Client subnet reaches it for about 12% of users ([source](short-route-it-like-beckham-reference.md#2-claims)) | The viewer's own network path |
| Measures | Nothing on the viewer's path | QUIC and WebTransport handshake to each relay |
| When a location fails | Viewers holding a cached answer keep going there | The dead relay never finishes a handshake, so it can't win |
| Scales to | Many locations | A few. Three here |

## The race

The player opens a WebTransport session to all three relays at once. The first handshake to finish wins, the player closes
the other two and playback starts there. A relay that hasn't answered in 4 s is out.

<!-- GAP E1: the race code from the player goes here, trimmed to the part that opens, waits and closes. -->

*Each relay has its own Network Load Balancer address and its own name in Datum DNS. The race uses the same protocol, port,
load balancer and relay that playback uses. [How the race works](short-route-it-like-beckham-reference.md#3-how-the-race-works)*

QUIC sets up the connection and encryption in one round trip and WebTransport adds one. A WebSocket over TLS 1.3 needs three:
TCP, TLS, then the upgrade. In one run in Chrome, the first frame came at 1.2 s over QUIC and 1.4 s over WebSocket.
[Round trips and the one run](short-route-it-like-beckham-reference.md#4-why-quic-makes-the-race-fair)

## One publish, three relays

![The match feed arrives over SRT at Norsk Studio on Compute in us-central-1, which publishes over MoQ to the us-east-1 relay. The three relays form one cluster with us-central-1 as the hub, and each serves the viewers nearest to it](assets/02-one-publish-three-relays.png)

*The race only works if every relay can serve the stream. Norsk Studio publishes the program to `us-east-1` and the cluster
carries it to `us-central-1` and `us-west-1`. [Topology](short-route-it-like-beckham-reference.md#5-topology)*

## When a relay goes away

If the stream stalls for 20 s, the player races all three relays again and reconnects to the winner. No DNS record changes
and no viewer waits for a cache to expire. Each NLB serves one location and does not fail over to another, so the player's
race is the failover. [Failover](short-route-it-like-beckham-reference.md#3-how-the-race-works)

## Who doesn't race

Networks that block UDP never finish a handshake, so the race fails and the player falls back to a WebSocket over TCP. NLB
addresses are IPv6, with [IPv4 on request](short-route-it-like-beckham-reference.md#7-what-the-nlb-gives-the-race), so an
IPv4-only network cannot reach a relay that has no IPv4 address. Safari
and iPhone browsers support WebTransport, but their sessions hang against these relays, so the player sends them straight to
the fallback. The fallback goes through Datum's Envoy-based Application Load Balancer, which ends TLS and forwards to the
`us-central-1` hub. Same stream, slightly larger buffer.
[Fallback](short-route-it-like-beckham-reference.md#6-fallback)

## Adding a location

Add the location to the edge Workload on Compute, which gives it a relay and an NLB address. Give that address a name in Datum
DNS. Add one line to the player's relay list. Viewers near the new location start winning the race there.
[Steps](short-route-it-like-beckham-reference.md#8-adding-a-location)

## Where racing stops working

Three handshakes per viewer are cheap. A hundred are not: past a handful of locations, a GSLB would hand the player a
shortlist and the player would race that. A handshake is also one sample of the path. It says nothing about bandwidth, loss
or congestion once the stream is running.
[Limits](short-route-it-like-beckham-reference.md#10-limits-and-open-questions)

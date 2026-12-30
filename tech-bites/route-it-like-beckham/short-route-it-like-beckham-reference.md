---
title: "Technical reference: picking a MoQ relay with a handshake race"
author: brett
date: Dec 2026
short file: short-route-it-like-beckham.md
---

# Technical reference: picking a MoQ relay with a handshake race

Companion to the short [Let the player pick the relay](short-route-it-like-beckham.md). Shaped from the tech bite draft
"Route It Like Beckham" (Dec 3, 2026), a follow-up to "Stream it like Beckham".

| Tag | Meaning |
|---|---|
| **[V]** | Run live in a Datum project. Dates and transcripts in §9 |
| **[D]** | Datum docs |
| **[S]** | Published third-party source or standard, linked |
| **[C]** | CLI or API output |
| **[N]** | Author's statement from building the system, not re-run for this page |
| **[?]** | Open or untested. Listed in §10 |

Datum's NLB is in early access. The facts in §7 were read from the docs on 30 Dec 2026. Re-check before relying on them.

Contents

1. [Mental model](#1-mental-model)
2. [Claims](#2-claims)
3. [How the race works](#3-how-the-race-works)
4. [Why QUIC makes the race fair](#4-why-quic-makes-the-race-fair)
5. [Topology](#5-topology)
6. [Fallback](#6-fallback)
7. [What the NLB gives the race](#7-what-the-nlb-gives-the-race)
8. [Adding a location](#8-adding-a-location)
9. [Experiments and transcripts](#9-experiments-and-transcripts)
10. [Limits and open questions](#10-limits-and-open-questions)
11. [Sources](#11-sources)

---

## 1. Mental model

| | DNS-based GSLB | Handshake race in the player |
|---|---|---|
| Who decides | Authoritative DNS | The viewer's player |
| Input | Resolver address; client subnet only when the resolver sends ECS [S] | Handshake completion order from the viewer's network [N] |
| Health | Site health checks, then cached answers | Per-relay NLB health check [N], plus "did the handshake finish" |
| Failover delay | Until cached answers expire | Stall timeout (20 s) plus one race [N] |
| Cost per viewer | One lookup | One session per relay [N] |
| Fits | Many locations | A few locations and latency-sensitive playback |

## 2. Claims

Every factual claim in the draft, where it now lives, and what supports it.

| # | Claim | Tag | Evidence |
|---|---|---|---|
| 2.1 | About 12% of users sit behind resolvers that send EDNS Client Subnet | [S] | [APNIC, Jul 2024](https://blog.apnic.net/2024/07/23/privacy-and-dns-client-subnet/): "some 12% of users", active measurement, June to July 2024. No newer published worldwide figure found on 30 Dec 2026; [APNIC's live map](https://stats.labs.apnic.net/ecs) shows countries |
| 2.2 | Without ECS, a GSLB infers the viewer's location from the resolver | [S] | Same source |
| 2.3 | Clients can keep a cached DNS answer that points at a failed location | [S] | Standard DNS caching ([RFC 1035 §7.4](https://www.rfc-editor.org/rfc/rfc1035#section-7.4)); not measured for this player |
| 2.4 | Relays run in three locations: `us-central-1`, `us-east-1`, `us-west-1` | [N] | Draft, by city. These are the three [Compute locations](https://www.datum.net/docs/compute/placement-and-scaling) [D] |
| 2.5 | The relay software is Luke Curley's MoQ relay | [N] | The project is [moq-dev/moq](https://github.com/moq-dev/moq), binary `moq-relay` [S]. The version run here is not given |
| 2.6 | Each relay has its own NLB address and its own Datum DNS name | [N] | Manifests not attached |
| 2.7 | The NLB only sends traffic to a relay that passes its health check | [D] | [Health checks](https://www.datum.net/docs/nlb/health-checks) are TCP only, every 5 s; a UDP listener is checked on a separate TCP port. Which port the relays use is open |
| 2.8 | The player opens WebTransport sessions to all relays at once; first handshake wins; others closed | [N] | Code not attached |
| 2.9 | A relay that hasn't answered in 4 s drops out | [N] | Code not attached |
| 2.10 | QUIC sets up connection and encryption in one round trip; WebTransport adds one | [S] | [RFC 9000](https://www.rfc-editor.org/rfc/rfc9000), [RFC 9001](https://www.rfc-editor.org/rfc/rfc9001), [WebTransport over HTTP/3](https://datatracker.ietf.org/doc/draft-ietf-webtrans-http3/) |
| 2.11 | A WebSocket needs three round trips: TCP, TLS, upgrade | [S] | With TLS 1.3 ([RFC 8446](https://www.rfc-editor.org/rfc/rfc8446)) and no TCP Fast Open. TLS 1.2 makes it four. [RFC 6455](https://www.rfc-editor.org/rfc/rfc6455) |
| 2.12 | First frame 1.2 s over QUIC, 1.4 s over WebSocket | [N] | One test, Chrome, versions, location and network not recorded |
| 2.13 | If UDP is blocked, no handshake finishes and the player falls back to WebSocket | [N] | Not shown with a capture |
| 2.14 | The match feed arrives over SRT at Norsk Studio on Compute | [N] | Figure 2 places Norsk in `us-central-1` |
| 2.15 | Norsk publishes to the `us-east-1` relay and the cluster carries it to the other two | [N] | Figure 2 agrees |
| 2.16 | `us-central-1` is the hub; the `us-east-1` and `us-west-1` edges dial into it | [N] | Figure 2 shows the media path through the hub. Relay config not attached |
| 2.17 | Edges pull the match only when one of their viewers asks for it | [S] | `moq-relay` pulls from a peer when a viewer asks ([clustering](https://doc.moq.dev/bin/relay/cluster)). Their config not attached |
| 2.18 | If the stream stops for 20 s, the player races again and reconnects to the winner | [N] | Code not attached |
| 2.19 | Safari and every iPhone browser support WebTransport, but sessions hang against these relays | [N] | Browser versions and the failure not recorded |
| 2.20 | Fallback: WebSocket over TCP through Datum's Envoy-based ALB, which ends TLS and forwards to the `us-central-1` hub | [N] | ALB config not attached |
| 2.21 | Fallback viewers get the same stream with a slightly larger buffer | [N] | Buffer sizes not given |
| 2.22 | Adding a location takes a Workload change, a DNS name and one line in the player | [N] | Not demonstrated |
| 2.23 | The player is "a few dozen lines of JavaScript" | [?] | Code not attached. Cut from the Short until it is |
| 2.24 | NLB addresses are per location with no failover between locations; IPv6, with IPv4 on request | [D] | [NLB limitations](https://www.datum.net/docs/nlb/limitations-and-roadmap), early access. A project's IPv4 quota is none by default |

## 3. How the race works

**Docs:** [NLB overview](https://www.datum.net/docs/nlb/overview), [Authoritative DNS](https://www.datum.net/docs/domain-dns/dns)

As described by the author [N]:

1. On page load the player reads its relay list: one URL per location, each a Datum DNS name for that location's NLB.
2. It opens a WebTransport session to every relay at once.
3. The first session to finish its handshake wins. The player closes the others and subscribes to the match there.
4. Any relay without a finished handshake after 4 s is dropped from this race.
5. If no relay finishes, or WebTransport is unavailable or known not to work (Safari, iOS), the player uses the WebSocket
   fallback (§6).
6. If the live stream stops for 20 s, the player goes back to step 2.

A relay that is down never completes a handshake, so it cannot win. Nothing outside the player changes on failover.

Open: what happens to a session that finishes after the winner is chosen; whether the 4 s and 20 s values were tuned or are
first guesses; whether a viewer who loses UDP mid-stream falls back or races again.

## 4. Why QUIC makes the race fair

- **Same path as playback.** The race uses the protocol, port, NLB and relay that the stream will use. No separate ping,
  no map [N].
- **Fewer round trips.** QUIC combines transport and TLS 1.3 setup in one round trip [S]. WebTransport over HTTP/3 adds an
  extended `CONNECT`, one more [S]. A WebSocket over TLS 1.3 takes TCP, TLS and the HTTP upgrade, three [S].
- **One run.** In one test in Chrome, the first frame arrived at 1.2 s over QUIC and 1.4 s over WebSocket [N]. Browser
  version, viewer location, network, relay and sample size were not recorded. Treat it as an anecdote until §9 has a run.
- **Blocked UDP shows up for free.** No handshake finishes, the race fails, and the player falls back without a separate
  check [N].

## 5. Topology

**Docs:** [Compute placement](https://www.datum.net/docs/compute/placement-and-scaling), [Compute overview](https://www.datum.net/docs/compute/overview)

```text
match feed (stadium, Denmark)
   │ SRT
   ▼
Norsk Studio on Compute (us-central-1, adds commentary)        [N]
   │ MoQ publish
   ▼
relay us-east-1 ── relay us-central-1 (hub) ── relay us-west-1  [N]
   │                    │       ▲                   │
viewers              viewers    └── ALB (WebSocket fallback)   viewers
```

The arrows are the media path. The draft says both edges dial the hub, so the `us-east-1` to hub link is opened by the edge
and carries media the other way [N]. `moq-relay` pulls a broadcast from a peer when a viewer asks for it, and supports both
hubs and chains ([clustering](https://doc.moq.dev/bin/relay/cluster)) [S]. The config that shows which links these relays open
is not attached.

## 6. Fallback

**Docs:** [ALB overview](https://www.datum.net/docs/alb/overview), [How the load balancer handles requests](https://www.datum.net/docs/alb/request-handling)

- Who: viewers whose race fails (UDP blocked, all handshakes over 4 s), and Safari and iPhone browsers, which skip the race [N].
- Path: WebSocket over TCP to Datum's Application Load Balancer, which ends TLS and forwards to the `us-central-1` relay [N].
- Trade-off: same stream, slightly larger buffer [N]. All fallback viewers land on one location, wherever they are.
- The ALB carries WebSockets, and its response time limit does not end an open one ([WebSockets](https://www.datum.net/docs/alb/request-handling#websockets)) [D].

## 7. What the NLB gives the race

**Docs:** [NLB overview](https://www.datum.net/docs/nlb/overview), [Health checks](https://www.datum.net/docs/nlb/health-checks), [NLB limitations](https://www.datum.net/docs/nlb/limitations-and-roadmap)

From the docs, read 30 Dec 2026, early access [D]:

- TCP and UDP pass-through, with a public address and generated hostname in each location (`us-central-1`, `us-east-1`,
  `us-west-1`).
- IPv6 addresses. IPv4 on request; a project's IPv4 quota is none by default.
- No firewall, no TLS termination, no failover between locations.
- Health checks are TCP only, every 5 s; one failed check takes an Instance out of rotation. Source address is preserved.
- A UDP datagram with more than 1392 bytes of payload is dropped.

What that means here:

| NLB fact | Effect on the race | Status |
|---|---|---|
| One address per location, no cross-location failover | The player has to be the failover. It is | Consistent with the draft |
| IPv4 only on request | A viewer without IPv6 can't reach a relay whose NLB has no IPv4 address | [?] Whether these NLBs have IPv4 |
| TCP health check on a separate port | A relay whose QUIC listener is down but whose TCP port accepts connections stays in rotation | [?] Which port is probed |
| 1392 byte UDP payload limit | QUIC packets have to fit | [?] Relay packet size setting not recorded |
| No firewall | Relay ports are open to the internet | [?] Confirm the relay needs no further restriction |

## 8. Adding a location

**Docs:** [Compute placement](https://www.datum.net/docs/compute/placement-and-scaling), [Configure an NLB](https://www.datum.net/docs/nlb/configuration), [Authoritative DNS](https://www.datum.net/docs/domain-dns/dns)

As described by the author [N]:

1. Add the location to the edge Workload's placements on Compute. That gives it a relay Instance and an NLB address.
2. Give the NLB address a name in Datum DNS.
3. Add the name to the player's relay list.

By default an NLB gets an address in each location where its backend Instances run ([Choose locations](https://www.datum.net/docs/nlb/configuration#choose-locations)) [D].
The steps as a whole have not been demonstrated. Compute serves three locations, so a fourth relay location depends on
Compute adding one.

## 9. Experiments and transcripts

None captured for this page. The only measurement in the draft is the single Chrome comparison in §4.

## 10. Limits and open questions

Design limits, from the author [N]:

- Racing costs one session per relay per viewer. Fine for three, impractical for a hundred. A larger deployment would let a
  GSLB return a shortlist and race that.
- A handshake is one sample. It does not measure bandwidth, packet loss, congestion or whether the relay has the stream.

Open [?]:

- 2.5 Which `moq-relay` version.
- 2.7 Which TCP port the NLB health check probes, and whether it reflects QUIC health.
- 2.16, 2.17 The relay config that sets the cluster links (§5).
- 2.19 Which Safari and iOS versions hang, and where.
- 2.23 The player code.
- §7 Whether these NLBs have IPv4 addresses, and what IPv4-only viewers get.
- §3 Late handshakes, timeout tuning, mid-stream UDP loss.

## 11. Sources

- Geoff Huston, [Privacy and DNS Client Subnet](https://blog.apnic.net/2024/07/23/privacy-and-dns-client-subnet/), APNIC
  blog, Jul 23 2024. Supports 2.1, 2.2.
- [RFC 9000](https://www.rfc-editor.org/rfc/rfc9000) QUIC, [RFC 9001](https://www.rfc-editor.org/rfc/rfc9001) TLS for QUIC,
  [RFC 8446](https://www.rfc-editor.org/rfc/rfc8446) TLS 1.3, [RFC 6455](https://www.rfc-editor.org/rfc/rfc6455) WebSocket,
  [WebTransport over HTTP/3](https://datatracker.ietf.org/doc/draft-ietf-webtrans-http3/). Support 2.10, 2.11.
- [RFC 1035 §7.4](https://www.rfc-editor.org/rfc/rfc1035#section-7.4) DNS caching. Supports 2.3.
- [shorts/istio reference §16.1](https://github.com/datum-labs/shorts/blob/main/shorts/istio/short-istio-reference.md#161-the-nlb).
  Supports 2.24 and §7.
- Datum docs, read 30 Dec 2026: [NLB overview](https://www.datum.net/docs/nlb/overview), [health checks](https://www.datum.net/docs/nlb/health-checks),
  [NLB limitations](https://www.datum.net/docs/nlb/limitations-and-roadmap), [ALB request handling](https://www.datum.net/docs/alb/request-handling),
  [Compute placement](https://www.datum.net/docs/compute/placement-and-scaling). Support 2.4, 2.7, 2.24, §6 to §8.
- [moq-dev/moq](https://github.com/moq-dev/moq) and its [clustering docs](https://doc.moq.dev/bin/relay/cluster). Support 2.5, 2.17, §5.
- The draft: `inbox/route-it-like-beckham/source.md`.

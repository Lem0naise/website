---
layout: post
title: "Stopping Denial-of-Wallet attacks with a tiny neural network"
date: 2026-12-11 12:00:00 +0000
author: Indigo Nolan
permalink: /blog/minimising-cloud-costs-neural-net
tags:
    - coding
image: "/assets/imgs/comp3226/cost-comparison.png"
---

> **TLDR:** I collaborated on a tiny per-request neural network that decides whether to process a HTTP request, rate-limit it, or give ita Proof-of-Work challenge. The neural net reduced simulated cloud bills by 13-19% compared to static Proof-of-Work, while keeping legitimate-user denial rates under 0.08%. You can read the [full paper here](https://notes.indigo.spot/Year_3/Web_and_Cloud_Based_Security_COMP3226/project/final/main.pdf).


Everybody knows about DDoS attacks. But if you run a website on serverless infrastructure (like Cloudflare Workers, AWS Lambda, or Vercel edge functions), you can run into a slightly different nightmare - an attacker doesn't have to knocn your site offline, they just have to keep hitting your most expensive endpoints until your cloud bill eats all your savings. This is known as a **Denial-of-Wallet** attack. 

For a group project for a Web and Cloud Based Security, alongside my teammates Mykyta Chursin, Alan Krazewski, and Yordan Angelov, we wanted to see if we could propose a solution to defence against these attacks, but without the usual tradeoff of ruining the experience for normal users (like, for example, Captchas). 

## Why the usual defences fall short

Most websites reach for one of two static defences when they start seeing automated abuse:

* **Per-IP rate limiting (token buckets):** Great in theory, pretty useless against modern bots. If an attacker rotates across a few thousand cloud IP addresses (AWS, Cloudflare, Vercel, etc.), per-IP rate limits barely touch them. Meanwhile, plenty of real people share a single public IP behind Carrier-Grade NAT (CGNAT) - mobile networks, uni halls, office Wi-Fi - so strict IP limits end up blocking legitimate users instead.
* **Always-on Proof of Work (like mCaptcha):** Instead of an annoying "click all the traffic lights" CAPTCHA, the server sends a small SHA-256 puzzle for the browser to solve before the request goes through. This genuinely hurts attackers because CPU time costs money, regardless of how many IPs they rotate through. The catch? Running it on *every* request adds noticeable latency for everyone, drains batteries, and actively punishes people on older or low-power mobile devices. Plus, you still pay edge invocation costs to issue and verify every single puzzle.

So you're stuck in an awkward trade-off. Rate limiting misses rotating bots and punishes shared IPs; static Proof of Work protects your origin server, but taxes every legitimate visitor and adds ~30% extra edge cost when you're not even under attack.

Our question was fairly simple: **instead of picking one static defence, can a tiny neural network score each incoming HTTP request on the fly and route it to the cheapest defence that actually works?**

## How the system works

We modelled an unauthenticated web app with four routes of wildly different compute costs: `home` (weight 1), `search` (10), `image` (50), and `export` (100). To ground the numbers in reality rather than arbitrary points, we priced everything using real marginal rates from Cloudflare Workers (at the edge) and AWS Lambda (at the origin). Serving an expensive `export` request at the origin costs roughly **12x more** than handling an edge invocation, so stopping a malicious request at the edge before it ever wakes up Lambda is where the real savings live.

Every incoming request passes through a lightweight Multi-Layer Perceptron (MLP) at the edge, which outputs a single abuse score between `0` and `1`. Based on two calibrated thresholds, the pipeline routes the request to one of three actions:

1. **Direct Process** - send it straight to the origin server.
2. **Rate Limit** - check it against a per-IP token bucket (HTTP `429` if empty).
3. **Proof of Work** - issue a stateless, signed SHA-256 client puzzle (HTTP `401`) that takes ~500,000 hashes on average to solve. Because the puzzle is signed, the server doesn't need to store any state and only runs two hashes to verify the answer.

To keep the defence honest, we locked in a hard constraint when calibrating the thresholds: **deny at most 1% of legitimate requests** across every traffic condition, and aim to admit fewer than 10% of attacks.

## Simulating realistic (and annoying) traffic

Evaluating this properly is tricky because you can't just grab a public dataset of real HTTP traffic with ground-truth "malicious vs. benign" labels. And if you just throw simple Poisson traffic at your server, everything looks unrealistically smooth.

Inspired by the *StopGuessing*[^stopguessing] paper, we built a population-based traffic generator that mixes five types of legitimate users (normal visitors, retry-heavy users, CGNAT users sharing a small IP pool, low-power mobile devices, and even 1% benign clients with malformed headers) with three kinds of attackers rotating across 2,000 cloud IPs:

* **Optimal:** hammers the two expensive endpoints (`image` and `export`) 80% of the time.
* **Evasive:** blends in by using the exact same endpoint mix as normal users and mixing desktop/mobile headers.
* **Manipulation:** pulses its traffic up and down in a 30-second square wave to try to throw off adaptive thresholds.

We also tested a **Bursty** scenario using a Markov-modulated Poisson process (MMPP), because real internet traffic tends to arrive in ugly spikes rather than a polite, steady stream.

![Traffic arrival patterns showing Poisson vs bursty MMPP](/assets/imgs/comp3226/traffic_300s_single_column_v3.png)

Comparison of steady Poisson traffic against increasingly bursty Markov-modulated Poisson processes over a 300-second run.
{: .caption}

Mykyta built a live Node.js HTTP test server with all the defences implemented for real, which we used to measure actual server CPU times and puzzle hashing speeds. Running all our 300-second experiments live across multiple seeds would have taken over 33 hours, though, so we paired it with a deterministic event-driven JavaScript simulator using the exact same rules - letting a 5-minute trace finish in about 0.1 seconds.

## Building (and shrinking) the neural network

My main focus on the project was implementing the per-request MLP classifier, porting the trained model from Python (`scikit-learn`) into zero-dependency JavaScript so it could actually run inside the Node.js server and simulator, and running the four-way benchmarks.

Because the threat model is an *unauthenticated* HTTP server, the model only gets to see things observable at the edge - no login history, no client-side mouse tracking, and obviously none of the simulator's hidden labels. We grouped the inputs into four buckets:

* **Request characteristics (11):** log body size, target route, browser family, whether an `Accept` header is present.
* **Source-IP history (8):** gap since last request, request counts over the last 1/10/60 seconds, how often this IP hits expensive routes or repeats the same route.
* **Wider 10-second traffic context (7):** overall request rate, arrival burstiness, how many distinct IPs showed up in the last 10 seconds, and what share of traffic is hitting expensive routes.
* **Reference-origin pressure (2):** estimated queue length and worker utilisation on a label-free reference queue.

To make sure the JavaScript port wasn't drifting from Python, we wrote automated parity tests checking the exact floating-point scores - the maximum difference between Python and JS was under `1.8 × 10⁻¹⁵`. Even better, when I benchmarked `mlp_policy.js` over 20,000 requests in Node.js, a single forward pass took about **0.92 microseconds**. At Cloudflare Workers pricing, that's roughly `0.00011 mUSD` per 1,000 requests - effectively free.

### The surprising feature-ablation result

One of the most interesting things that came out of testing nested feature sets (16, 19, 26, and 28 inputs) was that **the best classifier on paper wasn't actually the best defence in practice**.

Adding the 10-second wider traffic context (`MLP-26`) was by far the biggest win, jumping mean held-out attack recall from **47.9% to 65.6%** (and evasive attack recall from **9.5% to 41.6%**). Without that wider window, rotating cloud bots look almost indistinguishable from first-time visitors.

However, adding the two extra server-queue features (`MLP-28`) gave slightly higher diagnostic recall, *but* made the model trigger-happy during legitimate traffic spikes. On the bursty workload, `MLP-28` mistook normal bursts for attacks and threw Proof-of-Work challenges at **31.7%** of benign users (pushing p95 latency to nearly a full second). Dropping those two features and sticking with `MLP-26` cut benign Proof-of-Work challenges on bursty traffic all the way down to **3.78%**, with p95 latency dropping to **39.1 ms**. Sometimes less context really is better.

## The results

We ran a matched four-way comparison across 10 held-out test seeds (completely separate from the seeds used for training and threshold calibration) comparing **Direct Process**, **Rate Limit**, **Static PoW**, and **Neural Net (MLP)** under both constant and pulsed attacks.

![Infrastructure cost comparison across all four defences](/assets/imgs/comp3226/cost-comparison.png)

Marginal infrastructure cost per 1,000 requests (in milli-USD) across all four attack scenarios under constant and pulsed attacks.
{: .caption}

The neural network policy came out cheapest in every single scenario:

* **Constant attacks:** `0.852–0.919 mUSD` per 1,000 requests - **13.4–18.9% cheaper than static PoW**, and **16.8–42.2% cheaper than direct processing or rate limiting**.
* **Pulsed attacks:** the gap over static PoW widened to **19.4–20.7%**, because the MLP stops challenging people as soon as the attack wave ends.
* **No attack at all (`benign_only`):** the MLP added just **+0.75%** cost overhead over doing nothing, compared to **+29.5%** for static PoW.

It's also worth looking at *why* the static baselines struggled so much on security and user experience:

![Attack admission rate vs legitimate denial rate](/assets/imgs/comp3226/admission-vs-denial.png)

Attack admission rate (left, lower is better) and legitimate request denial rate (right, capped at 1%) under constant attack.
{: .caption}

Because attackers rotated across 2,000 cloud IPs, **static rate limiting admitted 100% of attacks in every single scenario**, while still managing to block 0.15–0.33% of innocent CGNAT users. Worst of both worlds!

Meanwhile, **static PoW** blocked over 93% of attacks, but forced *every* real user through a puzzle - adding ~1.7 seconds to p95 latency and causing **1.68–1.96%** of low-power mobile devices to time out and get denied.

The **MLP policy** sat right in the sweet spot:

* Kept overall legitimate denial at **≤ 0.08%** (and CGNAT denial ≤ 0.33%).
* Cut low-power device denial down to **0.04–0.83%**.
* Slashed p95 added latency from 7.5–19.2 seconds (origin overload under direct processing / rate limiting) and 1.7 seconds (static PoW) down to **266.9 ms** on optimal, **0.0 ms** on evasive and manipulation, and **941.0 ms** on bursty.
* Met our `< 10%` attack admission target on optimal (9.45%), manipulation (8.63%), and bursty (7.44%).

![How the MLP routes benign vs attack requests](/assets/imgs/comp3226/mlp-routing.png)

Proportion of benign requests (left) and attack requests (right) routed by the MLP to direct processing, rate limiting, and Proof of Work.
{: .caption}

You can see the one clear weak spot in that chart: **evasive attacks**. Under `MLP-28`, 27.5% of evasive attack requests slipped past Proof of Work because they deliberately mimic normal users' route distributions and headers (though `MLP-26` did notably better there at 9.44%).

## Caveats and what comes next

I'm genuinely really happy with how this turned out, especially seeing a 450-parameter neural net run in under a microsecond in plain JavaScript and beat static defences across the board. That said, it's a university research project, so there are a few obvious caveats to keep in mind:

* **Synthetic traffic:** everything was evaluated on our StopGuessing-inspired generator. Real production traffic is messier (though it also gives you richer signals to train on).
* **Static attackers:** our simulated bots don't actively probe the model and retrain themselves to evade it.
* **Simplified cloud pricing:** we modelled marginal Cloudflare Workers + AWS Lambda compute/invocation costs, leaving out fixed plans, caching, autoscaling, and egress fees.

Still, `mlp_policy.js` is already self-contained and ready to drop into a Node.js server. With real traffic logs and a bit of adaptive puzzle difficulty for well-funded attackers, selective edge defence feels like a much kinder alternative to slapping a heavy Proof-of-Work wall in front of everyone on the internet.

If you want all the maths, tables, ablation numbers, and references, you can [read the full paper (PDF)](/assets/papers/minimising-cloud-infrastructure-costs.pdf).

[^stopguessing]: Tian, Y., Herley, C., & Schechter, S. E. (2020). *StopGuessing: Using Guessed Passwords to Thwart Online Password Guessing*. IEEE Security & Privacy.

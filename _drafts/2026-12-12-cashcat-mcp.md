---
layout: post
title: "CashCat 1.0 and bringing your own AI"
date: 2026-12-12 12:00:00 +0000
author: Indigo Nolan
permalink: /blog/cashcat-1-mcp
image: /assets/imgs/cashcat-budget.png
tags:
    - coding
manual_related:
    - /cashcat-open-banking
    - /blog/monetising-cashcat-lemonsqueezy-supabase
    - /blog/cashcat-on-android-and-ios-mobile-capacitor
---

When I [last wrote about CashCat](/blog/monetising-cashcat-lemonsqueezy-supabase), I was working out how to charge for it. I had settled on a free plan with limits on importing and exporting, and a paid subscription to remove them.

Quite a lot has changed since March. CashCat 1.0 is out, imports and exports are now unlimited on the free plan, and you can connect your own AI assistant through an MCP server. The budgeting tools work without connecting your bank.

## A budget you can actually assign

CashCat now brings zero-based budgeting, statement imports and an AI connection into the same application. Zero-based budgeting means giving the money you have a job, whether that's rent, groceries or savings, until there's nothing left to assign.

I've added recurring payments for bills, split receipts for purchases that belong in several categories, and the ability to carry unspent money forward. There are also account balance adjustments for when the figure in CashCat needs correcting.

These are fairly ordinary budgeting features, but they matter when you're trying to keep a budget going beyond the first enthusiastic week. A supermarket receipt can contain dinner, cleaning supplies and a birthday present. A bill keeps coming back next month. The software needs to accommodate that.

## Bring your own assistant

The biggest new addition is **Connect AI**. You can connect a trusted assistant to CashCat for free through its MCP server.

MCP is the Model Context Protocol. In this case, it gives an assistant a structured way to interact with CashCat. The connection lives alongside the budgeting interface, so you can choose how you want to work with your finances.

For example, a spending report is a useful place to start. You might ask an assistant to explain how your spending changed between two months, or help you understand which categories account for most of it. Those are examples of the questions I want this connection to make easier.

There's also a read-only key option for spending reports. That distinction matters to me. Someone who wants help understanding their spending should be able to choose a connection that cannot change their records.

The release also fixes sign-in for assistants using CashCat's recommended OAuth scopes. Getting a connection working reliably is part of the feature, even if it makes a less exciting release note than “connect your AI”.

## Imports still need a review step

In my [Open Banking post](/cashcat-open-banking), I wrote about the difficulty of finding affordable access to automated bank feeds. CSV imports were the practical alternative, with all the inconsistencies in bank statement formats that came with them.

That route has become a much bigger part of CashCat. You can now preview a statement import and check for duplicate payments and transfers before saving it.

Duplicate matching also accounts for purchase and settlement dates differing by up to three days. A transaction that appears on one date in an export and another date later shouldn't quietly become two purchases.

Once payments are imported, there's a guided review flow. You can check them one at a time, or correct matching unreviewed payments from the same vendor. That makes it easier to deal with a run of similarly categorised transactions without repeatedly making the same correction.

The API import limit is now up to 1,000 transactions per import, too.

## A few less visible fixes

Some of the work behind 1.0 is about keeping the numbers consistent as the amount of data grows.

Accounts with more than 1,000 transactions now have corrected balance calculations. “Load More” shows payments and transfers together without changing the monthly total. Loading another page of history should only change what you can see.

On the API side, I've standardised `cashcat_get` responses to use the `data` field. A consistent response shape makes integrations easier to work with, including the assistant connection.

## Changing my mind about the free plan

My earlier monetisation post spent quite a lot of time explaining why I limited imports and exports. CashCat 1.0 changes that decision.

CSV imports and CSV or JSON exports are now unlimited on the free plan. Connecting a trusted AI assistant is free as well. You can use every core budgeting feature without a bank connection.

The paid plan is now called **CashTiger**, at **£2.99 a month or £29.99 a year**, for unlimited accounts and advanced analytics.

That is a different balance from the one I described in March. Importing your statements, reviewing your payments and getting your data back out are part of the everyday budgeting workflow. I want the free application to support that workflow properly.

## Finally, 1.0

The 0.15 web release introduced much of this work, including Connect AI, guided review, recurring payments and split receipts. Version 1.0 brings it together, alongside fixes to assistant sign-in and transaction loading.

I'm particularly interested in how people use the MCP connection alongside the ordinary interface. Some tasks suit a conversation, and others are easier when you can see the whole budget in front of you. CashCat now gives you both.

You can try it at [cashcat.app](https://cashcat.app).

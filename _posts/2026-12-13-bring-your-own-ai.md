---
layout: post
title: "Bring Your Own AI"
date: 2026-12-13 01:00:00 +0000
author: Indigo Nolan
permalink: /blog/bring-your-own-ai
image: /assets/imgs/cashcat-budget.png
tags:
    - coding
    - essay
manual_related:
    - /cashcat-open-banking
    - /blog/monetising-cashcat-lemonsqueezy-supabase
    - /blog/cashcat-on-android-and-ios-mobile-capacitor
---

When I [last wrote about CashCat](/blog/monetising-cashcat-lemonsqueezy-supabase) in March, I was seeing if I could make any money off it. The answer, unfortunately, was no. So, there was a small (long) hiatus in releases. I even found that I stopped using my own app for budget tracking, and since I had built it for myself initially, that was a clear sign that the app was no longer solving the problem I was trying to solve in the first place. 

I wrote [in February](/cashcat-open-banking) that I thought it was better to force users to do manual entry of transactions, as this forced a more thoughtful approach to budgeting. I was wrong. Conceptually, yes, this makes sense, but practically, simply nobody has the time, and the last thing I want to do is make my product a slog and a chore, least of all for myself. 

After going on holiday, I had a bit of motivation to restart work, after finding that I was spending much more frivolously now that I was tracking less and less. CashCat 1.0 is now out! I added a bunch of features that I've been missing, such as recurring payments for bills, and split receipts for purchases that belong in several categories. 

The headline feature, however, is that you can now connect your own AI assistant through an MCP server, and allow it to summarise and manage your budgeting for you.

Now, I wrote in July last year about [the trend of AI chatbots taking over all our software](/blog/stop-putting-ai-everywhere). So, adding AI integration to my flagship project may seem like the move of a hypocrite. I acknowledge this, and I think there are a couple of reasons I've changed my mind. I think above all, the state of AI has changed significantly over the last 18 months. Models are so much better, hallucinations are much reduced, and they can more reliably use tools and skills. I think it's important to note that all I've done is simply allowed users to choose to bring their own chatbots, if they so desire. I think this, as opposed to forcing mandatory AI, is actually creating more freedom in software, not less.

## Model Context Protocol (MCP)

In CashCat, for example, a spending report is a very useful feature. You can ask an assistant to explain how your spending changed between January and July, or help you understand which vendors or categories account for most of it.

The way this works is using something called the Model Context Protocol (MCP). An MCP server is essentially a wrapper around an API, where you list a set of tools that correspond to common actions in your app that you might normally do via the UI (such as assigning to the budget, adding a transaction, or deleting a category).  When you connect this with an AI agent, this allows the agent to interact with your API cleanly, interpreting your natural language commands. 

In my [Open Banking post](/cashcat-open-banking), I wrote about the difficulty of finding affordable access to automated bank feeds, which was a feature that lots of people said they missed in CashCat. Plain CSV or PDF imports were the practical alternative, but that came with all the inconsistencies in bank statement formats. So, an agent can now parse whatever messy CSV/PDF your bank gives you, and then feed it straight into CashCat, pre-cleaned.

## Bringing your own AI 

Now, I think that I much prefer the format of Bring-Your-Own-AI, rather than a built-in chatbot, for a multitude of reasons. Having used T3 Code a lot in the last few weeks, every time a service has an MCP or an accessible API, I thank my heavens, and let my agents do most of the setup, so I don't have to learn or navigate the UI of yet another SaaS. Because why not? What is a UI, if not just an aid for the users to get to your features? What is the problem, if a new technology arises that some people view as an alternative to a UI, which can just get you to your results quicker?

This also reduces the onus on developers to build and maintain their own AI features, shifting the responsibility onto the person using the AI, which I think is another step in the right direction. This encourages both technical thinking and also open-system design. Why should somebody already paying for an AI subscription pay for another one inside CashCat just to cover my AI bills? Why should CashCat choose which model its users interact with? 

![](/assets/imgs/pokemcp.webp)
Here's an example of me asking my agent (Poke) about CashCat
{: .caption}

## Human-in-the-loop

Now, I have kept my view that we shouldn't let AI loose on systems without a human there to, primarily, take responsibility if things go wrong. 
 
If your assistant imports a transaction via MCP, it's flagged so that if you later want to review it to make sure the category, date, amount, etc. are correct, you can change it at any point. You have to decide what you're comfortable letting an LLM touch - which is why I think letting users bring their own AI allows them to decide exactly how much they want to keep themselves in the loop.


## Changing my mind about the free plan

In my [monetisation blog post](/blog/monetising-cashcat-lemonsqueezy-supabase), I spent quite a lot of time explaining why I limited imports and exports, and my strategy behind trying to earn some money. CashCat 1.0 changes that decision.

CSV imports and CSV/JSON exports are now unlimited on the free plan. Connecting an AI assistant is free as well.

The paid plan still exists, now called **CashTiger** (yes, I think I'm funny), at a much cheaper **£2.99 a month or £29.99 a year**. It gives you features like unlimited bank accounts, and some advanced analytics. 

## Finally, 1.0

I'm very proud to release CashCat out of beta, into the world. I am not expecting it to achieve widespread usage or acclaim, and I'm still mostly building it for myself. I'm not much of a marketer, and I know I have to work on that skill if I ever want to make one of these projects successful some day. 

I'd be particularly interested in how people use the MCP connection alongside the normal UI. Do you find you never use the UI again? Or do you only use the MCP when you're importing a large PDF or a receipt? Let me know!

You can try it at [cashcat.app](https://cashcat.app).

P.S: I still think we should stop putting AI everywhere. Just give me an MCP server, and let me bring my own context. 



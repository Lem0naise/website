---
layout: post
title: "Bring Your Own AI is the future"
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

I wrote in July last year about [the trend of AI chatbots taking over all our software](/blog/stop-putting-ai-everywhere). So, adding AI integration to my flagship project may seem like the move of a hypocrite. I acknowledge this, however, I think there are a couple of reasons I've changed my mind. Above all, the state of AI has changed significantly over the last 18 months. Models are so much better, hallucinations are much reduced, and they can more reliably use tools and skills. It's also just as important to note that all I've done is simply allowed users to choose to bring their own chatbots via an MCP server, if they so desire. This, as opposed to forcing mandatory AI, will actually create more freedom in software, not less.

When I [last wrote about CashCat](/blog/monetising-cashcat-lemonsqueezy-supabase) in March, I was seeing if I could make any money off it. The answer, unfortunately, was no. So, there was a small (long) hiatus in releases. I even found that I stopped using my own app for budget tracking, and since I had built it for myself initially, that was a clear sign that the app was no longer solving the problem I was trying to solve in the first place. 

I recently picked it back up to improve that, and so today I'm releasing CashCat 1.0. The headline new feature is that you can now connect your own AI assistant through an MCP server, and allow it to summarise and manage your budgeting for you.

## Model Context Protocol (MCP)

In CashCat, a spending report is a very useful feature. You can now ask an assistant to explain how your spending changed between January and July, or help you understand which vendors or categories account for most of it.

The way this works is using something called the Model Context Protocol (MCP). An MCP server is essentially a wrapper around an API, where you list a set of tools that correspond to common actions in your app that you might normally do via the UI (such as assigning to the budget, adding a transaction, or deleting a category).  When you connect this with an AI agent, this allows the agent to interact with your API cleanly, interpreting your natural language commands. 

In my [Open Banking post](/cashcat-open-banking), I wrote about the difficulty of finding affordable access to automated bank feeds, which was a feature that lots of people said they missed in CashCat. Plain CSV or PDF imports were the practical alternative, but that came with all the inconsistencies in bank statement formats. 

So, now an agent can parse whatever messy CSV/PDF your bank gives you, and then feed it straight into CashCat, pre-cleaned. And this doesn't rely on me having carefully prompt-engineered my chatbot to support this - you can simply let your agent interact with CashCat however you like.

## Bringing your own AI 

I think that I much prefer the format of Bring-Your-Own-AI rather than a built-in chatbot for a multitude of reasons. Having used T3 Code a lot in the last few weeks, every time a service has an MCP or an accessible API, I thank my heavens, and let my agents do most of the setup, so I don't have to learn or navigate the UI of yet another SaaS. Because why not? What is a UI, if not just an aid for the users to get to your features? What is the problem, if a new technology arises that some people view as an alternative to a UI, which can just get you to your results quicker?

Adding an in-app chatbot adds a sort of 'AI Tax', where the prices for subscriptions are hiked and implicitly cover the company's AI costs. But what if you didn't want to use AI? Letting users choose how much they want to use AI is a much healthier way to integrate AI into our daily life. It also reduces the onus on developers to build and maintain their own AI features, shifting the responsibility onto the person using the AI. This encourages both technical thinking and also open-system design. Why should somebody already paying for an AI subscription pay for another one inside CashCat just to cover my AI bills? Why should CashCat choose which model its users interact with? 

![](/assets/imgs/pokemcp.webp)
Here's an example of me asking my agent (Poke) about CashCat
{: .caption}

A privacy-conscious user of CashCat could choose to have a local LLM read over their transaction history. A user who is less fussed about privacy and more concerned about squeezing budgeting tips and insights out of CashCat could feed their budget into a frontier LLM. 

## Cross-app context

Depending on how you use your agent, another massive advantage of BYOAI is that you can share context across apps. Your personal agent may already have access to your calendar, your notes, your email, and your holiday plans. This means that you can plan your holiday in one place, and just add your finances (ie CashCat) as a single element of the plan, without having to over-think it.

## Human-in-the-loop

Now, I have kept my view that we shouldn't let AI loose on systems without a human there to, primarily, take responsibility if things go wrong. 
 
If your assistant imports a transaction via MCP, it's flagged so that if you later want to review it to make sure the category, date, amount, etc. are correct, you can change it at any point. You have to decide what you're comfortable letting an LLM touch - which is why I think letting users bring their own AI allows them to decide exactly how much they want to keep themselves in the loop.

I still think we should stop putting AI everywhere. Just give me an MCP server, and let me bring my own context. 

--- 

## PS: What else is new in CashCat?

I'm very proud to release CashCat out of beta, into the world. I am not expecting it to achieve widespread usage or acclaim, and I'm still mostly building it for myself. I'm not much of a marketer, and I know I have to work on that skill if I ever want to make one of these projects successful some day. 

In my [monetisation blog post](/blog/monetising-cashcat-lemonsqueezy-supabase), I spent quite a lot of time explaining why I limited imports and exports, and my strategy behind trying to earn some money. CashCat 1.0 changes that decision. CSV imports and CSV/JSON exports are now unlimited on the free plan. Connecting an AI assistant is free as well.

The paid plan still exists, now called **CashTiger** (yes, I think I'm funny), at a much cheaper **£2.99 a month or £29.99 a year**. It gives you features like unlimited bank accounts, and some advanced analytics. 

I'd be particularly interested in how people use the MCP connection alongside the normal UI. Do you find you never use the UI again? Or do you only use the MCP when you're importing a large PDF or a receipt? Let me know in the comments below!

You can try it at [cashcat.app](https://cashcat.app).






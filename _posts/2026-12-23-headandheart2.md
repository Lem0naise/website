---
layout: post
title: "Turning Head & Heart into a real website"
date: 2026-12-23 11:15:00 +0100
author: Indigo Nolan
permalink: /blog/head-and-heart-real-website
tags: coding
manual_related: 
    - /headandheart
    - /blog/rating-systems-head-and-heart-and-favourites-me
    - /favourites-me
image: /assets/imgs/headandheart.webp
excerpt: "I broke my own rule, designed a 2D rating dial and added social features without destroying my site."
---

In [Part 1](/favourites-me) of this blog series, I drew a very confident line in the sand. Head & Heart would have no accounts, nothing server-side, local-first only. I even braved the horror of the Google Cloud Platform console so that I could make a CSV file sync through your personal Google Drive and not through my database.

Well, I broke my rule.

*This is Part 4 of a 4-part post: [Part 1](/favourites-me) - [Part 2](/blog/rating-systems-head-and-heart-and-favourites-me) - [Part 3](/headandheart).*

---

For the past few months, [Head & Heart](https://headandheart.app) has been transforming from a very over-engineered spreadsheet replacement into an *actual website that other people use* (the badge of honour for all webdevs). This revamp in development was inspired by my friend [Kai Patel](https://kaipatel.me) who has helped me run actual user testing, bend and break my own rules, and realise that building a tool for yourself, and an actual product for other humans, are two very different things. 



## Breaking my #1 rule

Local-first is a wonderful philosophy up until the moment you want two things: (1) cross-device sync, and (2) friends.

1) was something I wanted for myself anyway after manual Google Drive CSV syncing became a hassle, but Kai convinced me that 2) was a worthwhile enough endeavour to push past my initial insistence on local-first storage. Asking a stranger to authorise a Google Drive sync just to remember whether they liked a movie they logged on their laptop is a great way to guarantee that nobody ever uses your site. 

So, I bit the bullet, and Head & Heart now runs on **Convex**. 

I don't actually feel guilty about breaking my Part 1 rule - because the rule wasn't really 'no servers' or 'no databases'. The principle was more that "you should own your own data". So I've avoided lock-in at every possible point. You can export your entire library to CSV whenever you want. Better yet, moving to a proper backend now lets us fix the other half of the equation - importing your data *in*. Previously, importing a big Letterboxd or Goodreads export was incredibly slow and clunky. Now, we have an importer that will instantly import from any competitor's CSV, and then backfill all the posters, details, and metadata in the background from APIs. 


## A 2D rating you can actually read

One of the hardest problems I've found with our two-axis rating isn't actually the logic, it's the UI. In the original version of the site, showing a Head & Heart score meant literally writing `Head: 4 Heart: 5` under every review. That was way too cluttered. I then progressed to symbols, small numbers, and then an averaged score out of 5 prominently. This worked for a while, until I suddenly realised that this undid the entire point of [Part 2](/blog/rating-systems-head-and-heart-and-favourites-me). Putting a single number next to a film immediately pulls your brain back into 1 dimensional thinking, where the differences between Head and Heart flatten back into a meaningless `3/5`. 

So, I killed this, and replaced it with a segmented dual-arc dial instead:

![The dual-arc dial](/assets/imgs/headandheart2/dial-closeup-svg.png)
The dual-arc dial
{: .caption}

The left half of the dial represents 'Head' and the right half represents 'Heart'. Now a lopsided dial can convey a visual meaning of 'guilty pleasure' or 'brilliant film I wouldn't recommend to anybody' without a word of explanation.

Of course, this does leave another headache in onboarding - what happens when you import 400 star-ratings from Letterboxd? Well, you can edit each of the ratings and turn them into Head & Heart, that works, but it's a tall order. So, there's now a re-rating queue you can visit in settings any time. You can chip away at your backlog a few films at a time whenever you have five minutes to spare. Also, you don't need to if you don't want to! You can keep all your past ratings in 5-star or /10 formats, and just use the Head & Heart system going forward - nothing will break and everything is compatible.

## Adding 'social' elements without becoming Goodreads

Another aspect of my original design was privacy. Your reviews were yours-only by default. I don't like one-liner jokes masquerading as reviews, or for that matter the pressure to perform for strangers!

At the same time, however, connecting with your *actual* friends and seeing what they thought of a film is genuinely useful and fun. So, when Kai and I built the friend system, we designed it around a non-intrusive and opt-in vision. 

![Friends who rated](/assets/imgs/headandheart2/friendswhorated.png)
The view on a movie your friend has watched too
{: .caption}

You can even sort your friends' ratings by 'rating difference' - which is the best way to discover which of your friends has the opposite taste to you and to get some recommendations. 

Owned public reviews is one of my favourite additions that I made. If you do decide to write a proper review you're proud of, you can opt in to publish that review at a stable public URL. At that URL, you can export an RSS feed, and even a public JSON, so you can pull your Head & Heart reviews straight onto your personal website! I love the open web. 



## Some other features that people asked for

Once two or three people actually started using the site, it became painfully obvious where my 'statistics nerd' assumptions clashed with most people's behaviour of consuming media. 

Some features that came directly from user feedback:

* Did Not Finish status. Sometimes you 'finish' a book but it was so bad that it resulted in you either having to delete it from in progress, or giving it a brutal 0/0 review - which felt harsh.
* 'Pick for me' from your wishlist
* Public lists: allowing you to make custom lists for genre or topic and share them with friends!
* Goals: things like '10 books in 2026' are always fun
* Wrapped: Every app seems to add a yearly wrapped nowadays, so why shouldn't Head & Heart?

![](/assets/imgs/headandheart2/wrapped.png)
2026 Wrapped 
{: .caption}


Looking back at my original Excel spreadsheet from summer 2024, it's slightly surreal to see just how far this went. What started as a simple TypeScript weekend mockup to scratch my own itch has now turned into a fully-fledged mobile and desktop website. It's still very much a small passion project, but for the first time it feels like something I'd happily invite other people to. 

If you want to give it a spin, import your Letterboxd/Goodreads history at [headandheart.app](https://headandheart.app)!

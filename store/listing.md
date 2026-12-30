# App Store page

The **App Store page** workflow on GitHub reads this file and `app-store.json`, and fills in App Store Connect. It never submits the app.

- **Name (30 max):** Maze Mind Game
- **Subtitle (30 max):** Outsmart hounds that learn
- **Second category:** Entertainment
- **Category:** Games, with Action and Strategy
- **Keywords (100 bytes max):** fox,chase,labyrinth,hedge,habit,predict,brain,think,escape,arcade,offline,garden,bluff,swipe,night
- **Promotional text (170 max):** The hounds learn how you turn. Build a habit, let them count on it, then go the other way. Gather moonberries and keep the pack guessing.
- **Price:** free, in every country except mainland China and Vietnam, which want a local licence for games
- **Copyright:** the year and the owner's name, in `app-store.json`
- **Links:** in `app-store.json`
- **Screenshots:** `store/screenshots/6.9-inch` and `6.3-inch`. Show the game being played

## Description
You are a fox gathering moonberries in a hedge maze. The hounds study how you turn and run to where they expect you. Build a habit, then break it.

Paw prints show where the pack thinks you will go. Turn the other way when they are sure, and they get lost for a moment.

- Hounds that learn from your own turns
- Nights that get trickier, with new hounds and fewer clues
- A shadow you can send down the route they expect
- A report after each night on the habits they found

Free to play, with ads and optional purchases. What the hounds learn stays on your iPhone, and you can make them forget it.

## Notes for App Review
No account is needed. Progress is stored on the device.

How to see the main idea: press Play and swipe to run. Turn the same way a few times. Purple paw prints then show the route the hounds expect, with a percentage. Swipe another way when they are sure and they get lost for a moment. After each night, a report shows the habits they noticed.

The learning runs only on the device, from the turns made in the game. It uses no online or AI service and sends nothing. To clear it, pause and press "Make the pack forget me".

Ads: a banner on the start screen only, and a full-screen ad between rounds, never during play. An optional video gives one more life, once per run. "Privacy and ads" in the game has the privacy policy, the ad choices and a way to report an ad.

Purchases: TO FILL IN

## Before this is sent
- Replace "TO FILL IN" above with what the purchases are and where to find them. Until then the workflow leaves the review notes out.
- List the purchases in `app-store.json`, with a picture of the shop in `store/shop.png`. Pulse Chain's file shows how.
- Check that the ads and purchases above match the finished build, and say in the description what has to be paid for (rule 2.3.2).
- If anything bought has a random result, change `lootBox` in the age rating to true.

## Age rating
The answers are in `app-store.json`, and are sent only once `ageRatingConfirmed` is true. Hounds chase and catch a cartoon fox, with no blood or injury, so cartoon violence is "infrequent". Advertising is "yes". Everything else is "none" or "no".

## App privacy answers
Apple has no API for these, so they are entered by hand in App Store Connect, under App Privacy. The game itself collects nothing. These are for the version with AdMob ads and come from [Google's list](https://developers.google.com/admob/ios/privacy/data-disclosure).

- **Do you collect data?** Yes
- **Data types:** Coarse Location, Device ID, Product Interaction, Advertising Data, Crash Data, Performance Data
- **Used for:** Third-Party Advertising and Analytics, for each of them
- **Linked to the user:** Crash Data no, the others yes
- **Used to track the user:** No, if ads are non-personalised and the app never asks for tracking permission. Before answering, compare this with the privacy report Xcode makes for the finished build.

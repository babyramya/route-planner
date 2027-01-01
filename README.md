# AI Delivery Route Planner

**Live link:** https://route-planner-my-project-5234.vercel.app

![The route planner, with a list of stops on the left and a map of three drivers' routes on the right](docs/screenshot.png)

A web app that helps a dispatcher spot late deliveries and fix them. It shows each driver's stops on a map and in a list. When a route has late stops, the dispatcher can ask for a better order, then approve or reject it.

**All the data is made up.** The drivers, customers, street numbers and delivery times are invented. The Atlanta street names are real, and the map positions are approximate.

## Features

- A map with each driver's route in its own color
- A list of stops grouped by driver, with a driver filter
- Late stops marked in red and in words, such as "16 min late"
- Totals for stops, late stops and late minutes
- Suggestions for a better stop order, with late minutes before and after
- Approve, reject and undo
- A simple local helper that takes over if the AI is not available
- Works with a keyboard and on a phone

## Tech used

- React and TypeScript, built with Vite
- React Leaflet, with map images from OpenStreetMap
- Google Gemini for the AI suggestions
- A Vercel function that calls Gemini, so the API key never reaches the browser
- Vitest for tests and ESLint for code checks

## How to run it

You need a recent version of [Node.js](https://nodejs.org).

```sh
npm install
npm run dev
```

This runs the app without the AI, so suggestions come from the local helper.

To use the AI as well:

1. Get a Gemini API key from [Google AI Studio](https://aistudio.google.com).
2. Create a file called `.env.local` with this line:

   ```
   GEMINI_API_KEY=your-key-here
   ```

3. Run `npx vercel dev`. It asks you to sign in to Vercel and link a project.

Never commit `.env.local`. Git already ignores it. For the live site, add the same key in the Vercel project settings.

Other commands:

```sh
npm run build   # check types and build
npm run lint    # check the code
npm run test    # run the tests
```

## How AI suggestions are checked

The AI only suggests an order. Before the dispatcher sees it, the app checks that:

1. The answer has a list of stops and a reason.
2. Every stop belongs to this driver.
3. No stop is missing or repeated.
4. The new order has fewer late minutes. The app works out the arrival times itself and does not trust the AI to do it.

If a check fails, or the AI is busy or slow, the local helper tries moving one stop at a time and keeps the best result. Its answer goes through the same route checks. The app always says whether a suggestion came from the AI or the local helper.

Nothing changes until the dispatcher clicks **Approve**, and **Undo** brings the old route back.

The reason is written by the AI, and the app does not check that it is true. The late minutes shown next to it are worked out by the app.

## Limits

- Each visitor can ask the AI about 5 times a minute. After that, the local helper is used. The count is kept in memory, so it can reset and is not strong protection against abuse.
- Travel times are estimates. They do not use real roads or traffic.
- Changes are not saved. Reloading the page starts again.

## What I'd add next

- Real road distances and traffic
- Saved routes
- Moving a stop from one driver to another
- A stronger limit on AI requests, shared by every copy of the server

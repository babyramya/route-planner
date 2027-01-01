# Route Planner

An AI delivery route planner for dispatchers. It has:

- A map of the delivery stops
- A list of stops grouped by driver
- Late stops shown in red
- AI suggestions the dispatcher can approve, reject or undo

## Stack

- React 19 with TypeScript, built with Vite
- React Leaflet 5 for the map (with `leaflet` and `@types/leaflet`)

## Commands

- `npm run dev`: start the dev server
- `npm run build`: type-check and build
- `npm run lint`: run ESLint
- `npm run test`: run the Vitest tests once

## Workflow

- Run `npm run build` after every change and fix any errors before finishing.
- Once the project has tests, run them after every change too.
- Ask before adding any package, including dev dependencies.

## Code

- Never use `any`. Define proper types, or use `unknown` and narrow it.
- Keep components small, with one clear job each.
- Write simple, readable code. Prefer the obvious solution over a clever one.

## Data and security

- Use sample data only. No real customer, driver or address data.
- Never put API keys or other secrets in frontend code. This includes `VITE_` environment variables, which Vite bundles into the browser code.

## AI suggestions

- A suggestion changes a route only after the dispatcher approves it.
- Undo restores the state from before the approval or rejection.

## Accessibility

- Use semantic HTML: real buttons, lists, headings and labels.
- Everything must work with a keyboard, with visible focus.
- Do not rely on color alone: late stops are red and also say "Late" in text.
- Information shown on the map must also be available in the stop list.

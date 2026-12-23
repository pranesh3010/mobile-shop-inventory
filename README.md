# Mobile shop inventory

A stock and repair tracker for a small mobile accessories shop, made with my father's shop in mind. It runs in a phone or computer browser.

**Live demo:** https://pranesh3010.github.io/mobile-shop-inventory/ (made-up sample data)

## The problem

A small shop sells many low-cost items, such as cables, screen guards and chargers. It is easy to notice too late that something has run out, or to lose track of a phone left for repair. This app keeps both in one place and suggests what to reorder.

## Features

- **Stock:** add products with photos, record sales and new stock, and correct a count.
- **Safe numbers:** stock cannot go below zero, and half items, blank names and repeated SKUs are refused.
- **Reorder list:** suggests what to order and how many, from the last four weeks of sales.
- **Budget:** type what you can spend, and the app marks what fits, most urgent first.
- **AI helper:** answers questions about the reorder list in simple words, using Llama 3.3 70B on Cloudflare Workers AI.
- **Repairs:** customer, phone number, problem and status, with a list of phones ready to collect.
- **Backup:** download and restore everything, or export stock to CSV.

## Run it

You need Python 3 and a browser.

```bash
python3 serve.py
```

Open http://localhost:8123 for the app and http://localhost:8123/tests/index.html for the tests. The app starts with made-up sample data.

## How it is organised

| File | Job |
|---|---|
| `index.html`, `style.css` | The page and how it looks |
| `app.js` | Shows the data and handles buttons and forms |
| `stock.js`, `repairs.js` | The rules for stock, products and repairs |
| `reorder.js` | Works out what to reorder |
| `storage.js` | Saving, loading and backup |
| `ai.js`, `worker/ai-helper.js` | The browser and server halves of the AI helper |
| `csv.js`, `photo.js`, `ui.js` | Small helpers |
| `sample-data.js`, `config.js` | Demo data and settings |
| `mobile-shop-inventory.html` | Sends old links to the new app |
| `tests/` | Automated tests that run in the browser |

It uses plain JavaScript with no framework or packages. The rules are kept away from the page code so they can be tested without clicking through the app.

## How the reorder list works

1. Add up the sales of a product in the last 28 days, and divide by the days to get sales per day.
2. Choose products that are at their reorder level or would sell out within a week.
3. Suggest enough for two weeks of sales, plus the reorder level, minus what is in stock.

Ordinary code does this arithmetic, because it must be exact and easy to check. The AI only explains the result and answers questions about it. If the AI is unavailable, the list still works.

Testing showed why this matters. Asked what to buy with ₹1,000, the AI named one product when two would fit. The budget sum was moved into `fitBudget()` in `reorder.js`, and the AI is now told the result.

## Setting up the AI helper

`config.js` points to a helper that is already running. To run your own, follow these steps.

The helper is a small Cloudflare Worker that uses Workers AI. There is no API key in this repository, because Cloudflare connects the model to the Worker itself. On the Workers Free plan there is a daily free allowance, and requests fail instead of being charged once it is used up.

1. Create a free Cloudflare account and create a Worker.
2. Replace its code with `worker/ai-helper.js`.
3. Add a Workers AI binding named `AI` to the Worker.
4. If the app will be on another address, add that address to `ALLOWED_SITES`.
5. Deploy it, and put the Worker's address in `config.js`.

Only product names, models, stock numbers and costs are sent. Customer details, notes and photos stay on the device.

## Limits

- Data is saved in one browser and does not sync between devices.
- There is no login, so anyone using that browser can see the data, including customer phone numbers.
- Days when a product was out of stock make its sales look lower than the real demand.
- The AI can still get a budget wrong if it is typed in the question instead of the budget box.
- `ALLOWED_SITES` stops other websites from using the AI helper, but it is not a login.
- It is a working prototype and has not been used day to day in the shop.

## How AI was used to build this

The first version was generated largely with Codex. I rebuilt it with Claude Code, which tested the old version, found its problems, and wrote most of the new code and tests. I brought the shop idea, approved the scope and the AI feature, and wrote the below-zero stock check with guidance.

# MLBB Store

A shop for Mobile Legends accounts. Customers browse, pay and read the login on their own order page. Staff run stock, orders, payments, EMI and profit from `/admin`.

Built with Next.js 16, React 19, Tailwind 4, Drizzle and Postgres 16.

## Run it locally

You need Node 22 and a Postgres database.

```bash
npm install
cp .env.example .env      # then fill in DATABASE_URL and CREDENTIALS_KEY
npm run db:migrate
npm run db:seed           # categories. Add "-- --demo" for ten sample accounts
ADMIN_PASSWORD='a long password' npm run admin -- you@example.com
npm run dev
```

Open http://localhost:3000 for the shop and http://localhost:3000/admin for the admin. The first admin sign-in asks you to set up two-factor with an authenticator app. Lost the phone? Run the same `admin` command again, it resets the password and the two-factor setup.

With `PAYMENTS_MOCK=1` checkout uses a fake gateway, so you can try the full flow without Razorpay.

## Environment variables

| Name | Needed | What it does |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Postgres connection. A pooled URL works |
| `CREDENTIALS_KEY` | Yes | Encrypts account logins and two-factor secrets. `openssl rand -base64 32` |
| `SITE_URL` | Yes | Public address. Set it for the build too, `robots.txt` is written then |
| `CRON_SECRET` | Yes | Protects `/api/cron`. `openssl rand -hex 32` |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | To take money | Razorpay keys |
| `PAYMENTS_MOCK` | No | `1` turns on the fake gateway. Ignored once Razorpay keys exist |
| `RESEND_API_KEY`, `EMAIL_FROM` | For email | Order updates and password resets |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_TEMPLATE`, `WHATSAPP_TEMPLATE_LANG` | For WhatsApp | Order updates through the WhatsApp Cloud API |

**Back up `CREDENTIALS_KEY` outside the database.** If it is lost, no stored login can be read again. If it leaks together with a database dump, every stored login leaks.

## Put it online

1. Create a Postgres database and set the variables above on the host.
2. Run `npm run db:migrate` and `npm run db:seed` against that database, then create your admin.
3. Deploy with `npm run build` and `npm start`, or import the repository on Vercel.
4. **Razorpay.** Add a webhook to `https://your-domain/api/razorpay` for the event `payment.captured`, with the same secret as `RAZORPAY_WEBHOOK_SECRET`. Turn on automatic capture. The webhook confirms payments when a buyer closes the tab early.
5. **WhatsApp.** Create an approved template with two body variables, `{{1}}` for the title and `{{2}}` for the message.
6. **Daily job.** `GET /api/cron` with the header `Authorization: Bearer <CRON_SECRET>` sends EMI reminders and clears expired data. On Vercel `vercel.json` already schedules it. Elsewhere add it to cron.
7. **Backups.** Run `scripts/backup.sh` every day, or turn on your database host's backups. Test a restore once.

## Artwork

An account without screenshots shows a crystal weapon. Its colour is the tier the account is known for, which is the rarest tier with three skins or more in it. The weapon is picked from the page address, so an account always keeps the same one. `lib/tiers.ts` has both rules. Uploaded screenshots always replace the artwork.

### Pictures from sellers

Tall collages (about 3:4) and wide screenshots (16:9 and wider) both work, up to 20 per account. The first one is the cover. When the cover is wide, cards stack the first two wide pictures so nothing is cut off at the sides. On the account page the frame takes the shape of the tallest picture, and a tap opens it full screen and zooms in.

Before a picture is uploaded, the admin sees it with a box over the spot where the game shows the player's photo, name, ID and squad. The box can be moved, resized or removed, and more can be added. What is under a box is wiped in the browser, so the original is never sent or stored. `lib/hide.ts` has the position rules and the drawing code.

All of it is original and lives in `public/art`. It was made with the Python scripts in `scripts/art`, which need `pip install bpy pillow numpy scipy`:

```bash
python scripts/art/relic.py sword,legend,800,1000,30,$PWD/legend-sword.png && python scripts/art/post.py legend-sword.png
```

## Look-only preview on GitHub Pages

GitHub Pages serves files and cannot run the shop, so `docs/` holds a copy to look at: sample accounts, no cart, sign-in, payment or admin. It is at https://deneal2005.github.io/Game-Selling-web/. In Settings, Pages, the source is the branch `main` and the folder `/ (root)`. The `index.html` in the main folder sends visitors on to `docs/`. On a free GitHub plan the repository has to stay public for this.

Rebuild it after a design change, with `DATABASE_URL` pointing at a database that holds only sample accounts. Every picture in that database becomes public. Five of the sample accounts use real pictures from sellers, kept in `scripts/demo` with the player, visitors and serial numbers hidden:

```bash
npm run preview -- https://deneal2005.github.io/Game-Selling-web/docs
```

## Before you take the first real payment

- [ ] Check that Moonton's terms allow account transfer and resale. The shop cannot settle this for you
- [ ] Get the payment provider's written approval for selling game accounts. Several providers restrict it
- [ ] Read `/terms`, `/refunds`, `/privacy` and `/about`. The text is a draft, have someone qualified check it
- [ ] Decide when an EMI buyer gets the login, in Settings. EMI stays off until you do. "After the first installment" means you carry the unpaid rest
- [ ] Make sure `PAYMENTS_MOCK` is not set, then buy one cheap account with real money and refund it
- [ ] Load sample accounts only into a local database. If they reached the live one, set each to Unavailable in Inventory

## How private data stays private

- Stock ID, owner, cost, notes and logins live in their own table, `account_private`. The code behind public pages, `lib/catalog.ts`, never reads it, and a test checks that.
- Logins are encrypted with AES-256-GCM. A buyer can read one only on their own order page, after delivery. Every view is written to the activity log.
- Every admin page and action checks the role and two-factor again on the server. Support staff can work on orders, customers and reviews, and cannot see cost, profit, owners or logins.

## Commands

| Command | What it does |
| --- | --- |
| `npm test` | Money, encryption, order and privacy tests. Uses the database in `TEST_DATABASE_URL` and **empties it** |
| `npm run typecheck`, `npm run lint` | Static checks |
| `npm run db:generate` | New migration after editing `lib/db/schema.ts` |

Known limits are marked `shortcut:` in the code, with when to change them.

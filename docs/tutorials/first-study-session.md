# Tutorial: your first study session

In this tutorial you'll run RecallDeck locally, build a small deck, study it and see how the
scheduler responds to your answers. It takes about 15 minutes.

**You'll need:** Docker Desktop (or Docker Engine with Compose), or Node 22 + PostgreSQL 16 for the
[local setup](../../README.md#local-development).

## 1. Start the app

```bash
git clone https://github.com/YOUR-USERNAME/recalldeck.git
cd recalldeck
docker compose up --build
```

Wait until you see the `app` container listening on port 3000, then open <http://localhost:3000>.

## 2. Create an account

Click **Create a free account**, enter a name, email and a password of at least 10 characters. Your
browser's time zone is detected automatically — RecallDeck uses it to decide when your "day" starts.

You land on **Decks** with a welcome message.

## 3. Make a deck

Name it `World capitals`, leave **New cards per day** at 20 and click **Create deck**.

## 4. Add cards two ways

1. In **Add a card**, type `Capital of Malaysia` on the front, `Kuala Lumpur` on the back, tag it
   `asia`, and click **Add card**. The form clears so you can add the next one.
2. Open **Import from CSV** and paste:

   ```csv
   front,back,tags
   Capital of Japan,Tokyo,asia
   Capital of Peru,Lima,americas
   Capital of Kenya,Nairobi,africa
   ```

   Click **Import** — you'll see "3 cards imported".

Use the search box and the tag filter above the list to find cards; click a card to edit it.

## 5. Study

Click **Study now**. For each card:

1. Try to recall the answer, then press <kbd>Space</kbd> (or **Show answer**).
2. Grade yourself with <kbd>1</kbd> Again, <kbd>2</kbd> Hard, <kbd>3</kbd> Good or <kbd>4</kbd> Easy.

Notice the small label under each button: it's when you'll see the card again for that answer.
New cards start with short steps (1 minute, then 10 minutes); press **Easy** on one card and it
jumps straight to a 4-day interval. A card in a 10-minute step is shown a little early if nothing else
is left, so you can finish the session.

When the deck is empty you'll see **All done for today** with how many cards you remembered.

## 6. Check your progress

Open **Stats**: your streak is now 1 day, the reviews chart shows today's answers (remembered vs.
forgot) and **Forecast** shows when your cards come back.

## What you learned

- Decks hold cards; daily limits control how many new cards and reviews you get.
- Answers move cards between _new → learning → review_ and back to _relearning_ when you forget.
- Your study day, limits and streak follow your time zone.

Next: read [how scheduling works](../explanation/spaced-repetition.md), or
[import a bigger deck](../how-to/import-cards-from-csv.md).

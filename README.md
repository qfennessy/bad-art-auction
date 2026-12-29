# The Bad Art Auction

Created: 2026-12-21. Last edited: 2026-12-29.

A drawing and bidding party game for 4 to 16 people. Everybody draws something silly on a phone. Everybody secretly gives each drawing one to five hearts, and a cheerful auctioneer sells it on the TV. Buy the drawings the others love, for less than they are worth. The most money at the end wins.

One computer shows the TV page. Guests play in the browser on their phones, so there is nothing to install. It was made for a family Christmas in 2026.

![The TV during a sale: a drawing of a penguin in a wooden frame, with the top bid at $450](docs/screens/tv-bid.jpg)

| Draw it | Give hearts | Bid for it |
| --- | --- | --- |
| ![A phone with a half-traced frog, colors and drawing tools](docs/screens/phone-draw.jpg) | ![A phone asking "How much do you like it?", with four of five hearts filled](docs/screens/phone-hearts.jpg) | ![A phone with three bid buttons, and a note that four hearts would pay $800](docs/screens/phone-bid.jpg) |

After each sale everybody guesses the title. Then the TV counts the hearts, and each one is money for the buyer.

![The TV counting hearts: three so far, worth $600](docs/screens/tv-hearts.jpg)

The last picture of each sale shows who gained and who lost.

![The TV after a sale: Holly paid $550, was paid $1,000, and gains $450](docs/screens/tv-result.jpg)

The guests in these pictures are made up.

## The rules

1. Everybody starts with $1,000. Pick one of three ideas on your phone, and draw it.
2. Each drawing goes up on the TV. Everyone except its artist secretly gives it one to five hearts.
3. Bid on it. The artist keeps the price.
4. Name it. The right title pays the buyer $200, and everybody else $50.
5. The hearts are counted. The museum pays the buyer $200 for each heart in the average.

For example, Rudolph buys a drawing for $500 and names it. Its average is four hearts. Rudolph is paid $200 and $800, so Rudolph is $500 ahead.

## Play it at home

You need a computer with Node.js 22.9 or newer, and phones on the same wifi. No accounts are needed.

1. Get the code, then run `npm install` and `npm run dev`.
2. The program prints two addresses. Open the one for real phones, on the computer that shows on the TV.
3. Type the host password, which is `test`, and click "Start a new auction".
4. Guests point their phone cameras at the square on the TV.

To try it with one phone, click "Practice alone". Three pretend guests join.

To change a setting, copy `.env.example` to `.env` and fill in what you need. Git ignores `.env`, so it stays private.

## Voices

The auctioneer and the talking paintings are already recorded, in `public/voice`. The recordings are not under the MIT license. They come from ElevenLabs, and they have [their own rules](public/voice/NOTICE.md): they are for playing this game, and nobody may use them to train AI. If you delete them the game still works, and every line shows as a caption.

The game speaks the guests' names during a show, and that needs your own ElevenLabs key. Without a key, those lines show as captions.

To change what they say, make an ElevenLabs account, put its key in `.env` as `ELEVENLABS_API_KEY`, and run `npm run voices`. It records only the lines that changed. Recording all 586 lines takes about 34,000 characters, so check what your plan allows first, and check the ElevenLabs terms before you share your own recordings.

## Put it on the web

The game runs on Vercel with a Neon Postgres database.

1. Make a Vercel project from your copy, and add a Neon database to it. That sets `DATABASE_URL`.
2. Add `HOST_PASSCODE`, a password that only the host knows. Without it nobody can start an auction. Add `ELEVENLABS_API_KEY` too if you want the guests' names spoken.
3. Run `vercel deploy --prod`.
4. Open your address with `/tv` at the end on the computer for the TV. Phones use the address without it.

Heavy use can cost money on Vercel's paid plans. A Vercel budget only warns you, unless you also tell it to pause the project.

The game makes its own tables. Auctions older than 60 days are deleted when a new one starts.

## Guest lists

Save the names of a group once, and guests tap their own name at every party.

- Click "Guest list" on the TV's start screen, then "New group". It begins with the guests who have already joined.
- The next auction on that computer uses the same group by itself.
- Names are never part of the code. On the web they are in your database. At home they are in `groups.local.json`, which git ignores.
- Only the TV page can see or change the groups. Phones get just the names in the group being used, and only with the code of an auction.
- `GUEST_LIST` in the settings is an optional list for when no group is picked. Separate the names with commas.

![The TV's start screen, with a guest list called Christmas family and eight guests](docs/screens/tv-start.jpg)

## How it works

- Keys on the Mac: P pauses, right arrow skips ahead, M mutes all sound, B shows everybody's money, U turns the music off or on, J plays another tune, G switches between 3D and flat, N starts over (press it twice)
- Money: tap your own money at the top of the phone to see everybody's. The TV shows it with the B key, and by itself between rounds and at the end. Both stay hidden from a sale until the answer, because the totals would show who the artist is.
- Hearts: the score is the average, to the nearest half heart. A drawing that nobody votes on scores three. You can change your hearts until the bidding starts. The TV and the phones show only the average, never who gave what.
- A small child's drawing can be added from a phone before the show starts. The guest who helps with it cannot vote, bid or guess on it.
- Pay: the hearts pay the buyer even when the title is wrong. The amounts are at the top of `lib/game.js`.
- Bids: the only limit is your own money. The pay never depends on the price, so there is a sensible place to stop.
- Older rules: first the museum paid double the price, and every sale became a race to $1,000. Then each guest had two secret wishes with different prices, and that was confusing. Hearts are one rule, the same for everybody.
- Order of sale: in the second round, the artists who came late go early.
- Rounds: two for six guests or more. With four or five, three rounds is best, and the start screen says so.
- Music: `public/band.js` plays seven old carols in five styles, and makes up the solos. There are sets for the start screen, for drawing and for the end. Speech lowers it.
- Mute: click the button at the bottom right of the TV page, or use "Host controls" on the first guest's phone. The captions carry on.
- Check the rules: `npm test`
- Change what the auctioneer says: edit `lib/lots.js`, `lib/script.js` or `lib/cast.js`, then run `npm run voices`
- The 93 drawing ideas are in `lib/lots.js`. Each phone offers three, and the guest picks one. Keep new ideas to one thing with one twist. Each idea names an outline to trace (`public/guides.js`) and the stickers that suit it (`public/pen.js`). The outline shows only on the artist's phone, and is never sent with the drawing.
- Practice alone: click "Practice alone" on the TV, and join with one phone. Three pretend guests join, and the practice starts by itself. It lasts one round.
- Rules: "Rules on" on the start screen plays the demonstration first. It switches itself off after "Start over", and one click brings it back.
- Wrong person in charge: the host controls belong to the first guest who joined. On the start screen, click that name on the TV to remove it. The next guest is then in charge, and the removed guest can join again.
- Wrong name on a phone: before the show starts, tap "Not (name)? Change name" on that phone.
- The auctioneer teases people about their bids and guesses. The lines are in `lib/tease.js`. Turn it off with the "Teasing" button on the TV before starting.
- "Start over" is under the Mute button on the TV, and in the host controls on the host's phone. It goes back to the start screen at any time. The code and the guests stay, the money goes back to $1,000, and the drawings of that show are gone from the screens.
- The paintings talk. Each one comes to life after the auctioneer describes it, and often again when it is sold. Six characters take turns, and their lines are in `lib/cast.js`. All of it is recorded ahead of time, so it costs nothing during a show. The lines must never hint at a title, and `npm test` checks that. The frame does the talking: eyes pop up on its top edge, and its bottom edge opens like a jaw. The drawing itself never changes. The flat version and each character's look are in `public/alive.js`, and the 3D version is in `public/puppet.js`. Turn it off with the "Talking paintings" button on the TV before starting.
- The TV shows a 3D gallery. The camera flies to each painting, finger lines turn into oil paint, and the price picks the frame: cardboard, wood, silver, gold, or gold with jewels. If nobody bids, a candle goes out. Sold paintings stay on the wall. It ends with fireworks that spell the winner's name.
- If the picture stutters, press G on the Mac, or click "3D gallery" on the start screen. That switches to the simple flat look, at any time, without stopping the show. The page also lowers the 3D quality by itself, and switches to the flat look if the Mac still cannot keep up. Add `?look=flat` to the TV address to never load the 3D part.
- The room is in `public/room.js`, the paintings, camera and effects in `public/gallery.js`, and the oil paint in `public/paint.js`. The 3D library, three.js, is packed into `public/three.js` by `npm run three`.
- Drawing help lives in `public/neat.js` (neat shapes), `public/pen.js` (paint bucket, stickers) and `public/easel.js` (the drawing screen)
- Phone buzzing lives in `public/buzz.js`. Android phones buzz on game events. iPhones only allow one tick per button tap.

## Surprises

Spoilers. These only decorate the TV, and never change money, bids or guesses. They live in `public/eggs.js`.

- Click the auctioneer on the start screen or while people draw. He objects. After about nine clicks his hat flies off.
- Tap the big paddle on a phone while waiting to start. It waves on the TV.
- Join with a famous name, such as Santa, Rudolph, Grinch, Scrooge, Frosty, Banksy, Picasso or Mona Lisa.
- The first painting in a show to sell for $750 or more shreds itself, and is then put back.
- An elf sometimes runs off with a painting while people draw.
- Type `sled`, `elf` or `holly` on the Mac's keyboard.
- On December 24 and 25, Santa flies past the start screen now and then.

## The prompts that built this

This game was built with Claude Code, in one long conversation. These are the prompts, in order and as typed, spelling included. Square brackets mark private details that were removed. Short replies such as "yes" and "commit and push", and a few setup and status questions, are left out.

### December 21: the idea and the first version

1. for Christmas 2026 we will have family visiting our house. [Who is coming: about ten adults from their late 20s to early 70s, and one toddler. Names, ages and home towns removed.] propose 5 options for a friendly game, perhaps web based that would engage the group. not everyone is a jeopardy fan. few of us are sports fans. our interests are mixed. we get along well. publish your porposals in an open artifact
2. consider displaying the game on a tv in our family room, or perhaps audio only
3. be ambitious
4. i like #5. use 11labs for voice. deploy to vercel. we will use apple tv sharing from macbook
5. the people are: [names and ages removed]
6. i need to run a test by myself, one phone only
7. we need to explain the game play better at the start. also, jazz up the graphics on the phone and the tv. also add haptics
8. how can we add personalized comments about the people? while respecting privacy
9. how can we make it simpler to create legible drawings? fingers are crude tools. be ambitious
10. commit and push plz. auctioneer can tease people about in-game actions
11. propose 3 ways to simplify the drawing prompts to make this easier. i want the game to be fun and approachable, and not intimidating
12. yes, build the simpler prompts and pick one of three. add 60 moore prompts
13. the joke comments are repetitive, expand your repertoire
14. how can we make the users feel like good artists?
15. no, not praise. how can we help the people drawing to draw better?
16. yes, build the tracing outlines and matching stickers

### December 22: wilder ideas

17. need a mute button
18. Propose 5 crazy enhancements to game
19. Build #1 with an off switch like teasing
20. How can you make this visually amazing
21. Do it do it all

### December 23: fixes after trying it

22. the talking painting looks wierd. perhaps animate the frame, or do a different face
23. I don't seem to have a way to restart the auction without reloading the webpage.
24. add these people to the list of possible participants: [names removed]
25. i want this to be linked to [my own web address]
26. increase effectiveness of Neat Shapes
27. practice alone does not work
28. if someone else accidentally gets position 1 how do i recover
29. how can we skip the instructions for subsequent games
30. remove the vercel toolbar plz
31. add more easter eggs
32. i won 400 USD for the first game an my total is only 1200
33. i think i lose even when i guess the title correctly
34. once a phone is associated with a person how do we change that?
35. yes, add the button, then commit and push. When I try to scroll the list of names to join, it's easy to accidentally push another button. How do we fix that?
36. how can we see how much money each player has?
37. the music is annoying. shake it up
38. [Screenshot] several bugs - the full color in the picture is not displayed during the auction, and the picture title is wrong post-auction
39. the profit and cost are misleading. If someone has $1,500 and spends $1,000 on the picture, and then gets $1,000 when it sells. How much should they have at the end?
40. yes, remove the limit, then commit and push
41. add more variation to the auctioneer comments plz.

### December 26: a better game, after real games with guests

42. We have had a couple of full game sessions and we found some issues. The max bet of 1,000 has been a problem. The fact that the prompts are descriptive, and we help people do good drawings means that everybody can almost always guess the title for each piece of work. So the optimal strategy seems to have been the one to get to the max betting level ahead of everybody else. It's like a race to that. Propose 3 or 4 different ways to improve gameplay in an artifact.
43. analyze secret orders in depth and expand the artifact. i like that idea.
44. yes, build secret orders and test it on this mac
45. we need a change in the graphics to help players know this is dffierent

### December 27: sharing it

46. advise how we can have a repeatable set of names for a group playing this, while not including them in the github repo. i want to open source this. i also want to include the prompts i used for this app in the app readme in github
47. include screen shots in readme for the public copy
48. can we include the spoken voice in the shared version
49. what license can we use for the whole repo

### December 28: simpler again, after another real game

50. the new game play was less fun, more confusing. review the last games

The review led to the hearts, and the answer to "want me to build it?" was "yes".

## License

The game is under the MIT license. See `LICENSE`. The parts made by other people are listed in `THIRD_PARTY.md`.

The voice recordings are the one exception. Every `.mp3` file in `public/voice` follows [its own notice](public/voice/NOTICE.md) instead.

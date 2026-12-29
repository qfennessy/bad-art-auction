// Jokes about what people do in the game. Every line is built only from bids, guesses, sales, drawing titles and
// the names people joined with. Nothing here knows anything else about a guest, and nothing typed by a guest is read out.
import { randomInt } from 'node:crypto';
const pick = (a) => a[randomInt(a.length)];
const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const num = (n) => words[n] ?? String(n);
const start = (t) => t.replace(/^./, (c) => c.toUpperCase());

// Every joke that fits this lot: { kind, who it is about, how much it deserves to be said, ways to say it }.
// The order of the ways matters, because the TV remembers which ones a family has already heard.
export function candidates(s) {
  const l = s.lots[s.cur], done = s.lots.slice(0, s.cur + 1), P = (id) => s.players.find((p) => p.id === id), out = [];
  const add = (kind, who, weight, ...ways) => { if (who) out.push({ kind, who: who.id, weight, ways: ways.map(start) }); };
  const buyer = P(l.buyer), artist = P(l.artist), right = (x, p) => p.id in (x.wins ?? {}), log = l.log ?? [], price = l.price, gain = l.gain ?? 0, votes = Object.values(l.hearts ?? {}), score = l.score ?? 3;
  const n = Object.keys(l.guesses).length, wins = Object.keys(l.wins ?? {}), title = (i) => l.options[i];
  if (buyer) {
    const b = buyer.name, bought = done.filter((x) => x.buyer === buyer.id), hit = right(l, buyer), many = num(bought.length), mine = l.guesses[buyer.id];
    if (!hit && gain < 0 && price >= 500) add('dear', buyer, 9, `${price} dollars, ${b}. And no idea what it was. Magnificent.`, `${b} has just spent ${price} dollars on a mystery. It remains a mystery.`, `That is ${price} dollars ${b} will never see again. The drawing, sadly, ${b} will see every day.`,
      `${b}, for ${price} dollars, the artist would have told you.`, `A moment of silence for ${b}'s ${price} dollars.`,
      `For ${price} dollars, ${b} could have asked for a label.`,
      `${price} dollars! ${b}, the museum would like to name a small cupboard after you.`,
      `${b} aimed high, paid high, and missed. But what a throw.`,
      `Let the record show that ${b} looked at that, and thought, yes, ${price} dollars.`);
    if (!hit && gain < 0 && price < 500) add('oops', buyer, 6, `${b} is ${price} dollars poorer, and no wiser.`, `Do not feel bad, ${b}. ${price} dollars is a small price for confusion.`, `${b} bought first, and asked questions later.`, `${b}, next time, do look at the drawing first.`,
      `${b} owns it now. ${b} does not know what it is. A classic collector.`, `Chin up, ${b}. You can always use the back for a shopping list.`,
      `${b} paid ${price} dollars for a surprise, and got one.`,
      `Never mind, ${b}. It is a conversation piece. The conversation is, what is it?`,
      `${b} has made a donation of ${price} dollars to the arts. How generous. How accidental.`,
      `I have good news for ${b}. The frame is included.`,
      `${price} dollars, ${b}. Think of it as tuition.`);
    if (!hit && title(mine)) add('thought', buyer, 8, `${b} was quite sure that was "${title(mine)}". ${b} was quite wrong.`, `${b} saw "${title(mine)}". Nobody else will ever see it again.`, `"${title(mine)}", said ${b}, with ${price} dollars and no evidence.`, `I would pay good money to see the drawing ${b} thought this was.`,
      `Dear ${b}. In what light, and from what distance, is that "${title(mine)}"?`,
      `"${title(mine)}" was a lovely idea, ${b}. Somebody should draw it one day.`,
      `${b} looked at the evidence, ignored it, and chose "${title(mine)}".`);
    if (bought.length >= 2 && bought.every((x) => !right(x, buyer))) add('cold', buyer, 8, `That is ${many} purchases for ${b}, and not one correct title. One admires the commitment.`, `${b} has now bought ${many} works, and recognized none of them. That is how museums begin.`,
      `${many} works, ${many} mysteries. ${b} is running a home for lost drawings.`, `${b} keeps buying, and keeps being surprised. It must be a wonderful way to live.`,
      `${b} has bought ${many} times, and been wrong ${many} times. At least it is tidy.`,
      `I have started a small museum for things ${b} did not recognize. It has ${many} rooms.`,
      `${many} for ${b}, and still waiting for the first right one. The next one is it. I can feel it. I felt it last time too.`);
    if (hit && gain >= 350) add('bargain', buyer, 7, `${b} paid only ${price} dollars for that. Everyone else, what were you doing?`, `Only ${price} dollars! ${b} has robbed us, and I helped.`, `${price} dollars, and the right answer. ${b} should do everybody's shopping.`,
      `${b} got that for ${price} dollars. I have paid more for parking.`, `Did nobody else see it? ${b} did, for ${price} dollars. Shame on the rest of you.`,
      `${b} found treasure at the garage sale. ${price} dollars!`,
      `${price} dollars for that, and ${b} knew. I should have hidden it better.`,
      `${b} bought low, and guessed high. The bankers are taking notes.`);
    if (hit && gain > 0 && gain < 350 && price < 600) add('eye', buyer, 5, `${b} knew. ${b} knew all along. Look at that face.`, `${b} has the eye of an eagle, and now the wallet of one.`, `Money well spent, ${b}. I do not often get to say that.`, `Somebody sit next to ${b}. That is where the answers are.`, `${b} bid, ${b} looked, ${b} conquered.`, `Quietly, calmly, ${b} is becoming a problem for everyone else.`,
      `${b} did not even squint. I was watching.`,
      `Another good day at the office for ${b}.`,
      `${b} paid for it, named it, and is now trying to look humble. It is not working.`,
      `I asked for an expert, and here is ${b}.`,
      `If ${b} offers to help you choose a painting, say yes.`);
    if (hit && gain > 0 && price >= 600) add('bold', buyer, 7, `${b} paid ${price} dollars, and knew exactly what it was. I am a little frightened of ${b}.`, `${price} dollars, without blinking. ${b} plays this game like a jewel thief.`, `Nerves of steel, ${b}. My knees are still shaking.`,
      `${b} bet ${price} dollars on a pair of eyes, and the eyes delivered.`,
      `${price} dollars at risk, and ${b} did not even put down the snacks.`,
      `That was either courage or madness, ${b}. The museum paid up before we could decide.`,
      `${b} walked in with ${price} dollars, and walked out with ${price + gain}. Check the pockets.`);
    if (hit && gain < 0) add('over', buyer, 9, `${b} knew exactly what it was, and still lost ${-gain} dollars. That takes real talent.`, `${price} dollars, and ${price + gain} back. ${b}, never go shopping alone.`, `${b} wanted it so badly that the numbers stopped mattering.`,
      `Somebody hold ${b}'s paddle. Gently. From a long way away.`, `${b} has paid the museum to take the museum's money.`, `${b} got ${price + gain} dollars back. The look on ${b}'s face is worth the other ${-gain}.`, `${b} won! In the sense that ${b} now has less money.`,
      `I did say you could bid all you have, ${b}. I did not say it was wise.`, `${-gain} dollars down, and one drawing up. ${b} calls that a hobby.`);
    if (hit && gain === 0) add('even', buyer, 7, `${b} did all that work for exactly nothing. How very peaceful.`, `${price} dollars out, ${price} dollars in. ${b} has been to the bank, and back.`, `A perfect zero for ${b}. The accountants are weeping with joy.`, `${b} risked everything, and won the same everything.`);
    if (bought.length >= 3) add('hoard', buyer, 6, `${b} now owns ${many} works. We may need a bigger wall.`, `${many} works for ${b}. That is no longer a hobby. That is a collection.`, `At this rate, ${b} will have to rent a van.`, `${b} has bought ${many} drawings tonight. The rest of you are allowed to play too.`,
      `${b} has ${many} works now. Soon we shall have to buy a ticket.`,
      `That is number ${many} for ${b}. Leave something for the rest of us.`,
      `${many} paintings! ${b}, how many walls do you think you have?`);
    if (artist && bought.filter((x) => x.artist === artist.id).length === 2) add('fan', buyer, 9, `${b} has bought ${artist.name}'s work twice now. ${artist.name}, I believe you have a fan.`, `Another ${artist.name} for ${b}. Shall we just set up a subscription?`, `${b} simply cannot resist a ${artist.name}.`,
      `${b} is building a ${artist.name} collection. Somebody has to.`,
      `Two of ${artist.name}'s works, one owner. ${b}, blink if you need help.`);
    if (artist && done.some((x) => x.artist === buyer.id && x.buyer === artist.id)) add('mutual', buyer, 9, `${b} and ${artist.name} have now bought each other's drawings. I believe that is called an economy.`, `${artist.name} bought from ${b}. Now ${b} buys from ${artist.name}. Very cozy. The police are watching.`,
      `${b} and ${artist.name} keep passing the same money back and forth. That is how banks work.`,
      `First ${artist.name} bought from ${b}, and now this. You could simply have swapped.`);
    if (l.late) add('late', buyer, 5, `${b} waited until the very last second to bid. Ice cold.`, `Notice how ${b} crept in at the end there. Like a cat near a turkey.`, `${b} was asleep, asleep, asleep, and then, pounce!`, `The last second! ${b}, my heart cannot take much more of this.`, `${b} arrives late, and leaves with everything. We all know a guest like that.`,
      `${b} let everybody else do the work, and then took the prize.`,
      `My hammer was already moving, ${b}. My hammer has a family.`,
      `Somewhere in the last second, there was ${b}.`,
      `${b} bids the way other people catch trains.`);
    if (log.length === 1) add('alone', buyer, 5, `One bid. Just the one. ${b}, you were the only person in the room who believed.`, `Nobody fought ${b} for that. Nobody even looked up.`, `${b} won that against fierce competition from absolutely no one.`, `A single bid from ${b}. Efficient. A little lonely.`,
      `One bid, one winner. ${b}, you scared them all off, or nobody was looking.`,
      `${b} asked, and the room said, oh, please, take it.`,
      `No battle, no drama. ${b} simply felt sorry for it.`,
      `I have never seen a room so happy to let ${b} win.`);
    if (l.jump >= 150 && P(l.jumper)) add('jump', P(l.jumper), 5, `${P(l.jumper).name} raised the price by ${l.jump} dollars in one go. Subtle.`, `A leap of ${l.jump} dollars from ${P(l.jumper).name}. Some people do not like to wait.`, `${P(l.jumper).name} does not climb the stairs. ${P(l.jumper).name} takes the elevator.`, `Up ${l.jump} dollars, just like that. ${P(l.jumper).name}, was that on purpose?`,
      `I saw the price. I blinked. ${P(l.jumper).name} had added ${l.jump} dollars.`,
      `${P(l.jumper).name} added ${l.jump} dollars, the way other people add salt.`,
      `Up by ${l.jump}! ${P(l.jumper).name} has places to be.`);
    const rival = P(log.filter((x) => x !== buyer.id).at(-1));
    if (rival && rival.id !== artist?.id) {
      const r = rival.name;
      if (gain < 0) add('escape', rival, 6, `${r} very nearly bought that. ${r}, you have never been luckier.`, `${r} was one bid away from disaster. Well done for losing.`, `${b} took the bullet there. ${r}, do say thank you.`, `Look at ${r}, pretending to be sorry about losing that one.`,
      `${r} lost the auction, and won the evening.`,
      `Somewhere, a guardian angel is looking after ${r}.`,
      `${r} wanted that one. ${r} would now like us to forget that.`,
      `${b} pays, ${r} giggles. Such is art.`);
      else add('missed', rival, 5, `So close, ${r}. One more bid, and it would have been yours.`, `${r} let that one go. ${r} will be thinking about it in the shower.`, `Oh, ${r}. You had it. You had it, and you put your paddle down.`, `${r} blinked first. Remember this feeling.`,
      `${r} is adding it up again, to be sure that stopping was wise. It is taking a while.`,
      `That one got away from ${r}. It was this big.`,
      `A gentle pat on the back for ${r}, please. Not you, ${b}.`,
      `${r} stopped one bid too soon. We have all done it. Mostly ${r}.`);
    }
    const two = [...new Set(log.slice(-5))]; if (log.length >= 5 && two.length === 2 && P(two[0]) && P(two[1])) { const x = P(two[0]).name, y = P(two[1]).name; add('duel', P(log.at(-2)), 8, `${x} and ${y} fought over that like the last slice of pie.`, `${x} and ${y}, do please make up before dinner.`, `That was not an auction. That was ${x} and ${y} settling something.`, `Seat ${x} and ${y} at opposite ends of the table.`,
      `${x} and ${y}, that was better than television. And it was on television.`,
      `I had to move my chair back. ${x} and ${y} needed the space.`,
      `${x} bid. ${y} bid. ${x} bid. I may need new wrists.`); }
    if (new Set(log).size >= 5) add('crowd', artist, 6, `${num(new Set(log).size)} people bid on that. ${artist?.name}, you are a sensation.`, `Half the room wanted that one. ${artist?.name}, kindly draw faster.`,
      `${artist?.name}, that was a stampede. ${start(num(new Set(log).size))} bidders, and only one wall.`,
      `${num(new Set(log).size)} people wanted that. ${artist?.name}, I would raise my prices.`);
    const past = done.slice(0, -1).filter((x) => x.buyer).map((x) => x.price);
    if (artist && past.length >= 2 && price > Math.max(...past)) add('record', artist, 6, `A new record for the evening! ${artist.name}, kindly stop smiling.`, `${price} dollars, the highest price tonight. ${artist.name} will be unbearable.`, `Nobody has fetched more tonight than ${artist.name}. I do not make the rules.`,
      `${artist.name} now holds the record, at ${price} dollars. Please form a line for autographs.`,
      `The most expensive work so far tonight, and it is by ${artist.name}. I am as shocked as you are.`,
      `${price} dollars! ${artist.name} will be explaining the technique to us all through dinner.`);
    if (artist && price === 50) add('cheap', artist, 5, `Fifty dollars. ${artist.name}, that is what we call a modest beginning.`, `${artist.name}'s work went for the price of a pizza. A large one, mind you.`, `Fifty dollars for ${artist.name}. Do not spend it all in one place.`,
      `${artist.name} earned fifty dollars. Every fortune starts somewhere. Some also stop there.`,
      `A gentle price for ${artist.name}. The market will come around. It will take its time.`,
      `Fifty dollars! ${artist.name}, that is fifty more than the paper was worth.`);
    if (artist && price >= 600) add('rich', artist, 6, `${artist.name} earned ${price} dollars for one quick doodle. Do remember us when you are famous.`, `${price} dollars to ${artist.name}! I am in the wrong end of this business.`, `${artist.name}, for ${price} dollars, I would also draw badly.`,
      `${artist.name} turned a wobbly line into ${price} dollars. That is not drawing. That is magic.`,
      `${price} dollars! ${artist.name}, dinner is on you.`,
      `${artist.name} would like it known that it took almost no effort. We can tell.`);
    const times = log.filter((x) => x === buyer.id).length;
    if (times >= 4) add('keen', buyer, 6, `${b} bid ${num(times)} times for that. ${start(num(times))}! It must be love.`, `Nothing was going to stop ${b}. Not even ${b}.`, `${b}, you kept raising your paddle. I kept hoping you were stretching.`, `${num(times)} bids from ${b}. The thumb will need a day off.`);
    if (price > 800) add('top', buyer, 9, `${price} dollars, ${b}. That is a great many hearts. I ran out of fingers.`, `${b} went all the way to the top, and there was nobody else up there.`, `${price} dollars, from ${b}! I shall tell my grandchildren. They will not believe me.`, `${price} dollars. ${b} does not shop. ${b} conquers.`);
    if (hit && bought.length >= 3 && !bought.slice(0, -1).some((x) => right(x, buyer))) add('redeem', buyer, 9, `At last, ${b} has bought something, and knows what it is!`, `It took ${num(bought.length)} purchases, but ${b} has finally recognized one!`, `${b} breaks the curse! Somebody ring a bell!`);
    if (hit && bought.length >= 2 && bought.every((x) => right(x, buyer))) add('perfect', buyer, 8, `${b} has bought ${many} works, and named every one. The museum has stopped answering my calls.`, `${many} purchases, ${many} correct titles. ${b}, leave some money for the lights.`, `${b} has not been wrong yet. It is getting irritating.`, `Never play cards with ${b}. ${start(many)} out of ${many}.`);
  } else if (artist) add('unsold', artist, 6, `No buyers for ${artist.name} this time. The great ones are never understood at first.`, `${artist.name}, I am sure it looks better from closer up.`, `Chin up, ${artist.name}. I am told your phone is very proud.`, `${artist.name} may collect the work at the back door, after dark.`,
      `${artist.name}, the good news is that you may keep it.`,
      `Nobody bought ${artist.name}'s work. Several people are pretending they were about to.`,
      `${artist.name}, do not listen to them. They would not know art if it hung in front of them. It just did.`);
  if (artist && votes.length >= 3) { // only the total is ever mentioned, and never who gave what
    const a = artist.name, low = Math.min(...votes), high = Math.max(...votes);
    if (score >= 4.5) add('adored', artist, 9, `${a}, the family loves you. Or the drawing. Let us not ask which.`, `Nearly every heart in the house for ${a}. Please act surprised.`, `${a} has touched us all. With one finger.`, `Hearts, hearts, hearts! ${a}, the museum would like to discuss a poster.`, `${a} made the whole room smile. That is worth more than money. It is also worth money.`);
    if (score <= 2) add('shy', artist, 6, `The family is saving its hearts, ${a}. They will be sorry when you are famous.`, `${a}, great art takes time to love. We shall wait.`, `Not many hearts, ${a}. The frame maker sends you a hug.`, `${a}, I liked it. I am not allowed to vote, but I liked it.`);
    if (low === 1 && high === 5) add('split', artist, 8, `One heart from somebody, and five from somebody else. ${a}, you have divided the family.`, `Some of you adored it. Some of you did not. ${a}, that is how you know it is art.`, `From one heart to five! ${a}, dinner is going to be lively.`, `${a} has started an argument, and I shall be selling tickets.`);
    if (low === high) add('agree', artist, 9, `You all gave ${a} exactly the same number of hearts. Did you rehearse that?`, `Every single vote the same! ${a}, you have done what no holiday dinner ever could.`, `Total agreement about ${a}! Write down the date.`);
    if (buyer && l.pay - price >= 400) add('sleeper', artist, 6, `${a} sold it for ${price} dollars, and it was worth ${l.pay}. ${a}, we shall not speak of it.`, `${l.pay} dollars of love, sold for ${price}. ${a}, you need a better agent.`);
    if (!buyer && score >= 3.5) add('regret', artist, 9, `${l.pay} dollars of hearts for ${a}, and nobody bought it! Look at your thumbs, all of you.`, `You all loved ${a}'s work, and nobody paid for it. Every artist knows the feeling.`, `Free money, on the wall, by ${a}! And you all sat there.`);
  }
  if (artist && n >= 3) {
    const a = artist.name;
    if (!wins.length) add('nobody', artist, 8, `Not one person knew what that was. ${a}, take a bow.`, `Nobody guessed it. ${a}, you are far ahead of your time.`, `Not a single correct answer. ${a}, was that drawn with the eyes open?`, `${a} fooled the entire room. I choose to believe it was on purpose.`, `A complete mystery, from start to finish. Thank you, ${a}. I think.`,
      `${a} knew what it was. ${a} is the only person who will ever know.`,
      `No correct answers. ${a} has invented a brand new kind of picture.`,
      `We have all let ${a} down. Or it was the other way around.`,
      `Zero correct. ${a}, the museum would like a diagram.`);
    if (wins.length === n) add('all', artist, 7, `Everybody knew what that was. ${a}, that is dangerously close to talent.`, `A perfect score from the room. ${a}, are you quite sure you belong in this auction?`, `Everyone got it. ${a}, please try to draw worse. We have a name to protect.`, `${a}, that was clear, simple and well drawn. See me afterwards.`,
      `Every single one of you got that. ${a}, how dare you be so clear.`,
      `No mystery at all! ${a}, you have ruined a perfectly good argument.`,
      `Everybody was right. ${a}, that has cost the museum a fortune. Please, smudge it next time.`);
    const votes = {}; for (const g of Object.values(l.guesses)) if (g !== l.answer) votes[g] = (votes[g] ?? 0) + 1;
    const [w, k] = Object.entries(votes).sort((x, y) => y[1] - x[1])[0] ?? [];
    if (k >= 3) add('fooled', artist, 8, `${num(k)} of you were certain that was "${title(w)}". ${a} is trying not to be hurt.`, `"${title(w)}", said ${num(k)} of you. I would like ${a} to know I thought so too.`, `${a}, ${num(k)} people saw "${title(w)}". Perhaps that is what you should have drawn.`,
      `${num(k)} votes for "${title(w)}". It is not an answer, ${a}, but it is a movement.`,
      `${num(k)} of you saw "${title(w)}". Now I cannot stop seeing it. Thank you, ${a}.`);
  }
  // Two people who made the same mistake, or the one person who missed what everybody else saw.
  const wrong = Object.keys(l.guesses).filter((k) => !wins.includes(k) && P(k)), pair = wrong.filter((k) => wrong.filter((q) => l.guesses[q] === l.guesses[k]).length === 2);
  if (n >= 4 && pair.length === 2) { const x = P(pair[0]).name, y = P(pair[1]).name, saw = title(l.guesses[pair[0]]); add('twins', P(pair[randomInt(2)]), 6, `${x} and ${y} both saw "${saw}". They should start a club.`, `"${saw}", said ${x}. "${saw}", said ${y}. Nobody else has any idea what they are talking about.`, `${x} and ${y} made exactly the same mistake. That is what I call teamwork.`, `Great minds think alike. So do ${x} and ${y}.`); }
  if (n >= 4 && wrong.length === 1 && wrong[0] !== l.buyer) { const x = P(wrong[0]).name; add('except', P(wrong[0]), 8, `Everybody saw it, except ${x}. ${x} was looking at something far more interesting.`, `One wrong answer in the whole room. Do not worry, ${x}. I will not say who it was.`, `${x} went a different way. Alone. Bravely.`, `The whole room said one thing, and ${x} said "${title(l.guesses[wrong[0]])}". I like a free thinker.`); }
  if (artist) { // how this artist's evening is going
    const mine = done.filter((q) => q.artist === artist.id), sold = mine.filter((q) => q.buyer), total = sold.reduce((q, x) => q + x.price, 0), a = artist.name;
    if (sold.length >= 2 && total >= 1000) add('earner', artist, 6, `${a} has now earned ${total} dollars from drawing. I would like everybody to think about that.`, `That makes ${total} dollars for ${a} tonight. Real artists are weeping into their paint.`, `${a} has sold ${num(sold.length)} works, for ${total} dollars. One of us is in the wrong job, and it is me.`);
    if (mine.length >= 2 && mine.every((q) => q.wins && !Object.keys(q.wins).length && Object.keys(q.guesses).length >= 3)) add('riddle', artist, 9, `${num(mine.length)} drawings by ${a}, and nobody has guessed a single one. It is no longer art. It is a code.`, `${a} remains unsolved.`, `We are no closer to understanding ${a}. The experts have gone home.`);
  }
  if (wins.length === 1 && n >= 3 && wins[0] !== l.buyer && P(wins[0])) { const x = P(wins[0]).name; add('only', P(wins[0]), 7, `Only ${x} knew. One wonders how.`, `One correct answer in the whole room, and it belongs to ${x}.`, `${x} saw what nobody else could see. We should be grateful, or worried.`, `Fifty dollars to ${x}, and a stern look from everybody else.`,
      `Everybody else was lost. ${x} had a map.`,
      `${x}, and only ${x}. The rest of you may clap politely.`,
      `One of you was looking at the same drawing as the artist. Thank you, ${x}.`); }
  for (const p of s.players) {
    const x = p.name, tried = done.filter((q) => p.id in q.guesses), last = tried.slice(-3), could = done.filter((q, i) => i >= (p.from ?? 0) && q.artist !== p.id && q.insider !== p.id);
    if (last.length === 3 && last.at(-1) === l && last.every((q) => right(q, p)) && !(tried.length > 3 && right(tried.at(-4), p))) add('streak', p, 8, `${x} has now named three in a row. I would like to see that phone.`, `Three correct in a row for ${x}. Suspicious, but impressive.`, `${x} cannot be stopped. Has anybody tried a blindfold?`, `Three in a row, ${x}! The museum has asked me to slow you down.`,
      `Three in a row! ${x}, are you reading minds, or reading phones?`,
      `${x} is on fire. Please do not pour anything on ${x}.`);
    if (tried.length >= 4 && tried.at(-1) === l && !tried.some((q) => right(q, p))) add('miss', p, 6, `${x} has guessed ${num(tried.length)} times, and has yet to trouble the scoreboard. Any moment now.`, `${num(tried.length)} guesses from ${x}, and none correct. That takes a certain skill.`, `${x}, whatever you are about to choose next, choose another one.`, `If ${x} says it is a cow, my friends, it is not a cow.`,
      `${num(tried.length)} guesses, zero correct. ${x} is not guessing. ${x} is writing fiction.`,
      `Statistically, ${x} should have been right by now. I admire the resistance.`);
    if (tried.length >= 5 && right(l, p) && !tried.slice(0, -1).some((q) => right(q, p))) add('finally', p, 9, `At last! ${x} got one! Open a window, somebody shout it to the neighbors!`, `${x} has a correct answer. I may cry. Give me a moment.`,
      `Stop the music! ${x} was right! We may never see this again!`,
      `A correct guess from ${x}! I knew this day would come. I did not think it would be today.`);
    if (could.length >= 5 && p.no && could.every((q) => q.log && !q.log.includes(p.id))) add('quiet', p, 4, `${x} has not placed a single bid. The button does work, ${x}. We checked.`, `${x} is guarding that money very carefully. You cannot take it home, you know.`, `Has anybody checked on ${x}? Not one bid all evening.`, `${x} came for the snacks. I respect that.`,
      `${x} is still holding every single dollar tightly. Can somebody check for fingerprints?`,
      `${x}, those dollars turn back into nothing at midnight. I am only saying.`,
      `I have not heard from ${x} all evening. Are you a bidder, or a decoration?`);
    if (p.cash <= 100 && l.buyer === p.id) add('broke', p, 6, `${x} has ${p.cash} dollars left. Somebody hide the paddle.`, `That was nearly all of ${x}'s money. What a way to go.`, `${x} is down to the last ${p.cash || 'zero'} dollars. We do accept buttons.`,
      `${x} is almost out of money, but very rich in drawings.`,
      `${p.cash || 'Zero'} dollars left for ${x}. Somebody check under the sofa cushions.`,
      `${x} came with a fortune, and will go home with a story.`);
  }
  if (s.cur >= 4) { const low = [...s.players].sort((x, y) => x.cash - y.cash), p = low[0]; if (p.cash < low[1]?.cash && l.wins?.[p.id] === 50) add('crumbs', p, 7, `Fifty dollars to ${p.name}, who needed it more than anybody.`, `${p.name} has started the great comeback. It is fifty dollars long, so far.`, `Do not count ${p.name} out! That is fifty dollars closer to second to last.`); }
  if (s.cur >= 3) { const top = [...s.players].sort((x, y) => y.cash - x.cash), [x, y] = top; if (x.cash > y.cash && (l.wins?.[x.id] || l.artist === x.id) && x.id !== s.leading) add('lead', x, 6, `${x.name} is now the richest person in the room. Do be extra nice to ${x.name}.`, `And ${x.name} takes the lead! ${y.name}, are you going to stand for this?`, `Keep an eye on ${x.name}. That is where all the money has gone.`,
      `${x.name} is in front. ${y.name} has noticed. ${y.name} is smiling, but not with the eyes.`,
      `We have a new leader. ${x.name}, enjoy it. They are all coming for you.`,
      `${x.name} moves to the top of the money list. The rest of you, look busy.`); }
  return out;
}

// Chooses at most one line for this lot. It spreads the attention around, avoids the same kind of joke, and
// saves anything this TV has already played, in this show or an earlier one, for last.
export function tease(s) {
  if (s.teasing === false) return null;
  const told = (s.told ??= []), heard = s.heard ?? [], about = (id) => told.filter((t) => t.who === id).length, last = told.at(-1), least = Math.min(...s.players.map((p) => about(p.id)));
  const found = candidates(s); const rich = [...s.players].sort((x, y) => y.cash - x.cash); s.leading = rich[0].cash > (rich[1]?.cash ?? 0) ? rich[0].id : s.leading;
  const best = found.filter((c) => c.who !== last?.who && about(c.who) <= least + 1 && c.kind !== last?.kind && !told.some((t) => t.kind === c.kind && t.who === c.who)).map((c) => {
    const free = c.ways.map((text, way) => ({ text, way, id: c.kind + way })).filter((w) => !told.some((t) => t.kind === c.kind && t.way === w.way)), fresh = free.filter((w) => !heard.includes(w.id));
    return { ...c, ways: fresh.length ? fresh : free, score: c.weight - 3 * about(c.who) - 3 * told.filter((t) => t.kind === c.kind).length - (fresh.length ? 0 : 5) + randomInt(5) };
  }).filter((c) => c.ways.length).sort((a, b) => b.score - a.score)[0];
  if (!best || (last?.lot === s.cur - 1 && best.weight < 7)) return null; // small jokes do not follow straight after another
  const w = pick(best.ways); told.push({ lot: s.cur, kind: best.kind, who: best.who, way: w.way });
  return { text: w.text, id: w.id };
}

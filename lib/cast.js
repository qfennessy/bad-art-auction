// The voices of the paintings. Each lot is given one character, who begs to be bought and then reacts to the price.
// The lines never say what a drawing shows, because the title is still a secret, and they never mention a guest.
// `rate` is how fast the TV plays the clip: above 1 is squeaky, below 1 is deep.
export const CAST = [
  { id: 'A', who: 'grand actress', voice: 'pFZP5JQG7iQjIQuC4Bku', rate: 1, lines: {
    plea: ['[dramatic] Darlings, do not look at my left side. Or my right side. Look at my price.', '[sighs] I was painted in a hurry, with one finger, and still I suffer beautifully.', '[dramatic] I was meant for Paris, darling. I ended up here. Rescue me.', '[dramatic] Bid on me, or I shall faint. I will do it. [gasps] I am doing it now.', 'The Mona Lisa and I are very close, darling. She says I am brave.', '[dramatic] Somebody take me home. I look far better in the dark.', 'Do not laugh. I am a very serious work. [clears throat] I said, do not laugh.'],
    cheap: ['[gasps] That is all? I have never been so insulted. And I have met my artist.', '[whispers] Sold for pocket money. Tell nobody. Tell absolutely nobody.', 'I see. The bargain bin. How very... [sobs] cozy.'],
    dear: ['[dramatic] At last! Somebody with money, and no idea how to use it.', '[gasps] So much money! I must telephone the Mona Lisa.', '[gasps] All that, for me? Hang me somewhere with good light, darling.'],
    fine: ['A fair price, darling. I would have gone for less. Forget I said that.', 'Yours at last! Do be gentle, darling. My paint is still wet.'],
    none: ['Nobody? Not one of you? [sobs] One day I shall be famous, and you will all be sorry.', '[sniffs] Fine. I did not want to live with any of you either.'],
    blank: ['They forgot to draw me. And still, darling, I am the best one here.'] } },
  { id: 'B', who: 'excited squeaker', voice: 'cgSgspJ2msm6clMCkdW9', rate: 1.24, lines: {
    plea: ['[excited] Hi! Hi! Hello! I am a painting! Pick me! Pick me!', '[excited] I have only been alive for one minute, and I already love everybody here!', '[excited] Ooh, is this the auction? Am I winning? What are we playing?', '[excited] I am not crooked! I am wiggling! Look! Look!', '[excited] Please take me home! I do not eat much! I do not eat anything! I am a painting!', '[excited] What am I? No, really! Does anybody know? Somebody tell me!', '[excited] Whoever buys me is my best friend! I have never had one! Hurry!'],
    cheap: ['[excited] I cost the same as a snack! I love snacks!', '[excited] So cheap! You could buy ten of me! Please do not!', '[excited] I was on sale! I love sales!'],
    dear: ['[excited] I am rich! Wait, no. You were rich! Now you have me!', '[excited] That is so much money! I feel taller!', '[excited] Wow! Wow! Are you sure? Too late! Wow!'],
    fine: ['[excited] Yay! We are going home! Are we there yet?', '[excited] Best friends! Best friends! Can I live on the fridge?'],
    none: ['[excited] That is okay! I will just wait here! Forever! By myself!', '[excited] Are you all still deciding? Take your time! I will wait!'],
    blank: ['[excited] Hello? Did we start? I cannot find the rest of me!'] } },
  { id: 'C', who: 'gloomy giant', voice: 'nPczCjzI2devNBz1zQrb', rate: 0.88, lines: {
    plea: ['[sighs] Hello. I am art. It is not going well.', '[sad] Do not get up. Nobody ever gets up.', '[sad] I asked the artist for help. The artist added more lines.', '[sighs] I have seen myself on your television. I would not recommend it.', '[sad] You may bid. Or not. It will be Monday soon, either way.', '[sighs] I was happier as an empty page. We had such plans.', '[sad] I do not go with any curtains. I have checked.'],
    cheap: ['[sad] That much. It is more than I expected.', '[sighs] A small price. It suits me.', '[sad] Cheap. Like the paper. Like my dreams.'],
    dear: ['[sad] You have made a mistake. I will not tell anyone.', '[sighs] So much money. Now there will be expectations.', '[sad] That is a great deal of money. I am sorry, in advance.'],
    fine: ['[sighs] Good. A new wall to stare at.', '[sad] I am yours now. We can be disappointed together.'],
    none: ['[sighs] Yes. I told them this would happen.', '[sad] Silence. My oldest friend.'],
    blank: ['[sighs] There is nothing on me at all. I have never felt so understood.'] } },
  { id: 'D', who: 'fast salesman', voice: 'TX3LPaxmHKxFdv7VOQHJ', rate: 1.08, lines: {
    plea: ['[excited] Folks, folks, folks! One careful owner, hardly looked at, and priced to move!', '[excited] What would it take to get me onto your wall tonight? Talk to me!', '[excited] I have great lines, folks! None of them are straight, but they are great!', '[excited] Act now, and I will throw in the frame! It is holding me together!', 'You will not find another one like me, folks. The artist has promised to stop!', 'Is it art? Is it a cry for help? Folks, it is both, for one low price!', '[excited] I cover cracks, I cover stains, and I never ask what is for dinner!'],
    cheap: ['What a steal! No, really. I feel robbed.', 'That is the bargain basement, folks! And I should know. I live there.', 'You got a deal, my friend. I got a lesson.'],
    dear: ['[excited] No refunds, no returns, no eye contact! Thank you!', '[excited] Folks, that is how it is done! [whispers] I would not have paid half of that.', '[excited] Big money! Sign here, and here, and do not read that part!'],
    fine: ['Pleasure doing business! The wobble is not covered by the warranty.', 'You drive a fair bargain, my friend. I respect that.'],
    none: ['Nobody? Okay, okay! Two for one! There is only one of me, but still!', 'Tough crowd, folks. And I once sold sand in the desert!'],
    blank: ['[excited] Look at all this white space, folks! Room to grow! Just needs a little paint!'] } },
  { id: 'E', who: 'mighty warrior', voice: 'SOYHLrjzK2X1ezoPC6cr', rate: 0.96, lines: {
    plea: ['[shouting] Behold! I have crossed the wifi to stand before you! Bid!', '[shouting] I fear no wall! I fear no nail! [whispers] I fear only the recycling.', '[shouting] Who among you is brave enough to hang me above the fireplace?', '[shouting] I was forged by a single finger, in the heat of battle! [whispers] Do not touch. I smudge.', '[shouting] Bid, cowards! [whispers] Sorry. Bid, please.', '[shouting] Raise your paddles! Raise them for glory! Or for a laugh! I accept both!', '[shouting] I looked into the eyes of my artist, and I saw panic!'],
    cheap: ['[shouting] Is that the price of a hero? I have seen dearer socks!', '[shouting] A small sum! But my honor was on special offer!', '[shouting] So little gold! The songs will leave that part out!'],
    dear: ['[shouting] Victory! Count the gold! Count it slowly!', '[shouting] A mighty fortune! And you do not even know what I am!', '[shouting] Such gold! I shall guard your hallway until the end of time!'],
    fine: ['[shouting] A worthy price! Take me to your home! [whispers] Are there snacks?', '[shouting] It is done! I am yours! Mind my corners!'],
    none: ['[shouting] Nobody? Then I claim victory over all of you!', '[shouting] I stand alone, as all great warriors do! It is fine! [whispers] I am fine.'],
    blank: ['[shouting] I am invisible! The perfect warrior! Bid, before I vanish completely!'] } },
  { id: 'F', who: 'nervous whisperer', voice: 'bIHbv24MWmeRgasZH58o', rate: 1.05, lines: {
    plea: ['[whispers] Are they all looking at me? Why are there so many of them?', '[nervous] Um. Hi. I can come back later, if this is a bad time.', '[nervous] I practiced a speech. It was, um. It was very good. It is gone now.', '[nervous] Please do not look too closely. That bit was a mistake. So was that bit.', '[nervous] If you do not want me, that is fine. You could just say something nice.', '[whispers] Psst. Buy me. I will never, ever talk again. Probably.', '[nervous] I was told there would be fewer people. And kinder lighting.'],
    cheap: ['[nervous] Oh, that is plenty. Honestly. I would have paid you.', '[nervous] Cheap is good. Less pressure.', '[nervous] Is that a lot? Do not tell me. I can see it in your eyes.'],
    dear: ['[nervous] Oh no. That is too much. What if I fall off the wall?', '[nervous] You paid what? I need to sit down. I cannot sit down.', '[whispers] Please, please keep the receipt.'],
    fine: ['[nervous] Okay. Okay. We are doing this. Thank you for being kind.', '[nervous] Do you have a quiet room? I would love a quiet room.'],
    none: ['[whispers] Oh, good. That was terrifying. Can I go now?', '[nervous] It is fine. I will just look at the wall for a while.'],
    blank: ['[whispers] If I stay very still, nobody will notice that there is nothing on me.'] } },
];
// What the auctioneer says when a painting interrupts. The first one is for the first painting of the show.
export const ASIDES = { talks1: '[gasps] Good heavens. It speaks. Nobody told me that they could speak.', ...Object.fromEntries([
  'Thank you. Paintings should be seen, and not heard.', 'I do apologize. It was not like this in the catalog.', 'Please do not encourage it.', 'Twenty years in this business, and now they answer back.', 'Quiet, you. You are a rectangle.',
  'I shall be speaking to the framer about this.', 'Do not make eye contact. It only gets louder.', 'Would somebody kindly drape a cloth over that?', 'Security? No? Very well. We carry on.', 'And they wonder why I drink so much tea.',
  'You will speak when you are sold.', 'I have been interrupted by better paintings than you.', 'Has it always done that? Nobody look at me. I only work here.', 'Thank you for your views. The frame may also stay quiet.', 'In my day, paintings simply followed you with their eyes.', 'If it asks for a snack, say no.', 'Remarkable. It argues, and it is still wet.',
].map((t, i) => ['hush' + (i + 1), t])) };

// Recording names look like pleaA1: what the line is for, whose voice it is, and which version.
export const CAST_LINES = {}, VOICE_OF = {};
for (const c of CAST) for (const [kind, list] of Object.entries(c.lines)) list.forEach((t, i) => { CAST_LINES[kind + c.id + (i + 1)] = t; VOICE_OF[kind + c.id + (i + 1)] = c.voice; });

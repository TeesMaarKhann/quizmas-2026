// EDIT ME: all quiz content lives here. Sample content below - replace with your own.
// Names in `taller` must match player *real names* or just be display labels;
// photos are looked up at /img/<lowercase-name>.jpg (e.g. public/img/vedant.jpg).

export default {
  // Round 1: 5 columns x 5 rows, values 10..50 (row index 0..4)
  grid: {
    cats: [
      { name: 'Bollywood', qs: [
        { q: 'Which film has the dialogue "Mogambo khush hua"?', a: 'Mr. India' },
        { q: 'Who played Raancho in 3 Idiots?', a: 'Aamir Khan' },
        { q: 'Which film won Best Picture at Filmfare 2023?', a: 'Gangubai Kathiawadi' },
        { q: 'Who directed Dilwale Dulhania Le Jayenge?', a: 'Aditya Chopra' },
        { q: 'Which was India\'s first colour film?', a: 'Kisan Kanya (1937)' } ] },
      { name: 'Christmas', qs: [
        { q: 'How many reindeer pull Santa\'s sleigh (with Rudolph)?', a: '9' },
        { q: 'Which country started the Christmas tree tradition?', a: 'Germany' },
        { q: 'What is the best-selling Christmas single ever?', a: 'White Christmas' },
        { q: 'Which poem begins "Twas the night before Christmas"?', a: 'A Visit from St. Nicholas' },
        { q: 'What is Boxing Day\'s date?', a: '26 December' } ] },
      { name: 'Food', qs: [
        { q: 'Which dal is used in Dal Makhani?', a: 'Black urad' },
        { q: 'Which city is famous for vada pav?', a: 'Mumbai' },
        { q: 'What is the main ingredient of hummus?', a: 'Chickpeas' },
        { q: 'Which spice is the most expensive?', a: 'Saffron' },
        { q: 'Which country invented sushi?', a: 'Japan' } ] },
      { name: 'Sports', qs: [
        { q: 'How many players in a cricket team?', a: '11' },
        { q: 'Who won the 2011 Cricket World Cup final for India with a six?', a: 'MS Dhoni' },
        { q: 'Where were the 2024 Olympics held?', a: 'Paris' },
        { q: 'Which country has won the most FIFA World Cups?', a: 'Brazil' },
        { q: 'Which tennis grand slam is played on grass?', a: 'Wimbledon' } ] },
      { name: 'Random', qs: [
        { q: 'How many days in a leap year?', a: '366' },
        { q: 'Which planet is the Red Planet?', a: 'Mars' },
        { q: 'What is the capital of Australia?', a: 'Canberra' },
        { q: 'How many sides does a hexagon have?', a: '6' },
        { q: 'Which element has the symbol Au?', a: 'Gold' } ] },
    ],
  },
  // Round 2
  tf: [
    { q: 'Goldfish have a 3-second memory.', a: false },
    { q: 'Mumbai is the capital of Maharashtra.', a: true },
    { q: 'Bananas are berries.', a: true },
    { q: 'The Great Wall of China is visible from space with the naked eye.', a: false },
    { q: 'Santa\'s red suit was invented by Coca-Cola.', a: false },
  ],
  // Round 3: who is taller? ans = 'a' or 'b'. Names shown on phones, photos on presenter.
  taller: [
    { a: 'Vedant', b: 'Aneesh', ans: 'a' },
    { a: 'Tejas', b: 'Kanaka', ans: 'a' },
    { a: 'Krisha', b: 'Atharva', ans: 'b' },
    { a: 'Aaryan', b: 'Nishad', ans: 'b' },
    { a: 'Ishita', b: 'Vedant', ans: 'b' },
  ],
  // Round 4: numeric guesses
  guess: [
    { q: 'How many steps are there in the Qutub Minar?', ans: 379 },
    { q: 'How tall is the Burj Khalifa (metres)?', ans: 828 },
    { q: 'How many bones does an adult human have?', ans: 206 },
  ],
  // Round 5: cast -> film. ans = index into opts.
  film: [
    { cast: 'Shah Rukh Khan, Deepika Padukone, Sonu Sood', opts: ['Chennai Express', 'Happy New Year', 'Om Shanti Om', 'Pathaan'], ans: 1 },
    { cast: 'Aamir Khan, Kareena Kapoor, R. Madhavan, Sharman Joshi', opts: ['Dil Chahta Hai', '3 Idiots', 'PK', 'Rang De Basanti'], ans: 1 },
    { cast: 'Ranbir Kapoor, Deepika Padukone, Aditya Roy Kapur', opts: ['Tamasha', 'Yeh Jawaani Hai Deewani', 'Bajirao Mastani', 'Barfi'], ans: 1 },
    { cast: 'Hrithik Roshan, Farhan Akhtar, Abhay Deol, Katrina Kaif', opts: ['Dhoom 2', 'Zindagi Na Milegi Dobara', 'Kaho Naa Pyaar Hai', 'Krrish'], ans: 1 },
    { cast: 'Salman Khan, Kareena Kapoor, Harshaali Malhotra', opts: ['Sultan', 'Bajrangi Bhaijaan', 'Tiger Zinda Hai', 'Dabangg'], ans: 1 },
  ],
  // Newlywed Guide: one host-only note per round (key = round number). Paste each round's text here; blank lines separate paragraphs.
  guides: {
    1: 'You have to team up and play this round. Anyone who buzzes, either of the teammates can answer.',
    2: '',
    3: 'I revive the first person(s) who get eliminated.',
    4: 'Points Loot - Winners of each round, will get to deduct 10 from anyone else',
    5: 'Person with the lowest score plays alone for this round. They get +10 for each right answer and 0 for each wrong one',
    // Round 6 has two separate notes; the host can show either one on the big screen.
    6: ['(i) Bottom People will decide who will go against who in the game of Vyayam', '(ii) One person from the elimination will get back into the game and enter the finale'],
    7: 'You must take help of one player who has been eliminated and share the winning prize',
  },

  // Intro + rules shown on the presenter and on phones at the start of every round (from the Quizmas doc).
  intros: {
    1: { title: 'Griddle', intro: 'This is the one serious, proper quizzing round of the night. The board has 5 categories with 5 questions each, worth 10 to 50 points. You will be playing in teams of two.', rules: [
      'You play in teams of two. When either of you buzzes, either of you can answer.',
      'Hit the buzzer on your phone when you want to answer. The first person to buzz gets to answer.',
      'Answer only when asked. Do not shout out the answer.',
      'A correct answer earns the question’s points for both teammates.',
      'If the answer is wrong, the next person to buzz gets a go.',
      'We have enough rounds of chaos later. This one we take seriously.' ] },
    2: { title: 'Dino-mite or Dino-might-not', intro: 'New dinosaurs are being discovered as we speak, and some of them have been named in truly absurd ways. For each dinosaur, we will tell you its name and why it got that name. You tell us whether it is Dino-Might (true) or Dino-Might-Not (false).', rules: [
      'Each question gives you a dinosaur’s name and the story of how it was named.',
      'Answer Dino-Might if you think the story is true, or Dino-Might-Not if you think it is not.',
      'Answer on your phone before the timer runs out. Your first answer is final.',
      'Each correct answer earns you 10 points. A wrong or missing answer earns nothing.' ] },
    3: { title: 'Foot Fetish', intro: 'Two people will be shown on the big screen. Your job is to guess which of them is taller.', rules: [
      'Pick your answer on your phone before the timer runs out. Your first answer is final.',
      'Each correct answer earns you 10 points and takes you on to the next question.',
      'A wrong answer eliminates you from the round.',
      'If you do not answer in time, you are eliminated.',
      'This round decides who goes the distance.' ] },
    4: { title: 'Guestimates', intro: 'This is a fun round and my favourite. You definitely do not know the answers to any of these questions, but guess anyway. The closest guess wins.', rules: [
      'Type your best guess on your phone before the timer runs out.',
      'Once time is up, everyone’s guesses appear on the big screen.',
      'Tees Maar Khann will decide who is the closest to the answer.',
      'Only the winner of each question gets the 10 points.',
      'You can try to convince me, but no fighting please. I am a married man now.' ] },
    5: { title: 'Bollywood Couples', intro: 'Each of you has been secretly paired with another player, and nobody knows who their partner is. Every question shows the cast of a Bollywood film. Guess the film, and hope your partner does too.', rules: [
      'Your partner stays secret until the big screen reveals it.',
      'Each question shows the cast of a film and four options. Pick one on your phone before the timer runs out.',
      'You answer on your own, but your result depends on your partner’s answer too.',
      'For each question: if both of you get it right, you each get +10 points. If only one of you gets it right, nobody gets anything. If both of you get it wrong, you each lose 10 points.',
      'Teams are revealed one by one on the big screen, with how each pair did on every question. Points are added then.' ] },
    6: { title: 'Girls do it, so do Boys. Vyayam', intro: 'Time to get moving. This is a game of head, shoulders, knees and toes.', rules: [
      'You compete against one other player. Your opponent is announced on the big screen.',
      'The winner of each match gets +30 points. The loser gets −30 points.',
      'At the end of the round, the finalists go through to the finale.' ] },
    7: { title: 'Finale', intro: 'Finalists, solve the puzzle on the screen. The first one to solve it wins!', rules: [] },
  },
  // Seconds per question (rounds 1, 6 and 7 have no timer)
  seconds: { 2: 120, 3: 120, 4: 120, 5: 120 },
  points: { tf: 10, taller: 10, guess: 10, pairBoth: 10, pairNone: -10 },
};

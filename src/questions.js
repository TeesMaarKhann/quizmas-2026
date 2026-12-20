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
  guides: { 1: '', 2: '', 3: '', 4: '', 5: '', 6: '', 7: '' },
  // Seconds per question
  seconds: { 1: 180, 2: 180, 3: 180, 4: 180, 5: 180, 7: 180 },
  points: { tf: 10, taller: 10, guess: 10, pairBoth: 10, pairNone: -10 },
};

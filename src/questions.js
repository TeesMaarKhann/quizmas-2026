// All quiz content lives here (synced from the Quizmas Google Doc).
// Names in `taller` must match player *real names* or just be display labels;
// photos are looked up at /img/<lowercase-name>.jpg (e.g. public/img/vedant.jpg).

export default {
  // Round 1: 5 columns x 5 rows, values 10..50 (row index 0..4)
  grid: {
    cats: [
      { name: "Love Stories", qs: [
        { q: "Although they starred together across multiple Hindi films and fueled decades of whispered headlines, this pair never officially got together. Their rumored romance sparked peak public shock at a high-profile Mumbai film-industry wedding, when she walked into the venue wearing sindoor and a mangalsutra—later calmly telling stunned reporters she had come straight from a film shoot. How do we know the couple?", a: "Amitabh Bachchan and Rekha" },
        { q: "Two Mumbai schoolboys playing for Shardashram Vidyamandir against St. Xavier's High School at Azad Maidan stitched together an unbroken 664-run partnership in the Harris Shield tournament - a feat so staggering that later that year, Delhi's Tihar Jail named two prison wards after them. How do we know the duo?", a: "Sachin Tendulkar and Vinod Kambli" },
        { q: "In the mid-1990s, this pair lived a modest, cinema-mad middle-class life under the names Prashant and Rukmani—until a remarkable 2004 reinvention landed them in a luxury Cuffe Parade penthouse in South Mumbai. Forgetting their humble roots entirely, she became an elitist socialite famous for her social work and high-society circles while he retired early and loved to fool around and pull pranks in his free time. Together, they had three kids. How do we know the couple?", a: "Indravadan and Maya Sarabhai" },
        { q: "This iconic duo owes their first names to a single real-life Hollywood figure: the prolific actor and television producer behind The Andy Griffith Show and The Dick Van Dyke Show.\n\nSharing a lot in common - both social outcasts, working in the same profession, and each holding a PhD, they started living together in 2003 in California and endured for years partly because one saved the other's life and also kept him out of trouble with Homeland Security. How do we know the duo?", a: "Leonard and Sheldon" },
        { q: "According to the Kilmersdon lore, they were an unmarried couple whose story ended in tragedy after the woman became pregnant out of wedlock. Before they could marry, the man was struck in the head by a falling boulder from a nearby stone quarry and died, while the woman died of a broken heart shortly after giving birth to their son.\n\nAnother theory suggests the pair actually represent King Henry VII's ministers, Dudley and Empson, who were executed when Henry VIII ascended the throne. How do we know the couple?", a: "Jack and Jill" } ] },
      { name: "Etymology", qs: [
        { q: "In medieval Europe, a town bell rang every evening around 8 or 9 p.m. as a fire-safety warning - telling residents to bank their fires before sleep so wooden houses wouldn't burn down overnight. That ritual gave us the word X, from the Old French word literally meaning \"cover fire\". Today, teenagers still dread breaking X, and cities impose a X during unrest. What's the word?", a: "Curfew" },
        { q: "While scouting names for a relentless photographer for his 1960 film La Dolce Vita, Federico Fellini stumbled across the surname of Coriolano X, an obscure hotel owner mentioned in a 1901 Italian travel book. Fellini loved the name because, in Italian dialect, X sounded like a buzzing mosquito - \"hovering, darting, stinging\". Within a year, its plural form entered English associated with celebrity culture. What's the word?", a: "Paparazzi" },
        { q: "The word X has French roots. Etymologists think the term X may come from poupeé, a French word meaning doll or toy. The word X doesn't appear to have entered the English language until the late 16th century—before that, English speakers called them whelps. William Shakespeare's King John, believed to be written in the 1590s, is one of the earliest known works to use the (super cute) term X-___. What's the word?", a: "Puppy" },
        { q: "While drafting a 1920 science-fiction play about a factory mass-producing artificial workers designed solely to execute specific tasks without emotions, behaving in an almost mechanical way, Czech writer Karel Čapek nearly called his creations Labori before finding the term too bookish. Holding a paintbrush in his mouth at the easel, his brother Josef muttered a punchier suggestion derived from the Czech word for \"forced labor\" or serfdom.\n\nWhat universal technology word was coined in that Prague studio?", a: "Robot" },
        { q: "When early European travelers and later British colonial writers witnessed the grand annual chariot festival in Puri, Odisha, they marveled at thousands of devotees pulling massive, multi-story wooden temple carts carrying sacred deities through crowded streets. Sensationalized colonial accounts turned the Sanskrit title meaning \"Lord of the Universe\" into a metaphor for any colossal, relentless powerhouse, trend, or organization that flattens everything in its path.\n\nWhat borrowed English word for an unstoppable, crushing force came from that Puri festival?", a: "Juggernaut" } ] },
      { name: "Alcohol", qs: [
        { q: "In November 1951, while on a shooting trip in County Wexford, the managing director of a famous Irish brewery got into a heated argument over which European game bird flew faster - the golden plover or the red grouse, and realized no reference book existed to settle pub debates. Four years later, in August 1955, he hired twin researchers Norris and Ross to compile a giveaway book for bars that unexpectedly became one of the best-selling copyrighted book series in history.\n\nWhich iconic reference book was born out of that brewery boss's pub-argument idea?", a: "The Guinness Book of Records" },
        { q: "While tending bar in Paris in the 1920s and later at New York's St. Regis Hotel in 1934, one French bartender transformed a plain tomato-juice-and-vodka hangover remedy into a savory brunch staple by adding Worcestershire sauce, lemon juice, salt, black pepper, and cayenne. However, the St. Regis's wealthy owners, the Astor family, found its original name far too unrefined for their luxury hotel, temporarily forcing staff to list it on menus as the \"Red Snapper.\"\n\nWhich iconic savory cocktail was briefly forced into hiding under a fishier name?", a: "Bloody Mary" },
        { q: "In the 1950s, a Mumbai bus conductor named Badruddin Jamaluddin Kazi became Bollywood's most beloved comic \"drunkard\" after Guru Dutt spotted him mimicking tipsy passengers - adopting a famous Scotch brand as his screen name even though he was a lifelong teetotaler who never touched alcohol. Ironically, the real 19th-century Scottish grocer who founded that exact whisky brand in 1820 was also a strict teetotaler who used his tea-blending skills to mix consistent batches. His son later invented its signature square bottle to prevent shipboard breakage and slanted its label at 24 degrees so the name could be printed bigger.\n\nWhich iconic whisky brand and Bollywood screen legend share that teetotaler irony?", a: "Johnnie Walker" },
        { q: "During Spring Break 1987, a peach schnapps brand dangled a $1,000 prize for whichever bar sold the most bottles plus a $100 bonus for the winning bartender. Working behind the counter at Confetti's Bar, Ted Pizio threw together peach schnapps, vodka, orange juice, and grenadine (later swapped for cranberry juice), then gave the fruity drink a bold name inspired by the only two reasons he figured college kids flocked to Florida, banking on the fact that tipsy spring breakers wouldn't be able to resist yelling it across a crowded bar. Which unapologetically named cocktail did Pizio invent to win that 1987 contest?", a: "Sex on the Beach" },
        { q: "Taking over his father's vinegar factory in Wolfenbüttel, Germany, in 1934, Curt Mast spent years perfecting a 56-ingredient herbal digestif meant for rugged outdoor enthusiasts and famously designed its sturdy, flat-sided bottle by dropping differently shaped prototypes until one refused to shatter. Decades later, it pioneered modern sports marketing in 1973 as the first commercial logo printed across the front of a German Bundesliga jersey. Despite persistent party myths claiming it contains animal blood, the dark elixir is actually 100% vegan and meant to be poured at -18 degrees. What liqueur are we talking about?", a: "Jägermeister" } ] },
      { name: "Food", qs: [
        { q: "In 1884, a Swiss public-health society alarmed by malnutrition among overworked factory laborers whose long shifts left women with no time to cook warm dinners—commissioned a miller Julius X in Kemptthal, Switzerland, to invent cheap, fast-cooking instant food.\n\nAlmost a century later, in 1983, a Swiss company entered India with X trying to build an instant-food habit from scratch using the exact same logic of selling fast convenience to busy households and individuals with no time for elaborate cooking.\n\nWhat is X?", a: "Maggi" },
        { q: "In the late 17th century, Sambhaji, the son of Chhatrapati Shivaji Maharaj, paid a royal visit to the Maratha court in Thanjavur, where his cousin Shahaji I ruled a southern Maratha kingdom. Hoping to serve a comforting taste of home, the royal kitchen began preparing a traditional Maharashtrian amti, only to discover they had run out of kokum and had to improvise with local tamarind pulp, pigeon peas, and vegetables, naming the resulting dish after their visiting guest.\n\nWhat everyday Indian dish was born out of that royal kitchen improvisation?", a: "Sambar" },
        { q: "If you walk into a bar or restaurant in this country and hold up your index finger to order a single drink, locals will immediately spot you as an outsider. Because people in this country are taught from childhood to count on their hands starting with the thumb rather than the pointer finger, raising a lone thumb across a crowded room is the standard, polite way to signal a server for \"one\"—while ordering three means holding up your thumb, index, and middle fingers together.\n\nWhich country are we talking about?", a: "Germany" },
        { q: "In the early 1970s at the historic restaurant in Treviso, Italy, owner Alba Campeol and pastry chef Roberto Linguanotto set out to turn an old family remedy - whipped egg yolks, sugar, and strong coffee once fed to Alba as an energy boost after childbirth - into a restaurant dessert, leaving out alcohol so children could enjoy it too.\n\nThey layered espresso-soaked sponge biscuits with rich cream, chilled it with zero baking required, and finished the top with a bitter dusting of cocoa powder. They gave it a Venetian dialect name that literally translates to \"pick me up\".\n\nWhat famous Italian dessert are we talking about?", a: "Tiramisu" },
        { q: "After being exiled from Awadh by the British and serving 26 months in Kolkata's Fort William, Nawab Wajid Ali Shah settled in Metiabruz on a modest pension, turning the neighborhood into a cultural \"Mini-Lucknow\". Unable to afford meat on the lavish scale of his former royal kitchens or, as rival lore claims, thanks to an inventive royal cook experimenting with an inexpensive local ingredient, the Nawab's kitchen famously modified his favorite Lucknowi rice dish to stretch the meal without sacrificing flavor.\n\nWhat aspect of Kolkata food can be traced back to this story?", a: "Putting potatoes (aloo) in Biryani" } ] },
      { name: "Pop Culture", qs: [
        { q: "In January 2021, Brooklyn software engineer Josh Wardle dusted off an old 2013 prototype to build a simple, ad-free word game exclusively for his partner Palak Shah. After releasing it publicly in October 2021 with zero ads or accounts, the daily ritual exploded from 90 players on November 1 to millions, prompting The New York Times to buy it in January 2022 for a low-seven-figure sum.\n\nWhat viral daily game did Wardle build for his partner?", a: "Wordle" },
        { q: "Tired of critics claiming his music videos were only successful because they featured attractive female dancers, a Punjabi pop star decided in 1998 to prove them wrong by starring in a video with zero women and zero co-stars of any kind. Using chroma-key green-screen technology for the first time in an Indian music video, he cloned himself into four different-colored outfits dancing in front of computer-generated deserts and St. Basil's Cathedral, accidentally creating a global internet meme that even inspired a character dance in World of Warcraft.\n\nWhich 1998 Indi-pop track and music video are we talking about?", a: "Tunak Tunak Tun" },
        { q: "While battling tuberculosis on a remote Scottish island in the late 1940s, British author George Orwell wrote a chilling dystopian novel explicitly intended as a warning against totalitarian surveillance, telling his publisher its moral was simple: \"Don't let it happen. It depends on you.\" Half a century later, Dutch television producer John de Mol Jr. took inspiration from that exact cautionary nightmare—alongside closed-biosphere isolation experiments—to pitch a 24/7 voyeuristic competition originally titled De Gouden Kooi (\"The Golden Cage\"), turning Orwell's grim warning about constant surveillance into prime-time entertainment.\n\nSince then, multiple international adaptations of this show have been made across the globe. What is the Indian adaptation called?", a: "Bigg Boss" },
        { q: "X is considered to be one of the most iconic and widely shared public service announcements in history. It started as an animated video created by the agency McCann in 2012 featuring cute, pastel-colored characters meeting absurd, gruesome fates like poking a grizzly bear and has since spawned spin-offs such as video games, a YouTube channel, and Christmas specials. A highly effective video, the issuing authority saw as high as a 21% reduction in incidents in the year following its release.\n\nDark in a way, yet ridiculously catchy, what is X?", a: "Dumb Ways to Die" },
        { q: "Allan Carr, the American stage manager and producer behind Grease, was responsible for a very specific change during a famously hostless 1989 televised awards broadcast. At the time, Carr reasoned that the ceremony wasn't about winning or losing, but about achievement—going so far as to ban the word \"winner\" from the telecast. Soon after, other major ceremonies jumped on the bandwagon and adopted the same tradition, partly because it plugged the honor itself while sparing the other nominees from feeling like losers.\n\nHowever, in 2010, the organization briefly went back to its old tradition despite that year's producer calling the older phrase rude and naughty.\n\nWhat change did Carr bring?", a: "Changing the announcement phrase from \"And the winner is...\" to \"And the Oscar goes to...\"" } ] },
    ],
  },
  // Round 2: Dino-mite or Dino-might-not. q = name, how it was named, where it was found (one line each).
  tf: [
    { q: "Elvisaurus\nNamed because of its prominent, fluted transverse cranial crest that resembled Elvis Presley’s hair\nFound in 1991 in Antarctica", a: true },
    { q: "Volvosaurus\nNamed after the Swedish automaker Volvo, which funded the recovery of its heavily armored skeleton near Gothenburg\nFound in 1998 near Gothenburg, Sweden", a: false },
    { q: "Imrankhanhero\nNamed after then-Prime Minister Imran Khan to honor him\nFound in 2021 in Balochistan, Pakistan", a: true },
    { q: "Banjosaurus\nNamed after Banjo Creek in Queensland, Australia, where its long, slender limb bones weathered out of Early Cretaceous siltstone\nFound in 1995 in Queensland, Australia", a: false },
    { q: "Gasosaurus\nNamed after the Chinese natural gas company whose workers uncovered the fossil while building a gas facility\nFound in 1985 in Sichuan, China", a: true },
    { q: "Thanos\nNamed after the Marvel Comics supervillain Thanos by comic-fan paleontologists Rafael Delcourt and Fabiano Iori\nFound in 2014 in São José do Rio Preto, Brazil", a: true },
    { q: "Pikachuraptor\nNamed after the Pokémon Pikachu because of its compact bipedal build, backward-swept ear-like cranial horns, and yellow-stained fossil matrix\nFound in 2016 in Fukui Prefecture, Japan", a: false },
    { q: "Jainosaurus\nNamed after Indian paleontologist Sohan Lal Jain—fittingly, both the Jain scholar and this massive titanosaur were strict vegetarians\nFound in 1932 in Madhya Pradesh, India", a: true },
    { q: "Gojirasaurus\nNamed after the Japanese movie monster Godzilla (Gojira) because it was unusually huge for a Triassic predator\nFound in 1981 in New Mexico, USA", a: true },
    { q: "Snoozeosaurus\nNamed because its unusually low metabolic markers and curled-up burrow fossils suggested a sluggish herbivore that slept through most of the day\nFound in 2003 in Coahuila, Mexico", a: false },
    { q: "Tetrisaurus\nNamed after the puzzle game Tetris because its tightly packed, geometric osteoderms interlocked without gaps across its back\nFound in 2005 in Transylvania, Romania", a: false },
    { q: "Nigersaurus\nNamed after where it lived in what is now Niger, West Africa\nFound in 1976 in Niger", a: true },
    { q: "Kardashianraptor\nNamed because of its unusually wide, prominent pelvic bones and flashy tail plumage\nFound in 2018 in Montana, USA", a: false },
    { q: "Lokiceratops\nNamed after the Norse trickster god and Marvel character Loki because its huge, asymmetrical curved horns resembled Loki's helmet\nFound in 2019 in Montana, USA", a: true },
  ],
  // Round 3: a knockout ladder (the doc's table). The taller person stays on screen in the same spot; only the one who lost is replaced by a new challenger.
  // ans = which spot ('a' or 'b') holds the taller person. Names show on phones, photos on the presenter.
  taller: (() => {
    const rows = [["Peter Dinklage", "Danny DeVito", "Danny DeVito"], ["Danny DeVito", "Rajpal Yadav", "Rajpal Yadav"], ["Rajpal Yadav", "Alia Bhatt", "Alia Bhatt"], ["Alia Bhatt", "Shraddha Kapoor", "Shraddha Kapoor"], ["Shraddha Kapoor", "Aamir Khan", "Aamir Khan"], ["Aamir Khan", "Johnny Lever", "Aamir Khan"], ["Aamir Khan", "Jack Black", "Jack Black"], ["Jack Black", "Kiara Advani", "Jack Black"], ["Jack Black", "Salman Khan", "Salman Khan"], ["Salman Khan", "Shahid Kapoor", "Shahid Kapoor"], ["Shahid Kapoor", "Tom Holland", "Shahid Kapoor"], ["Shahid Kapoor", "Shah Rukh Khan", "Shah Rukh Khan"], ["Shah Rukh Khan", "Disha Patani", "Disha Patani"], ["Disha Patani", "Robert Downey Jr.", "Robert Downey Jr."], ["Robert Downey Jr.", "Paresh Rawal", "Paresh Rawal"], ["Paresh Rawal", "Katrina Kaif", "Katrina Kaif"], ["Katrina Kaif", "Deepika Padukone", "Deepika Padukone"], ["Deepika Padukone", "Kriti Sanon", "Kriti Sanon"], ["Kriti Sanon", "Tiger Shroff", "Kriti Sanon"], ["Kriti Sanon", "Timothée Chalamet", "Timothée Chalamet"], ["Timothée Chalamet", "Ranveer Singh", "Timothée Chalamet"], ["Timothée Chalamet", "Kartik Aaryan", "Timothée Chalamet"], ["Timothée Chalamet", "Randeep Hooda", "Randeep Hooda"], ["Randeep Hooda", "Akshay Kumar", "Randeep Hooda"], ["Randeep Hooda", "Anurag Kashyap", "Anurag Kashyap"], ["Anurag Kashyap", "Chris Evans", "Chris Evans"], ["Chris Evans", "Sidharth Malhotra", "Sidharth Malhotra"], ["Sidharth Malhotra", "Boman Irani", "Boman Irani"], ["Boman Irani", "Aditya Roy Kapur", "Boman Irani"]];
    const out = []; let slot = null, keep = null;
    for (const [x, y, w] of rows) {
      let a, b;
      if (keep === null) { a = x; b = y; } else { const other = keep === x ? y : x; if (slot === 'a') { a = keep; b = other; } else { b = keep; a = other; } }
      const ans = w === a ? 'a' : 'b'; out.push({ a, b, ans }); keep = w; slot = ans;
    }
    return out;
  })(),
  // Round 4: free-text guesses (numbers or words). The host decides who is closest.
  guess: [
    { q: "How many times does Alia Bhatt’s character Isha say the word \"Shiva\" in Brahmāstra?", ans: "103" },
    { q: "What was the highest amount spent by a single Mumbai user solely on Red Bull Sugar Free on Swiggy Instamart in 2025?", ans: "₹16.3 lakh" },
    { q: "How many different designer outfits did Kareena Kapoor Khan wear in the 2012 film Heroine?", ans: "Over 130 outfits" },
    { q: "How much did a single plate of Pani Puri cost on the menu at Kapil Sharma’s Dubai café (Kap’s Cafe)? [Answer in INR]", ans: "₹800" },
    { q: "What is the official national animal of Scotland?", ans: "Unicorn" },
    { q: "Before Shah Rukh Khan bought his Mumbai bungalow and renamed it Mannat, what was the estate’s original name?", ans: "Villa Vienna" },
    { q: "How many Bollywood stars appeared on screen in Om Shanti Om’s star-studded song \"Deewangi Deewangi\"?", ans: "31 Bollywood stars" },
    { q: "In Hera Pheri, what was the exact 7-digit landline number of Baburao’s Star Garage?", ans: "8881212" },
    { q: "In Dil Chahta Hai, what is the exact license plate number of the iconic blue Mercedes-Benz 300SL they drive to Goa?", ans: "MH 04 AC 1958" },
    { q: "What are the names of the sisters of Sunny and Bobby Deol? (Name any one)", ans: "Vijayta and Ajeeta" },
    { q: "According to astronomers, what does the center of the Milky Way galaxy taste and smell like?", ans: "Raspberries and rum" },
    { q: "What was the IPL team Kochi Tuskers Kerala originally called when it launched in 2011?", ans: "Indi Commandos" },
  ],
  // Round 5 (Blind Date): trivia with four options. ans = index into opts. The doc does not mark the answers; they were filled in by hand.
  film: [
    { q: "What was the very first item ever sold on eBay when it launched in 1995?", opts: ["A vintage Superman comic book", "A broken laser pointer", "A fax machine", "A pair of Nike Sneakers"], ans: 1 },
    { q: "How many bones does a great white shark have in its entire body?", opts: ["0", "156", "209", "482"], ans: 0 },
    { q: "Who hosted the reality show Raaz Pichhle Janam Ka, where they invited celebrities and everyday people to be hypnotized on national TV to uncover their \"past lives\"?", opts: ["Ravi Kishan", "Shekhar Suman", "Rakhi Sawant", "Manoj Tiwari"], ans: 0 },
    { q: "In the 2014 Lok Sabha Elections (from the same campaign where she got 2,006 votes), what was Rakhi Sawant’s official election symbol?", opts: ["Ceiling Fan", "Pressure Cooker", "Lipstick", "Green Chilli"], ans: 3 }, // Green Chilli, confirmed by the host
    { q: "According to Freddie Mercury’s handwritten lyric drafts, what was the original working title for Queen’s \"Bohemian Rhapsody\"?", opts: ["Victorian Rhapsody", "Mongolian Rhapsody", "Siberian Rhapsody", "Galilean Rhapsody"], ans: 1 },
    { q: "What was the original working title of the 2000 Bollywood cult comedy Hera Pheri before the makers renamed it?", opts: ["Golmaal", "Chakkar", "Raftaar", "Hungama"], ans: 2 }, // Raftaar, confirmed by the host
    { q: "What was the Hulk’s original color when Stan Lee first created him in 1962?", opts: ["Grey", "Black", "Red", "Dark Blue"], ans: 0 },
  ],
  // Round 7 (Finale): the puzzle on the big screen. `answer` is only sent to the host.
  puzzle: {
    title: 'Who the fuck played Pratik Kuhad?',
    story: 'The music was blasting, the vibe was immaculate, and everyone had lined up their tracks on the shared Spotify Jam throughout the night. Then 2:00 AM hit, “cold/mess” started playing, and the whole room and souls inside died.',
    rule: 'Four friends have decent taste and are telling the truth. Whoever played Pratik Kuhad has terrible music taste and is lying. Needs to be found and smacked on their heads (lightly, no fights please).',
    mission: 'Cross-reference the party facts and everyone’s excuses to figure out who played Pratik Kuhad.',
    suspects: [ // photo = file name in public/img (Sarda is Vedant)
      { name: 'Sarda', photo: 'vedant', drink: 'Gin & Tonic', entry: 'On Time', activity: 'Making Maggi in the kitchen', quote: 'I was stuck in the kitchen stirring Maggi so I didn’t see who touched the phone. Everyone was constantly adding tracks to the Jam all night, I just assumed whoever queued that was already wasted and sad.' },
      { name: 'Aneesh', photo: 'aneesh', drink: 'Tequila Shots', entry: 'On Time', activity: 'Puking in the washroom', quote: 'I queued Rap way before my stomach gave up and I went to the washroom.' },
      { name: 'Tejas', photo: 'tejas', drink: 'Gin & Tonic', entry: 'On Time', activity: 'Dancing in the living room', quote: 'Why are you guys looking at me? I’ve been dancing in the living room all night. I queued a Weeknd song, not that sad shit.' },
      { name: 'Kanaka', photo: 'kanaka', drink: 'Gin & Tonic', entry: 'On Time', activity: 'Texting her ex', quote: 'I was literally playing music for the longest time earlier, everyone loved it before, how can it be me?' },
      { name: 'Krisha', photo: 'krisha', drink: 'Tequila Shots', entry: 'Late', activity: 'Smoking a cig on the balcony', quote: 'I’ve been out on the balcony smoking a cig. I didn’t play any music tonight, though I did notice a glass of gin sitting right next to the phone with the playlist.' } ],
    queue: { head: ['Track', 'Artist', 'Genre'], rows: [
      ['“cold/mess”', 'Pratik Kuhad', 'Sad Indie'],
      ['“Die For You”', 'The Weeknd', 'R&B'],
      ['“Timeless”', 'The Weeknd & Playboi Carti', 'Rap'],
      ['“Espresso”', 'Sabrina Carpenter', 'Pop'],
      ['“APT.”', 'ROSÉ & Bruno Mars', 'Pop'] ] },
    facts: [
      'Neither of the people drinking Tequila Shots queued R&B or Pop.',
      'Whoever queued Rap arrived On Time and was not making Maggi.',
      'Whoever was making Maggi in the kitchen queued a track by The Weeknd, and whoever queued Sad Indie left their glass sitting right next to the playlist phone.',
      'Three people queued 1 track each, one person queued 2 Pop tracks, and one person queued 0 tracks. Neither the 2-track person nor the 0-track person was dancing in the living room.' ],
    answer: 'Tejas',
  },

  // Newlywed Guide: one host-only note per round (key = round number). Paste each round's text here; blank lines separate paragraphs.
  guides: {
    1: 'You have to team up and play this round. Anyone who buzzes, either of the teammates can answer.',
    2: 'Top of the leaderboard? Bottoms up! Whoever is leading right now has to chug their drink.',
    3: 'I revive the first person(s) who get eliminated.',
    4: 'Points Loot - Winners of each round, will get to deduct 10 from anyone else',
    5: 'Person with the lowest score plays alone for this round. They get +10 for each right answer and 0 for each wrong one',
    // Round 6 has two separate notes; the host can show either one on the big screen.
    6: ['(i) Bottom People will decide who will go against who in the game of Vyayam', '(ii) One person from the elimination will get back into the game and enter the finale'],
    7: 'You must take help of one player who has been eliminated and share the winning prize',
  },

  // Intro + rules shown on the presenter and on phones at the start of every round (from the Quizmas doc).
  intros: {
    1: { title: 'Griddle', intro: 'This is the one serious, proper quizzing round of the night. The board has 5 categories with 5 questions each, worth 10 to 50 points. You play this round on your own.', rules: [
      'You play alone. If you decide to open the Newlywed Guide, then I can pair you up.',
      'If you are paired up, either of you can buzz and either of you can answer.',
      'Hit the buzzer on your phone when you want to answer. The first person to buzz gets to answer.',
      'Answer only when asked. Do not shout out the answer.',
      'A correct answer earns the question’s points. If you are paired up, both of you get them.',
      'There is no negative marking in this round. If the answer is wrong, the next person to buzz gets a go.',
      'We have enough rounds of chaos later. This one we take seriously.' ] },
    2: { title: 'Dino-mite or Dino-might-not', intro: 'New dinosaurs are being discovered as we speak, and some of them have been named in truly absurd ways. For each dinosaur, we will tell you its name and why it got that name. You tell us whether it is Dino-Might (true) or Dino-Might-Not (false).', rules: [
      'Each question gives you a dinosaur’s name and the story of how it was named.',
      'Answer Dino-Might if you think the story is true, or Dino-Might-Not if you think it is not.',
      'Answer on your phone before the timer runs out. Your first answer is final.',
      'Each correct answer earns you 10 points. A wrong or missing answer earns nothing.' ] },
    3: { title: 'Foot Fetish', intro: 'Two people will be shown on the big screen. Your job is to guess which of them is taller.', rules: [
      'You only have 30 seconds for each question, so answer fast. Your first answer is final.',
      'Each correct answer earns you 10 points and takes you on to the next question.',
      'A wrong answer eliminates you from the round.',
      'If the time runs out before you answer, you are also out of the round.',
      'This round decides who goes the distance.' ] },
    4: { title: 'Guestimates', intro: 'This is a fun round and my favourite. You definitely do not know the answers to any of these questions, but guess anyway. The closest guess wins.', rules: [
      'Type your best guess on your phone before the timer runs out.',
      'Once time is up, everyone’s guesses appear on the big screen next to the real answer.',
      'Tees Maar Khann will decide who is the closest to the answer.',
      'Only the winner of each question gets the 10 points.',
      'You can try to convince me, but no fighting please. I am a married man now.' ] },
    5: { title: 'Blind Date', intro: 'Each of you has been secretly paired with another player, and nobody knows who their partner is. Every question is trivia based. Guess the correct answer, and hope your partner does too.', rules: [
      'Your partner stays secret until the end of the round.',
      'Each question has four options. Pick one on your phone before the timer runs out.',
      'You answer on your own, but your result depends on your partner’s answer too.',
      'For each question: if both of you get it right, you each get +10 points. If only one of you gets it right, nobody gets anything. If both of you get it wrong, you each lose 10 points.',
      'At the end of the round, the big screen reveals all the pairs and how each pair did on every question. Points are added then.' ] },
    6: { title: 'Girls do it, so do Boys. Vyayam', intro: 'Time to get moving. This is a game of head, shoulders, knees and toes.', rules: [
      'You compete against one other player. Your opponent is announced on the big screen.',
      'The winner of each match gets +30 points. The loser gets −30 points.',
      'At the end of the round, the finalists go through to the finale.' ] },
    7: { title: 'Finale', intro: 'Finalists, solve the puzzle on the screen. The first one to solve it wins!', rules: [] },
  },
  // Seconds per question (rounds 1, 6 and 7 have no timer)
  seconds: { 2: 120, 3: 30, 4: 120, 5: 120 },
  points: { tf: 10, taller: 10, guess: 10, pairBoth: 10, pairNone: -10 },
};

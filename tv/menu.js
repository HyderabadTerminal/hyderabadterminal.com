/*  1more — TV menu data
    Edit prices / names here. `img` is the file name in /tv/img (without .webp).
    Items without `img` are listed on the board but skipped in the big photo rotation.
    `off: true` hides an item that is currently discontinued (# in final_menu.txt); remove it to bring the item back.
    A category with nothing left to show disappears from the tabs.
    Source of truth for names and prices: final_menu.txt (prices in ₹, GST included). */
window.MENU = [
  // limited-time offer: delete this block (and its TICKER line) when it ends, then re-record the video
  {
    id: "offer", tab: "New Year", title: "New Year Offer",
    items: [
      { name: "Chicken Biryani + Coke", short: "Chicken Biryani + Coke", price: 99, img: "new-year-chicken-biryani-coke", steam: true,
        desc: "New Year Offer: chicken biryani with a chilled Coke at just ₹99", tags: ["New Year Offer"] },
      { name: "Mutton Biryani + Coke", short: "Mutton Biryani + Coke", price: 199, img: "new-year-mutton-biryani-coke-2",
        desc: "New Year Offer: mutton biryani with a chilled Coke at just ₹199", tags: ["New Year Offer"] },
    ],
  },
  {
    id: "snacks", tab: "Starters", title: "Starters",
    items: [
      { name: "Classic Golden Fries", short: "Golden Fries", price: 89, img: "classic-golden-fries",
        desc: "Crisp, golden fries, lightly salted and served hot" },
      { name: "Cheesy Chicken Loaded Fries", short: "Chicken Loaded Fries", price: 129, img: "cheesy-chicken-loaded-fries",
        desc: "Fries with spiced chicken & molten cheese", tags: ["Cheesy"] },
      { off: true, name: "Dragon Glazed Chicken Drumettes", short: "Dragon Drumettes", price: 159, img: "dragon-glazed-chicken-drumettes",
        desc: "Fiery glazed chicken drumettes with a hot dip", tags: ["Spicy"] },
      { off: true, name: "Cheesy Chicken Cone", short: "Cheesy Chicken Cone", price: 69, unit: "each", img: "cheesy-chicken-cone-each",
        desc: "Crisp cones loaded with spiced chicken & molten cheese", tags: ["Cheesy"] },
      { off: true, name: "Crunchy Chicken Twist", short: "Chicken Twist", price: 149, img: "crunchy-chicken-twist",
        desc: "Crunchy twisted chicken spirals, fried golden" },
      { off: true, name: "Golden Crunch Chicken Roll", short: "Crunch Chicken Roll", price: 149, img: "golden-crunch-chicken-roll",
        desc: "Golden-fried rolls packed with a juicy chicken filling" },
      { off: true, name: "Steamed Chicken Momo", qty: "6 pcs", short: "Chicken Momo (6)", price: 149, img: "steamed-chicken-momo-6-pcs", steam: true,
        desc: "Six juicy steamed dumplings with fiery red chutney" },
      { off: true, name: "Steamed Mutton Momo with Mutton Soup", qty: "6 pcs", short: "Mutton Momo + Soup", price: 239,
        img: "steamed-mutton-momo-with-mutton-soup-6-pcs", steam: true,
        desc: "Six mutton dumplings with a bowl of hot mutton soup" },
      { off: true, name: "Crispy Chicken Bites", short: "Chicken Bites", price: 99, img: "crispy-chicken-bites",
        desc: "Crunchy bite-sized chicken with a creamy dip" },
      { name: "Chicken Wings", short: "Chicken Wings", variant: "Fried / Roasted", price: 199, img: "chicken-wings-fried-roasted",
        desc: "Juicy chicken wings, fried or roasted, your pick" },
      { name: "Mutton Boti Kebab", short: "Mutton Boti Kebab", price: 249, img: "mutton-boti-kebab",
        desc: "Smoky, spice-marinated mutton boti with mint chutney", tags: ["Smoky"] },
    ],
  },
  {
    id: "pizza", tab: "Pizzas", title: "Pizza",
    items: [
      { off: true, name: "Tandoori Chicken Tikka Feast", short: "Chicken Tikka Feast", price: 199, img: "tandoori-chicken-tikka-feast", steam: true,
        desc: "Tandoori chicken tikka & capsicum on a crisp, cheesy base" },
      { off: true, name: "Chargrilled Seekh Overload Mutton Pizza", short: "Seekh Overload Mutton", price: 299,
        img: "chargrilled-seekh-overload-mutton-pizza", steam: true,
        desc: "Chargrilled mutton seekh, green chillies & a cool mint drizzle", tags: ["Smoky"] },
      { off: true, name: "Spiced Mutton & Cheese Pizza", short: "Mutton & Cheese", price: 299, img: "spiced-mutton-and-cheese-pizza", steam: true,
        desc: "Spiced mutton, onion & green chilli on melted cheese", tags: ["Cheesy"] },
      { off: true, name: "Zesty Minced Chicken Pizza", short: "Minced Chicken", price: 199, img: "zesty-minced-chicken-pizza", steam: true,
        desc: "Zesty minced chicken, red onion & bubbling cheese" },
    ],
  },
  {
    id: "wraps", tab: "Wraps", title: "Wraps",
    items: [
      { name: "Spiced Murgh Keema Wrap", short: "Murgh Keema Wrap", price: 129, img: "spiced-murgh-keema-rumali-wrap",
        desc: "Spiced chicken keema rolled in a soft, warm wrap" },
      { off: true, name: "Peri-Peri Crispy Chicken Tikka Wrap", short: "Peri-Peri Tikka Wrap", price: 129,
        img: "peri-peri-crispy-chicken-tikka-wrap", tags: ["Spicy"],
        desc: "Crispy chicken tikka with a fiery peri-peri kick" },
      { off: true, name: "Slow Roasted Bhuna Murgh Wrap", short: "Bhuna Murgh Wrap", price: 149, img: "slow-roasted-bhuna-murgh-wrap",
        desc: "Slow-roasted bhuna chicken in a warm grilled wrap" },
      { name: "Grilled Chicken Tikka Wrap", short: "Chicken Tikka Wrap", price: 139, img: "grilled-chicken-tikka-wrap",
        desc: "Smoky chicken tikka rolled in a soft grilled wrap" },
      { name: "Tawa-Seared Mutton Keema Wrap", short: "Mutton Keema Wrap", price: 249, img: "tawa-seared-mutton-keema-wrap",
        desc: "Tawa-seared mutton keema, onion & mint in a warm wrap" },
      { name: "Mutton Kebab Wrap", short: "Mutton Kebab Wrap", price: 269, img: "mutton-kebab-wrap",
        desc: "Mutton kebabs, onion & mint chutney in a warm wrap" },
    ],
  },
  {
    id: "og", tab: "The OG", title: "The OG Menu",
    items: [
      { name: "Royal Dum Murgh Biryani", short: "Murgh Biryani", price: 169, img: "royal-dum-murgh-biryani", steam: true,
        desc: "Dum chicken biryani, fried onions & lemon", tags: ["Signature"] },
      { name: "Slow-Cooked Shahi Murgh Haleem", short: "Murgh Haleem", price: 169, img: "slow-cooked-shahi-murgh-haleem", steam: true,
        desc: "Slow-cooked chicken haleem, fried onions & a squeeze of lemon" },
      { name: "Deccani Slow-Braised Mutton Haleem", short: "Mutton Haleem", price: 249, img: "deccani-slow-braised-mutton-haleem", steam: true,
        desc: "Slow-braised haleem with cashews & mint", tags: ["Signature"] },
      { name: "Tawa-Spiced Murgh Keema & Butter Pao / Lachha Paratha", short: "Murgh Keema + Pao / Paratha", price: 199,
        img: "tawa-spiced-murgh-keema-and-butter-pao", steam: true,
        desc: "Tawa-spiced chicken keema with buttered pao or lachha paratha" },
      { name: "Mumbai Mutton Keema Pao / Lachha Paratha", short: "Mutton Keema + Pao / Paratha", price: 249, img: "mumbai-mutton-keema-pao", steam: true,
        desc: "Spiced mutton keema with buttered pao or lachha paratha" },
    ],
  },
  {
    id: "drinks", tab: "Drinks", title: "Beverages & Mojitos",
    items: [
      { name: "Cold Drinks", short: "Cold Drinks", price: 29, img: "cold-drinks",
        desc: "Chilled soft drinks" },
      { name: "Masala Cold Drinks", short: "Masala Cold Drinks", price: 45, img: "masala-cold-drinks",
        desc: "Chilled soft drink with a tangy masala twist" },
      { name: "Fresh Lime Soda", short: "Fresh Lime Soda", price: 50, img: "fresh-lime-soda",
        desc: "Fresh lime, soda & ice, sweet or salted" },
      { name: "Green Apple Mojito", short: "Green Apple Mojito", price: 75, img: "green-apple-mojito",
        desc: "Green apple, mint & lime over crushed ice" },
      { name: "Blue Lagoon Mojito", short: "Blue Lagoon Mojito", price: 75, img: "blue-lagoon-mojito",
        desc: "Blue curaçao syrup, mint & lime over crushed ice" },
      { name: "Watermelon Mojito", short: "Watermelon Mojito", price: 75, img: "watermelon-mojito",
        desc: "Watermelon, mint & lime over crushed ice" },
      { name: "Kala Khatta Mojito", short: "Kala Khatta Mojito", price: 75, img: "kala-khatta-mojito",
        desc: "Tangy kala khatta, mint & lime over crushed ice" },
      { name: "Lover's Sorbet", short: "Lover's Sorbet", price: 99, img: "lovers-sorbet",
        desc: "A chilled, fruity sorbet drink" },
      { name: "Paan Sorbet", short: "Paan Sorbet", price: 75, img: "paan-sorbet",
        desc: "Cool, refreshing paan-flavoured sorbet drink" },
      { name: "Virgin Mojito", short: "Virgin Mojito", price: 75, img: "virgin-mojito",
        desc: "Classic mint, lime & soda over crushed ice" },
    ],
  },
  {
    id: "combos", tab: "Combos", title: "Combos",
    items: [
      { name: "The Student Hunger Buster", short: "Hunger Buster", price: 249, img: "the-student-hunger-buster",
        desc: "Spiced Murgh Keema Wrap + Classic Golden Fries + Any Mojito" },
      { name: "The Quick Wrap & Sip", short: "Quick Wrap & Sip", price: 189, img: "the-quick-wrap-and-sip",
        desc: "Grilled Chicken Tikka Wrap + Any Mojito" },
      { name: "The Bhuna Feast Box", short: "Bhuna Feast Box", price: 309, img: "the-bhuna-feast-box",
        desc: "Grilled Chicken Tikka Wrap + Cheesy Chicken Loaded Fries + Any Mojito" },
      { name: "Loaded Fries & Mojito", short: "Loaded Fries + Mojito", price: 179, img: "cheesy-chicken-loaded-fries-any-mojito",
        desc: "Cheesy Chicken Loaded Fries + Any Mojito" },
      { name: "The Royal Biryani Chill", short: "Royal Biryani Chill", price: 219, img: "the-royal-biryani-chill",
        desc: "Royal Dum Murgh Biryani + Any Mojito" },
      { name: "The Mutton Lover's Box", short: "Mutton Lover's Box", price: 369, img: "the-mutton-lovers-box",
        desc: "Tawa-Seared Mutton Keema Wrap + Classic Golden Fries + Any Mojito" },
    ],
  },
];

// only what is on sale reaches the board, the video and the poster
window.MENU = window.MENU
  .map((c) => Object.assign({}, c, { items: c.items.filter((i) => !i.off) }))
  .filter((c) => c.items.length);

window.TICKER = [
  "New Year Offer: Chicken Biryani + Coke ₹99 · Mutton Biryani + Coke ₹199",
  "Infocity Square Food Court", "The Food Cluster", "Patia, Bhubaneswar",
  "+91 90788 86047", "Leave no crumbs", "Unforgettable taste",
];

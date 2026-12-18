/*  1more — TV menu data
    Edit prices / names here. `img` is the file name in /tv/img (without .webp).
    Items without `img` are listed on the board but skipped in the big photo rotation. */
window.MENU = [
  {
    id: "snacks", tab: "Snacks", title: "Snacks & Starters",
    items: [
      { name: "French Fry Masala Chaat", short: "Fries Masala Chaat", price: 99, img: "fries-masala-chat",
        desc: "Golden fries tossed in chaat masala, sev, onion & pomegranate" },
      { name: "Spicy Chicken Lollypops", short: "Chicken Lollypops", price: 149, img: "fiery-lollypops",
        desc: "Fiery glazed chicken lollypops with a hot dip", tags: ["Spicy"] },
      { name: "Cheesy Chicken Cone", short: "Cheesy Chicken Cone", price: 59, unit: "each", img: "chicken-cheesy-cones",
        desc: "Crisp cones loaded with spiced chicken & molten cheese", tags: ["Cheesy"] },
      { name: "Chicken Spiral", short: "Chicken Spiral", price: 149 },
      { name: "Crunchy Roll", short: "Crunchy Roll", price: 149, img: "crunchy-chicken-roll",
        desc: "Golden-fried rolls packed with a juicy chicken filling" },
      { name: "Steamed Chicken Momo", qty: "6 pcs", short: "Chicken Momo (6)", price: 149, img: "chicken-momo", steam: true,
        desc: "Six juicy steamed dumplings with fiery red chutney" },
      { name: "Steamed Mutton Momo with Mutton Soup", qty: "6 pcs", short: "Mutton Momo + Soup", price: 199,
        img: "mutton-momo-with-mutton-soup", steam: true,
        desc: "Six mutton dumplings with a bowl of hot mutton soup" },
      { name: "Chicken Nuggets", short: "Chicken Nuggets", price: 99, img: "chicken-nuggets",
        desc: "Crunchy bite-sized nuggets with a creamy dip" },
      { name: "Chicken Wings", short: "Chicken Wings", variant: "Fried / Roasted", price: 199 },
      { name: "Mutton Bihari Kebab", short: "Mutton Bihari Kebab", price: 99, img: "mutton-bihari-kebabs",
        desc: "Smoky, spice-marinated mutton kebabs with mint chutney", tags: ["Smoky"] },
    ],
  },
  {
    id: "pizza", tab: "Pizzas", title: "Pizza",
    items: [
      { name: "Chicken Tikka Pizza", short: "Chicken Tikka Pizza", price: 199, img: "chicken-tikka-pizza", steam: true,
        desc: "Tandoori chicken tikka & capsicum on a crisp, cheesy base" },
      { name: "Mutton Kebab Pizza", short: "Mutton Kebab Pizza", price: 299, img: "mutton-kebab-pizza", steam: true,
        desc: "Juicy mutton kebab, green chillies & a cool mint drizzle" },
      { name: "Mutton Keema Pizza", short: "Mutton Keema Pizza", price: 299, img: "mutton-keema-pizza", steam: true,
        desc: "Spiced mutton keema, onion & green chilli on melted cheese" },
      { name: "Chicken Keema Pizza", short: "Chicken Keema Pizza", price: 199, img: "chicken-keema-pizza", steam: true,
        desc: "Minced chicken keema, red onion & bubbling cheese" },
    ],
  },
  {
    id: "wraps", tab: "Wraps", title: "Wraps",
    items: [
      { name: "Chicken Tikka Wrap", short: "Chicken Tikka Wrap", price: 99, img: "chicken-tikka-wrap",
        desc: "Smoky chicken tikka rolled in a soft grilled wrap" },
      { name: "Mutton Kebab Wrap", short: "Mutton Kebab Wrap", price: 249, img: "mutton-kebab-wrap",
        desc: "Mutton kebabs, onion & mint chutney in a warm wrap" },
    ],
  },
  {
    id: "og", tab: "The OG", title: "The OG Menu",
    items: [
      { name: "Hyderabadi Biryani", short: "Biryani", price: 149, img: "chicken-hyderabadi-biryani", steam: true,
        desc: "Fragrant dum biryani with boiled egg, fried onions & lemon", tags: ["Signature"] },
      { name: "Chicken Haleem", short: "Chicken Haleem", price: 149, img: "chicken-hyderabadi-haleem", steam: true,
        desc: "Slow-cooked Hyderabadi haleem, fried onions & a squeeze of lemon" },
      { name: "Mutton Haleem", short: "Mutton Haleem", price: 249, img: "mutton-hyderabadi-haleem", steam: true,
        desc: "Rich, slow-cooked mutton haleem topped with cashews & mint", tags: ["Signature"] },
      { name: "Chicken Keema Pao", short: "Chicken Keema Pao", price: 199, img: "chicken-keema-pao", steam: true,
        desc: "Spiced chicken keema with soft buttered pao" },
      { name: "Mutton Keema Pao", short: "Mutton Keema Pao", price: 249, img: "mutton-keema-pao", steam: true,
        desc: "Spiced mutton keema with soft buttered pao" },
    ],
  },
];

window.TICKER = [
  "Infocity Square Food Court", "The Food Cluster", "Patia, Bhubaneswar",
  "+91 90788 86047", "Leave no crumbs", "Unforgettable taste",
];

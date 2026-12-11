import { getUser } from "./users";
import beachImage from "../assets/images/beach.jpg";
import libraryImage from "../assets/images/library.jpg";
import coffeeImage from "../assets/images/coffee.jpg";
import booksImage from "../assets/images/books.jpg";

export const initialPosts = [
  {
    id: "post-hodan-beach",
    author: getUser("hodan"),
    time: "42 min",
    location: "Liido Beach, Mogadishu",
    content:
      "Subax wanaagsan, Mogadishu! ☀️\n\nThe city feels brand new after last night's rain. Qaxwo by the water, salt in the air, and nowhere else to be. This is my kind of Saturday.\n\n#Mogadishu #SomaliCoast",
    image: beachImage,
    imageAlt: "Turquoise water and soft sand at Liido Beach",
    likes: 248,
    shares: 14,
    comments: [
      {
        id: "comment-1",
        author: getUser("sagal"),
        text: "Mashallah, the light is perfect! 😍",
        time: "18 min",
      },
      {
        id: "comment-2",
        author: getUser("farah"),
        text: "Looks like I know where I'm going this weekend.",
        time: "6 min",
      },
    ],
  },
  {
    id: "post-mohamed-library",
    author: getUser("mohamed"),
    time: "1 h",
    location: "Hargeisa, Somalia",
    content:
      "We officially opened the doors to the new community library today — 2,000 books, free Wi-Fi, and a reading corner for the little ones. 📚✨\n\nThis started as a group chat idea 8 months ago. Thank you to everyone who donated a book or a Saturday.\n\n#HargeisaReads #Wadaag",
    image: libraryImage,
    imageAlt: "Warm wooden shelves filled with books in a community library",
    likes: 512,
    shares: 38,
    comments: [
      {
        id: "comment-3",
        author: getUser("ayaan"),
        text: "This is wonderful. Count me in for the next reading day!",
        time: "41 min",
      },
      {
        id: "comment-4",
        author: getUser("hibo"),
        text: "So proud of this community. 💚",
        time: "27 min",
      },
    ],
  },
  {
    id: "post-sagal-breakfast",
    author: getUser("sagal"),
    time: "2 h",
    location: "Kismayo, Somalia",
    content:
      "Unpopular opinion: canjeero with honey and shaah is the best breakfast in the world.\n\nI will not be taking questions. 🍯☕️\n\n#SomaliFood",
    likes: 96,
    shares: 3,
    comments: [
      {
        id: "comment-5",
        author: getUser("hodan"),
        text: "No questions here. You are completely right.",
        time: "1 h",
      },
      {
        id: "comment-6",
        author: getUser("yusuf"),
        text: "The honey has to be warm though. That's the rule.",
        time: "52 min",
      },
    ],
  },
  {
    id: "post-yusuf-build",
    author: getUser("yusuf"),
    time: "3 h",
    location: "Bosaso, Somalia",
    content:
      "Late-night build session at the new co-working space. ⚡️\n\nWe're working on a small app that helps local shops accept mobile payments without extra hardware. If you're building in Somalia, drop a comment — I'd love to hear what you're working on.\n\n#BuildInSomalia #Tech",
    image: coffeeImage,
    imageAlt: "A laptop and a cup of coffee on a wooden desk",
    likes: 187,
    shares: 9,
    comments: [
      {
        id: "comment-7",
        author: getUser("mohamed"),
        text: "This is exactly what small businesses need. Keep going!",
        time: "2 h",
      },
    ],
  },
  {
    id: "post-ayaan-reading",
    author: getUser("ayaan"),
    time: "5 h",
    location: "Hargeisa, Somalia",
    content:
      "Current read: “The House of Rust” — a beautiful reminder that home is something we carry with us. 📖\n\nWhat are you reading this week? I need recommendations for my next cup of shaah moment.",
    image: booksImage,
    imageAlt: "A stack of books resting on a table beside a window",
    likes: 142,
    shares: 5,
    comments: [
      {
        id: "comment-8",
        author: getUser("naima"),
        text: "Try “Africanis” next. You'll finish it in one sitting.",
        time: "3 h",
      },
    ],
  },
  {
    id: "post-hibo-voices",
    author: getUser("hibo"),
    time: "Yesterday",
    location: "Djibouti",
    content:
      "A gentle reminder: your voice matters, even when it shakes.\n\nShare your story — someone out there needs to hear it. 💚\n\n#Wadaag #SomaliVoices",
    likes: 321,
    shares: 21,
    comments: [
      {
        id: "comment-9",
        author: getUser("amina"),
        text: "Needed this today. Thank you, Hibo.",
        time: "22 h",
      },
      {
        id: "comment-10",
        author: getUser("sagal"),
        text: "Saving this for the days I forget. 💚",
        time: "20 h",
      },
    ],
  },
];

export const trends = [
  {
    id: "trend-1",
    topic: "#Mogadishu",
    category: "Trending in Somalia",
    posts: "4,218 posts",
  },
  {
    id: "trend-2",
    topic: "#HargeisaReads",
    category: "Books & community",
    posts: "1,864 posts",
  },
  {
    id: "trend-3",
    topic: "#SomaliFood",
    category: "Food & drink",
    posts: "982 posts",
  },
  {
    id: "trend-4",
    topic: "#BuildInSomalia",
    category: "Technology",
    posts: "641 posts",
  },
];

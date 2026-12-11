import { getUser } from "./users";
import booksCover from "../assets/images/books.jpg";
import libraryCover from "../assets/images/library.jpg";
import coffeeCover from "../assets/images/coffee.jpg";
import beachCover from "../assets/images/beach.jpg";
import cityCover from "../assets/images/city.jpg";
import desertCover from "../assets/images/desert.jpg";

export const stories = [
  {
    id: "story-ayaan",
    user: getUser("ayaan"),
    cover: booksCover,
    caption: "Slow morning, good book. 📖",
    time: "12 min",
    location: "Hargeisa",
  },
  {
    id: "story-mohamed",
    user: getUser("mohamed"),
    cover: libraryCover,
    caption: "Library day. The shelves are finally full!",
    time: "28 min",
    location: "Hargeisa",
  },
  {
    id: "story-hodan",
    user: getUser("hodan"),
    cover: beachCover,
    caption: "Liido at golden hour. No filter needed.",
    time: "1 h",
    location: "Mogadishu",
  },
  {
    id: "story-naima",
    user: getUser("naima"),
    cover: coffeeCover,
    caption: "Qaxwo break with the best company.",
    time: "2 h",
    location: "Mogadishu",
  },
  {
    id: "story-farah",
    user: getUser("farah"),
    cover: cityCover,
    caption: "City lights and a late walk home.",
    time: "2 h",
    location: "Garowe",
  },
  {
    id: "story-hibo",
    user: getUser("hibo"),
    cover: desertCover,
    caption: "On the road. The quiet is the destination.",
    time: "3 h",
    location: "Djibouti",
  },
  {
    id: "story-sagal",
    user: getUser("sagal"),
    cover: coffeeCover,
    caption: "Shaah first, everything else after. ☕️",
    time: "5 h",
    location: "Kismayo",
  },
];

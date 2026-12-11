import aminaAvatar from "../assets/avatars/amina.jpg";
import hodanAvatar from "../assets/avatars/hodan.jpg";
import mohamedAvatar from "../assets/avatars/mohamed.jpg";
import sagalAvatar from "../assets/avatars/sagal.jpg";
import yusufAvatar from "../assets/avatars/yusuf.jpg";
import ayaanAvatar from "../assets/avatars/ayaan.jpg";
import naimaAvatar from "../assets/avatars/naima.jpg";
import farahAvatar from "../assets/avatars/farah.jpg";
import hiboAvatar from "../assets/avatars/hibo.jpg";

export const currentUser = {
  id: "amina",
  name: "Amina Yusuf",
  handle: "amina.yusuf",
  avatar: aminaAvatar,
  location: "Mogadishu, Somalia",
  bio: "Designer, storyteller & qaxwo enthusiast. Sharing the good things.",
  verified: true,
  stats: {
    posts: 128,
    followers: 12400,
    following: 486,
  },
};

export const users = [
  currentUser,
  {
    id: "hodan",
    name: "Hodan Ali",
    handle: "hodanali",
    avatar: hodanAvatar,
    location: "Mogadishu, Somalia",
    bio: "Travel, culture and the Somali coast.",
    verified: true,
    stats: { posts: 342, followers: 8200, following: 311 },
  },
  {
    id: "mohamed",
    name: "Mohamed Abdi",
    handle: "mohamedabdi",
    avatar: mohamedAvatar,
    location: "Hargeisa, Somalia",
    bio: "Community builder. Books for every neighborhood.",
    verified: true,
    stats: { posts: 219, followers: 21600, following: 184 },
  },
  {
    id: "sagal",
    name: "Sagal Ahmed",
    handle: "sagalahmed",
    avatar: sagalAvatar,
    location: "Kismayo, Somalia",
    bio: "Food, family and very strong opinions about breakfast.",
    verified: false,
    stats: { posts: 97, followers: 4100, following: 265 },
  },
  {
    id: "yusuf",
    name: "Yusuf Jama",
    handle: "yusufjama",
    avatar: yusufAvatar,
    location: "Bosaso, Somalia",
    bio: "Software engineer building useful things for home.",
    verified: true,
    stats: { posts: 156, followers: 6800, following: 142 },
  },
  {
    id: "ayaan",
    name: "Ayaan Warsame",
    handle: "ayaanwarsame",
    avatar: ayaanAvatar,
    location: "Hargeisa, Somalia",
    bio: "Books, art and slow mornings.",
    verified: false,
    stats: { posts: 88, followers: 2300, following: 190 },
  },
  {
    id: "naima",
    name: "Naima Hassan",
    handle: "naimahassan",
    avatar: naimaAvatar,
    location: "Mogadishu, Somalia",
    bio: "Photographer. Chasing light and honest moments.",
    verified: false,
    stats: { posts: 401, followers: 9100, following: 230 },
  },
  {
    id: "farah",
    name: "Farah Osman",
    handle: "farahosman",
    avatar: farahAvatar,
    location: "Garowe, Somalia",
    bio: "Football, community and a little bit of chaos.",
    verified: false,
    stats: { posts: 76, followers: 1800, following: 320 },
  },
  {
    id: "hibo",
    name: "Hibo Mohamed",
    handle: "hibomohamed",
    avatar: hiboAvatar,
    location: "Djibouti",
    bio: "Culture writer. Stories that travel well.",
    verified: true,
    stats: { posts: 264, followers: 5700, following: 198 },
  },
];

export function getUser(id) {
  return users.find((user) => user.id === id);
}

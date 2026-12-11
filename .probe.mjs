const base = "https://yizjxdtktkbqdzmjcveq.supabase.co/rest/v1";
const key = "sb_publishable_NO_uJJrQOP2GCaDK2dGsPg_IadianLD";
const tests = [
  "posts?select=author:profiles!posts_user_id_fkey(username)&limit=0",
  "posts?select=community:communities!posts_community_id_fkey(name)&limit=0",
  "communities?select=owner:profiles!communities_owner_id_fkey(username)&limit=0",
  "comments?select=author:profiles!comments_user_id_fkey(username)&limit=0",
  "post_media?select=post:posts!post_media_post_id_fkey(id)&limit=0",
  "post_hashtags?select=post:posts!post_hashtags_post_id_fkey(id)&limit=0",
  "post_hashtags?select=hashtag:hashtags!post_hashtags_hashtag_id_fkey(name)&limit=0",
];
for (const t of tests) {
  const res = await fetch(`${base}/${t}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  console.log(res.status, t, (await res.text()).slice(0, 200));
}

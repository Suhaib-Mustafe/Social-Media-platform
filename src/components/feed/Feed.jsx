import { useState } from "react";
import Composer from "./Composer";
import PostCard from "./PostCard";
import Stories from "./Stories";
import Icon from "../ui/Icon";
import { currentUser } from "../../data/users";
import "./Feed.css";

const SEARCH_ALIASES = {
  muqdisho: "mogadishu",
  hargeysa: "hargeisa",
  boosaaso: "bosaso",
  kismaayo: "kismayo",
};

function Feed({
  posts,
  stories,
  query,
  onClearSearch,
  onCreatePost,
  onOpenStory,
  onAddStory,
  onHidePost,
}) {
  const searchTerm = query.trim();
  const isSearching = searchTerm.length > 0;
  const rawQuery = searchTerm.toLowerCase().replace(/^#/, "").trim();
  const normalizedQuery = SEARCH_ALIASES[rawQuery] || rawQuery;

  const filteredPosts = isSearching
    ? posts.filter((post) =>
        [post.content, post.author.name, post.author.handle, post.location]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery),
      )
    : posts;

  const [today] = useState(() =>
    new Date().toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    }),
  );

  return (
    <main className="feed">
      <header className="feed-header">
        <div className="feed-header__copy">
          <p className="feed-header__eyebrow">
            <span className="feed-header__dot" />
            {isSearching ? "Search" : today}
          </p>
          <h1>
            {isSearching ? "Search results" : `Welcome back, ${currentUser.name.split(" ")[0]} 👋`}
          </h1>
          <p className="feed-header__subtitle">
            {isSearching
              ? "Here is what we found across your community."
              : "Here's what your community is sharing today."}
          </p>
        </div>

        {!isSearching && (
          <span className="feed-header__badge">
            <Icon name="sparkles" size={14} />
            Live feed
          </span>
        )}
      </header>

      {isSearching ? (
        <div className="feed-filter card">
          <span className="feed-filter__label">
            <Icon name="search" size={16} />
            Showing results for <strong>“{searchTerm}”</strong>
          </span>
          <button type="button" className="btn btn--soft btn--sm" onClick={onClearSearch}>
            Clear search
          </button>
        </div>
      ) : (
        <>
          <Stories
            stories={stories}
            onOpenStory={onOpenStory}
            onAddStory={onAddStory}
          />
          <Composer user={currentUser} onCreatePost={onCreatePost} />
        </>
      )}

      <div className="feed-section">
        <h2>{isSearching ? "Posts" : "Latest posts"}</h2>
        <span>
          {isSearching
            ? `${filteredPosts.length} ${filteredPosts.length === 1 ? "result" : "results"}`
            : `${posts.length} updates`}
        </span>
      </div>

      {filteredPosts.length > 0 ? (
        <div className="feed-list">
          {filteredPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUser={currentUser}
              onHide={onHidePost}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state card">
          <span className="empty-state__icon">
            <Icon name="search" size={24} />
          </span>
          <h3>No posts found</h3>
          <p>
            Nothing matched “{searchTerm}”. Try another name, place or hashtag.
          </p>
          <button type="button" className="btn btn--primary" onClick={onClearSearch}>
            Back to your feed
          </button>
        </div>
      )}
    </main>
  );
}

export default Feed;

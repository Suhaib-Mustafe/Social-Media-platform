import { useState } from "react";
import Avatar from "../ui/Avatar";
import Icon from "../ui/Icon";
import { currentUser } from "../../data/users";
import { suggestedUsers } from "../../data/suggestions";
import { trends } from "../../data/posts";
import { formatCount } from "../../utils/format";
import coverImage from "../../assets/images/city.jpg";
import "./RightSidebar.css";

function SuggestedUser({ user }) {
  const [following, setFollowing] = useState(false);

  return (
    <div className="suggestion">
      <Avatar src={user.avatar} name={user.name} size={36} />
      <div className="suggestion__info">
        <span className="suggestion__name">{user.name}</span>
        <span className="suggestion__meta">
          {formatCount(user.stats.followers)} followers
        </span>
      </div>
      <button
        type="button"
        className={`follow-btn ${following ? "follow-btn--active" : ""}`}
        onClick={() => setFollowing((value) => !value)}
        aria-pressed={following}
      >
        {following ? "Following" : "Follow"}
      </button>
    </div>
  );
}

function RightSidebar({ onCreatePost, onTrendClick }) {
  return (
    <aside className="sidebar" aria-label="Discover more">
      <section className="profile-card card">
        <div
          className="profile-card__cover"
          style={{ backgroundImage: `url(${coverImage})` }}
          aria-hidden="true"
        />
        <div className="profile-card__body">
          <div className="profile-card__avatar">
            <Avatar src={currentUser.avatar} name={currentUser.name} size={64} />
          </div>

          <div className="profile-card__name-row">
            <h2>{currentUser.name}</h2>
            {currentUser.verified && (
              <Icon name="verified" size={14} className="profile-card__verified" />
            )}
          </div>
          <p className="profile-card__handle">@{currentUser.handle}</p>
          <p className="profile-card__bio">{currentUser.bio}</p>
          <p className="profile-card__location">
            <Icon name="location" size={12} />
            {currentUser.location}
          </p>

          <div className="profile-card__stats">
            <div>
              <strong>{formatCount(currentUser.stats.posts)}</strong>
              <span>Posts</span>
            </div>
            <div>
              <strong>{formatCount(currentUser.stats.followers)}</strong>
              <span>Followers</span>
            </div>
            <div>
              <strong>{formatCount(currentUser.stats.following)}</strong>
              <span>Following</span>
            </div>
          </div>

          <button type="button" className="btn btn--soft profile-card__cta" onClick={onCreatePost}>
            <Icon name="plus" size={15} />
            Share something
          </button>
        </div>
      </section>

      <section className="sidebar-card card">
        <div className="sidebar-card__header">
          <h2>Suggested for you</h2>
          <span className="sidebar-card__meta">{suggestedUsers.length} people</span>
        </div>
        <div className="suggestion-list">
          {suggestedUsers.map((user) => (
            <SuggestedUser key={user.id} user={user} />
          ))}
        </div>
      </section>

      <section className="sidebar-card card">
        <div className="sidebar-card__header">
          <h2 className="sidebar-card__title-with-icon">
            <span className="sidebar-card__icon">
              <Icon name="trending" size={14} />
            </span>
            Trending in Somalia
          </h2>
        </div>
        <div className="trend-list">
          {trends.map((trend) => (
            <button
              key={trend.id}
              type="button"
              className="trend"
              onClick={() => onTrendClick(trend.topic)}
            >
              <span className="trend__category">{trend.category}</span>
              <span className="trend__topic">{trend.topic}</span>
              <span className="trend__posts">{trend.posts}</span>
            </button>
          ))}
        </div>
      </section>

      <footer className="sidebar__footer">
        <p>
          <span>About</span>
          <span aria-hidden="true">·</span>
          <span>Help</span>
          <span aria-hidden="true">·</span>
          <span>Privacy</span>
          <span aria-hidden="true">·</span>
          <span>Terms</span>
        </p>
        <p>© 2026 Wadaag. Made with care for the Somali community.</p>
      </footer>
    </aside>
  );
}

export default RightSidebar;

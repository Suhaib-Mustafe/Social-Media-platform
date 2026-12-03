import Avatar from "../ui/Avatar";
import Icon from "../ui/Icon";
import "./StoryCard.css";

function StoryCard({ story, isOwn = false, onOpen, onAdd }) {
  if (isOwn) {
    return (
      <button
        type="button"
        className="story-card story-card--own"
        onClick={onAdd}
        aria-label="Add to your story"
      >
        <span className="story-card__own-avatar">
          <Avatar src={story.user.avatar} name={story.user.name} size={58} />
          <span className="story-card__plus">
            <Icon name="plus" size={13} />
          </span>
        </span>
        <span className="story-card__own-title">Your story</span>
        <span className="story-card__own-hint">Add update</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      className="story-card"
      onClick={() => onOpen(story)}
      aria-label={`View ${story.user.name}'s story`}
    >
      <img
        className="story-card__image"
        src={story.cover}
        alt={`${story.user.name}'s story`}
        loading="lazy"
      />
      <span className="story-card__shade" aria-hidden="true" />
      <span className="story-card__avatar">
        <Avatar src={story.user.avatar} name={story.user.name} size={32} />
      </span>
      <span className="story-card__name">{story.user.name.split(" ")[0]}</span>
    </button>
  );
}

export default StoryCard;

import { useEffect } from "react";
import Avatar from "../ui/Avatar";
import Icon from "../ui/Icon";
import Modal from "../ui/Modal";
import "./StoryViewer.css";

function StoryViewer({ stories, index, onClose, onNavigate }) {
  const story = stories[index];
  const hasPrevious = index > 0;
  const hasNext = index < stories.length - 1;

  useEffect(() => {
    const handleArrows = (event) => {
      if (event.key === "ArrowLeft" && hasPrevious) {
        onNavigate(index - 1);
      }

      if (event.key === "ArrowRight" && hasNext) {
        onNavigate(index + 1);
      }
    };

    window.addEventListener("keydown", handleArrows);
    return () => window.removeEventListener("keydown", handleArrows);
  }, [hasNext, hasPrevious, index, onNavigate]);

  if (!story) {
    return null;
  }

  return (
    <Modal
      onClose={onClose}
      label={`${story.user.name}'s story`}
      className="story-viewer"
      overlayClassName="modal--story"
    >
      <div className="story-viewer__card">
        <img
          className="story-viewer__image"
          src={story.cover}
          alt={`Story shared by ${story.user.name}`}
        />
        <span className="story-viewer__shade" aria-hidden="true" />

        <div className="story-viewer__progress" aria-hidden="true">
          {stories.map((item, itemIndex) => (
            <span
              key={item.id}
              className={
                itemIndex < index
                  ? "is-complete"
                  : itemIndex === index
                    ? "is-active"
                    : ""
              }
            />
          ))}
        </div>

        <header className="story-viewer__header">
          <Avatar src={story.user.avatar} name={story.user.name} size={38} />
          <div className="story-viewer__meta">
            <span className="story-viewer__name">{story.user.name}</span>
            <span className="story-viewer__time">
              {story.time} ago · {story.location}
            </span>
          </div>
          <button
            type="button"
            className="story-viewer__close"
            onClick={onClose}
            aria-label="Close story"
          >
            <Icon name="x" size={18} />
          </button>
        </header>

        <div className="story-viewer__caption">
          <span className="story-viewer__eyebrow">
            <Icon name="sparkles" size={13} />
            Story
          </span>
          <p>{story.caption}</p>
        </div>

        {hasPrevious && (
          <button
            type="button"
            className="story-viewer__nav story-viewer__nav--prev"
            onClick={() => onNavigate(index - 1)}
            aria-label="Previous story"
          >
            <Icon name="chevronLeft" size={20} />
          </button>
        )}

        {hasNext && (
          <button
            type="button"
            className="story-viewer__nav story-viewer__nav--next"
            onClick={() => onNavigate(index + 1)}
            aria-label="Next story"
          >
            <Icon name="chevronRight" size={20} />
          </button>
        )}
      </div>
    </Modal>
  );
}

export default StoryViewer;

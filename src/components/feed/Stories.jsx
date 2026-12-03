import StoryCard from "./StoryCard";
import { currentUser } from "../../data/users";
import "./Stories.css";

function Stories({ stories, onOpenStory, onAddStory }) {
  return (
    <section className="stories card" aria-labelledby="stories-title">
      <div className="stories__header">
        <div>
          <h2 id="stories-title" className="stories__title">
            Stories
          </h2>
          <p className="stories__subtitle">Fresh from your community</p>
        </div>
        <span className="stories__count">
          <span className="stories__pulse" />
          {stories.length} new
        </span>
      </div>

      <div className="stories__tray">
        <StoryCard
          story={{ user: currentUser }}
          isOwn
          onAdd={onAddStory}
        />
        {stories.map((story) => (
          <StoryCard key={story.id} story={story} onOpen={onOpenStory} />
        ))}
      </div>
    </section>
  );
}

export default Stories;

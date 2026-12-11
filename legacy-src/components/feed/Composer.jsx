import Avatar from "../ui/Avatar";
import Icon from "../ui/Icon";
import "./Composer.css";

function Composer({ user, onCreatePost }) {
  const firstName = user.name.split(" ")[0];

  return (
    <section className="composer card" aria-label="Create a post">
      <div className="composer__top">
        <Avatar src={user.avatar} name={user.name} size={44} />
        <button type="button" className="composer__trigger" onClick={onCreatePost}>
          <span>What's on your mind, {firstName}?</span>
          <span className="composer__edit" aria-hidden="true">
            <Icon name="pencil" size={15} />
          </span>
        </button>
      </div>

      <div className="composer__actions">
        <div className="composer__tools">
          <button type="button" className="composer__tool" onClick={onCreatePost}>
            <Icon name="image" size={18} />
            <span>Photo</span>
          </button>
          <button type="button" className="composer__tool" onClick={onCreatePost}>
            <Icon name="smile" size={18} />
            <span>Feeling</span>
          </button>
          <button type="button" className="composer__tool" onClick={onCreatePost}>
            <Icon name="location" size={18} />
            <span>Check in</span>
          </button>
        </div>

        <button type="button" className="btn btn--primary composer__submit" onClick={onCreatePost}>
          <Icon name="plus" size={17} />
          <span>New post</span>
        </button>
      </div>
    </section>
  );
}

export default Composer;

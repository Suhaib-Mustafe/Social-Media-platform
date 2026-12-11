import { useRef, useState } from "react";
import Avatar from "../ui/Avatar";
import Icon from "../ui/Icon";
import Modal from "../ui/Modal";
import "./CreatePostModal.css";

const EMOJIS = ["😀", "😍", "🔥", "💚", "✨", "📚", "☕️", "🌍", "👏", "🎉"];

function CreatePostModal({ user, onClose, onCreate }) {
  const [content, setContent] = useState("");
  const [image, setImage] = useState("");
  const [showEmojis, setShowEmojis] = useState(false);
  const fileInputRef = useRef(null);

  const canPost = Boolean(content.trim() || image);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => setImage(String(reader.result));
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!canPost) {
      return;
    }

    onCreate({
      content: content.trim(),
      image,
    });
  };

  return (
    <Modal onClose={onClose} label="Create a post" className="create-post-modal">
      <div className="create-post__header">
        <div>
          <h2>Create post</h2>
          <p>Share a moment with your community</p>
        </div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close create post">
          <Icon name="x" size={19} />
        </button>
      </div>

      <form className="create-post__form" onSubmit={handleSubmit}>
        <div className="create-post__author">
          <Avatar src={user.avatar} name={user.name} size={42} />
          <div>
            <span className="create-post__author-name">{user.name}</span>
            <span className="create-post__audience">
              <Icon name="globe" size={12} />
              Everyone
            </span>
          </div>
        </div>

        <div className="create-post__editor">
          <textarea
            autoFocus
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder={`What's on your mind, ${user.name.split(" ")[0]}?`}
            maxLength={500}
            aria-label="Post content"
          />

          {image && (
            <div className="create-post__media">
              <img src={image} alt="Preview of the selected post" />
              <button
                type="button"
                className="create-post__remove-image"
                onClick={() => setImage("")}
                aria-label="Remove selected photo"
              >
                <Icon name="x" size={16} />
              </button>
            </div>
          )}
        </div>

        <div className="create-post__tools-row">
          <div className="create-post__tools">
            <button
              type="button"
              className="create-post__tool"
              onClick={() => fileInputRef.current?.click()}
            >
              <Icon name="image" size={18} />
              Photo
            </button>
            <button
              type="button"
              className="create-post__tool"
              onClick={() => setShowEmojis((value) => !value)}
              aria-expanded={showEmojis}
            >
              <Icon name="smile" size={18} />
              Feeling
            </button>
          </div>

          <span className={`create-post__count ${content.length > 450 ? "is-near-limit" : ""}`}>
            {content.length}/500
          </span>
        </div>

        {showEmojis && (
          <div className="emoji-picker" aria-label="Choose an emoji">
            {EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => setContent((value) => `${value}${emoji}`.slice(0, 500))}
                aria-label={`Add ${emoji} to your post`}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        <div className="create-post__submit-row">
          <span className="create-post__note">
            <Icon name="globe" size={12} />
            Everyone can reply
          </span>
          <div className="create-post__buttons">
            <button type="button" className="btn btn--ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={!canPost}>
              Post
            </button>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="create-post__file-input"
          onChange={handleFileChange}
        />
      </form>
    </Modal>
  );
}

export default CreatePostModal;

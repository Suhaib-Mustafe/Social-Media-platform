import { useEffect, useRef, useState } from "react";
import Avatar from "../ui/Avatar";
import Icon from "../ui/Icon";
import { formatCount } from "../../utils/format";
import "./PostCard.css";

const HIGHLIGHT_PATTERN = /(#[A-Za-z0-9_]+|@[A-Za-z0-9_.]+)/g;

function RichText({ text }) {
  const parts = text.split(HIGHLIGHT_PATTERN);

  return (
    <p className="post__text">
      {parts.map((part, index) =>
        part.startsWith("#") || part.startsWith("@") ? (
          <span key={`${part}-${index}`} className="rich-text__tag">
            {part}
          </span>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </p>
  );
}

function CommentItem({ comment }) {
  return (
    <div className="comment">
      <Avatar src={comment.author.avatar} name={comment.author.name} size={30} />
      <div className="comment__body">
        <div className="comment__bubble">
          <span className="comment__name">{comment.author.name}</span>
          <p className="comment__text">{comment.text}</p>
        </div>
        <span className="comment__time">{comment.time}</span>
      </div>
    </div>
  );
}

function PostCard({ post, currentUser, onHide }) {
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState(post.comments);
  const [commentText, setCommentText] = useState("");
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!copied) {
      return undefined;
    }

    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    if (!menuOpen) {
      return undefined;
    }

    const handleOutsideClick = (event) => {
      if (!menuRef.current?.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [menuOpen]);

  const likeCount = post.likes + (liked ? 1 : 0);
  const author = post.author;

  const handleShare = async () => {
    const link = `${window.location.origin}${window.location.pathname}#${post.id}`;

    try {
      await navigator.clipboard?.writeText(link);
    } catch {
      // The demo still gives visual feedback if clipboard access is unavailable.
    }

    setCopied(true);
  };

  const handleCommentSubmit = (event) => {
    event.preventDefault();
    const text = commentText.trim();

    if (!text) {
      return;
    }

    setComments((previousComments) => [
      ...previousComments,
      {
        id: `comment-${Date.now()}`,
        author: currentUser,
        text,
        time: "Just now",
      },
    ]);
    setCommentText("");
  };

  const handleHide = () => {
    setMenuOpen(false);
    onHide(post.id);
  };

  return (
    <article className={`post card ${post.isNew ? "post--new" : ""}`} id={post.id}>
      <header className="post__header">
        <Avatar src={author.avatar} name={author.name} size={44} />

        <div className="post__author">
          <div className="post__name-row">
            <span className="post__name">{author.name}</span>
            {author.verified && (
              <Icon name="verified" size={15} className="post__verified" />
            )}
            <span className="post__handle">@{author.handle}</span>
          </div>

          <div className="post__meta">
            <span>{post.time}</span>
            {post.location && (
              <>
                <span className="post__meta-dot">·</span>
                <span className="post__location">
                  <Icon name="location" size={11} />
                  {post.location}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="post__menu-wrap" ref={menuRef}>
          <button
            type="button"
            className="post__more"
            aria-label="More options for this post"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Icon name="more" size={20} />
          </button>

          {menuOpen && (
            <div className="post__menu" role="menu">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  handleShare();
                  setMenuOpen(false);
                }}
              >
                <Icon name="share" size={15} />
                Copy link
              </button>
              <button type="button" role="menuitem" onClick={handleHide}>
                <Icon name="x" size={15} />
                Hide this post
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="post__body">
        {post.content && <RichText text={post.content} />}
        {post.image && (
          <figure className={`post__media ${post.content ? "post__media--spaced" : ""}`}>
            <img src={post.image} alt={post.imageAlt || ""} loading="lazy" />
          </figure>
        )}
      </div>

      <div className="post__stats">
        <button
          type="button"
          className="post__likes"
          onClick={() => setLiked((value) => !value)}
          aria-pressed={liked}
          aria-label="Like this post"
        >
          <Icon name="heart" size={14} />
          {formatCount(likeCount)} likes
        </button>

        <div className="post__stats-right">
          <button
            type="button"
            className="post__stat-button"
            onClick={() => setShowComments((value) => !value)}
          >
            {comments.length} {comments.length === 1 ? "comment" : "comments"}
          </button>
          <span aria-hidden="true">·</span>
          <span>{formatCount(post.shares)} shares</span>
        </div>
      </div>

      <div className="post__actions">
        <button
          type="button"
          className={`post-action ${liked ? "post-action--liked" : ""}`}
          onClick={() => setLiked((value) => !value)}
          aria-pressed={liked}
        >
          <Icon name="heart" size={19} />
          <span>{liked ? "Liked" : "Like"}</span>
        </button>

        <button
          type="button"
          className={`post-action ${showComments ? "post-action--active" : ""}`}
          onClick={() => setShowComments((value) => !value)}
          aria-expanded={showComments}
        >
          <Icon name="comment" size={19} />
          <span>Comment</span>
        </button>

        <button type="button" className="post-action" onClick={handleShare}>
          <Icon name="share" size={18} />
          <span>{copied ? "Copied!" : "Share"}</span>
        </button>

        <button
          type="button"
          className={`post-action post-action--save ${saved ? "post-action--saved" : ""}`}
          onClick={() => setSaved((value) => !value)}
          aria-label={saved ? "Remove from saved posts" : "Save this post"}
          aria-pressed={saved}
        >
          <Icon name="bookmark" size={18} />
        </button>
      </div>

      {showComments && (
        <div className="post__comments">
          {comments.length > 0 ? (
            comments.map((comment) => <CommentItem key={comment.id} comment={comment} />)
          ) : (
            <p className="post__no-comments">No comments yet. Start the conversation.</p>
          )}

          <form className="comment-form" onSubmit={handleCommentSubmit}>
            <Avatar src={currentUser.avatar} name={currentUser.name} size={30} />
            <div className="comment-form__field">
              <input
                type="text"
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                placeholder="Write a comment..."
                aria-label="Write a comment"
                maxLength={280}
              />
              <button
                type="submit"
                className="comment-form__send"
                disabled={!commentText.trim()}
                aria-label="Post comment"
              >
                <Icon name="send" size={15} />
              </button>
            </div>
          </form>
        </div>
      )}
    </article>
  );
}

export default PostCard;

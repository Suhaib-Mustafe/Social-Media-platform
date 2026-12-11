import { useEffect, useState } from "react";
import Navbar from "./components/layout/Navbar";
import RightSidebar from "./components/layout/RightSidebar";
import MobileNav from "./components/layout/MobileNav";
import Feed from "./components/feed/Feed";
import CreatePostModal from "./components/modals/CreatePostModal";
import StoryViewer from "./components/modals/StoryViewer";
import Icon from "./components/ui/Icon";
import { currentUser } from "./data/users";
import { initialPosts } from "./data/posts";
import { stories } from "./data/stories";
import "./App.css";

function App() {
  const [posts, setPosts] = useState(initialPosts);
  const [query, setQuery] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [activeStory, setActiveStory] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!toast) {
      return undefined;
    }

    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (message) => setToast({ id: Date.now(), message });

  const handleCreatePost = ({ content, image }) => {
    const newPost = {
      id: `post-${Date.now()}`,
      author: currentUser,
      time: "Just now",
      location: currentUser.location,
      content,
      image,
      imageAlt: image ? "Photo shared by Amina Yusuf" : "",
      likes: 0,
      shares: 0,
      comments: [],
      isNew: true,
    };

    setPosts((previousPosts) => [newPost, ...previousPosts]);
    setIsCreateOpen(false);
    setQuery("");
    showToast("Your post is now live 💚");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleHidePost = (postId) => {
    setPosts((previousPosts) => previousPosts.filter((post) => post.id !== postId));
    showToast("Post hidden from your feed");
  };

  const handleTrendClick = (topic) => {
    setQuery(topic);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="app">
      <Navbar
        onCreatePost={() => setIsCreateOpen(true)}
        searchQuery={query}
        onSearchChange={setQuery}
      />

      <div className="app__layout">
        <Feed
          posts={posts}
          stories={stories}
          query={query}
          onClearSearch={() => setQuery("")}
          onCreatePost={() => setIsCreateOpen(true)}
          onOpenStory={(story) => setActiveStory(story.id)}
          onAddStory={() => setIsCreateOpen(true)}
          onHidePost={handleHidePost}
        />

        <RightSidebar
          onCreatePost={() => setIsCreateOpen(true)}
          onTrendClick={handleTrendClick}
        />
      </div>

      <MobileNav onCreatePost={() => setIsCreateOpen(true)} />

      {isCreateOpen && (
        <CreatePostModal
          user={currentUser}
          onClose={() => setIsCreateOpen(false)}
          onCreate={handleCreatePost}
        />
      )}

      {activeStory && (
        <StoryViewer
          stories={stories}
          index={stories.findIndex((story) => story.id === activeStory)}
          onClose={() => setActiveStory(null)}
          onNavigate={(index) => setActiveStory(stories[index].id)}
        />
      )}

      {toast && (
        <div key={toast.id} className="toast" role="status" aria-live="polite">
          <span className="toast__icon">
            <Icon name="check" size={14} />
          </span>
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default App;

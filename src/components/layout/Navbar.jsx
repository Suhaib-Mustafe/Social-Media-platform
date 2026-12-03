import { useEffect, useRef, useState } from "react";
import Avatar from "../ui/Avatar";
import Icon from "../ui/Icon";
import { currentUser } from "../../data/users";
import logo from "../../assets/images/wadaag-logo.png";
import "./Navbar.css";

function Navbar({ onCreatePost, searchQuery, onSearchChange }) {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const closeMobileSearch = () => setMobileSearchOpen(false);

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <button
          type="button"
          className="brand"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Wadaag home"
        >
          <img className="brand__logo" src={logo} alt="" aria-hidden="true" />
          <span className="brand__name">
            wadaag<span className="brand__dot">.</span>
          </span>
        </button>

        <div className="navbar__search">
          <Icon name="search" size={18} />
          <input
            ref={searchRef}
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search people, posts, topics"
            aria-label="Search Wadaag"
          />
          {searchQuery ? (
            <button
              type="button"
              className="navbar__clear"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
            >
              <Icon name="x" size={14} />
            </button>
          ) : (
            <span className="navbar__search-hint">⌘K</span>
          )}
        </div>

        <nav className="navbar__nav" aria-label="Main navigation">
          <button type="button" className="nav-item nav-item--active">
            <Icon name="home" size={19} />
            <span>Home</span>
          </button>
          <button type="button" className="nav-item">
            <Icon name="compass" size={19} />
            <span>Explore</span>
          </button>
          <button type="button" className="nav-item nav-item--dot">
            <Icon name="bell" size={19} />
            <span>Notifications</span>
          </button>
          <button type="button" className="nav-item">
            <Icon name="message" size={19} />
            <span>Messages</span>
          </button>
        </nav>

        <div className="navbar__actions">
          <button
            type="button"
            className="icon-button navbar__search-toggle"
            onClick={() => setMobileSearchOpen(true)}
            aria-label="Open search"
          >
            <Icon name="search" size={20} />
          </button>

          <button type="button" className="btn btn--primary navbar__create" onClick={onCreatePost}>
            <Icon name="plus" size={18} />
            <span>Create</span>
          </button>

          <button type="button" className="navbar__avatar" aria-label="Open your profile">
            <Avatar src={currentUser.avatar} name={currentUser.name} size={38} />
          </button>
        </div>
      </div>

      {mobileSearchOpen && (
        <div className="navbar__mobile-search">
          <div className="navbar__mobile-search-inner">
            <Icon name="search" size={18} />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search Wadaag"
              aria-label="Search Wadaag"
            />
            <button
              type="button"
              className="icon-button"
              onClick={closeMobileSearch}
              aria-label="Close search"
            >
              <Icon name="x" size={18} />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;

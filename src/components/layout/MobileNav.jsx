import Avatar from "../ui/Avatar";
import Icon from "../ui/Icon";
import { currentUser } from "../../data/users";
import "./MobileNav.css";

function MobileNav({ onCreatePost }) {
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      <div className="mobile-nav__inner">
        <button type="button" className="mobile-nav__item mobile-nav__item--active">
          <Icon name="home" size={20} />
          <span>Home</span>
        </button>

        <button type="button" className="mobile-nav__item">
          <Icon name="compass" size={20} />
          <span>Explore</span>
        </button>

        <button
          type="button"
          className="mobile-nav__create"
          onClick={onCreatePost}
          aria-label="Create a post"
        >
          <Icon name="plus" size={22} />
        </button>

        <button type="button" className="mobile-nav__item mobile-nav__item--dot">
          <Icon name="bell" size={20} />
          <span>Alerts</span>
        </button>

        <button type="button" className="mobile-nav__item">
          <Avatar src={currentUser.avatar} name={currentUser.name} size={23} />
          <span>Profile</span>
        </button>
      </div>
    </nav>
  );
}

export default MobileNav;

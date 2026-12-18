import { Link } from 'react-router-dom';

function SiteFooter({ isAuthenticated }) {
  return (
    <footer className="nf">
      <div className="nf__grid">
        <div>
          <Link className="brand" to="/">nourish<span>.</span></Link>
          <p className="nf__tag">A community of home cooks sharing recipes, stories and good food.</p>
        </div>
        <div>
          <h4>Explore</h4>
          <ul>
            <li><Link to="/recipes">Recipes</Link></li>
            <li><Link to="/blog">Journal</Link></li>
            <li><Link to="/community">Community</Link></li>
          </ul>
        </div>
        <div>
          <h4>Nourish</h4>
          <ul>
            <li><Link to="/story">Our story</Link></li>
            <li><Link to="/create-recipe">Share a recipe</Link></li>
          </ul>
        </div>
        <div>
          <h4>Account</h4>
          <ul>
            {isAuthenticated
              ? <><li><Link to="/profile">Your profile</Link></li><li><Link to="/profile?tab=saved">Saved recipes</Link></li></>
              : <><li><Link to="/signin">Sign in</Link></li><li><Link to="/signup">Sign up</Link></li></>}
          </ul>
        </div>
      </div>
      <p className="nf__base">© {new Date().getFullYear()} Nourish. Eat well. Feel well. Live well.</p>
    </footer>
  );
}

export default SiteFooter;
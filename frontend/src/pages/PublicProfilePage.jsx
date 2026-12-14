import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import BlogCard from '../components/BlogCard';
import RecipeCard from '../components/RecipeCard';
import { getPublicProfile, toggleFollow } from '../services/recipeApi';

function CreatorProfile({ id, auth, savedRecipes, onToggleSave }) {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [params] = useSearchParams();
  const showBlogs = params.get('view') === 'blogs';
  const isOwner = String(auth?.user?._id || auth?.user?.id) === id;

  useEffect(() => {
    let active = true;
    getPublicProfile(id, auth?.token).then((result) => {
      if (active) {
        setProfile(result);
        setError('');
      }
    }).catch((err) => {
      if (active) setError(err.message);
    });
    return () => { active = false; };
  }, [id, auth?.token]);

  async function handleFollow() {
    setPending(true);
    setError('');
    try {
      const result = await toggleFollow(id, auth.token);
      setProfile((current) => ({ ...current, following: result.following, followerCount: result.followerCount }));
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  if (!profile) return <main className="recipes-section"><p role={error ? 'alert' : 'status'}>{error || 'Loading creator profile…'}</p></main>;
  const { user, recipes, blogs, followerCount } = profile;
  return (
    <main className="recipes-section creator-profile">
      <header className="creator-profile__header">
        <span className="profile-avatar">{user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : user.name.charAt(0).toUpperCase()}</span>
        <div>
          <h1>{user.name}</h1>
          {user.bio && <p>{user.bio}</p>}
          <p>{followerCount} {followerCount === 1 ? 'follower' : 'followers'}</p>
          {isOwner ? <Link className="text-link" to="/profile">Edit your profile</Link> : auth ? (
            <button className="pill-button pill-button--green" type="button" disabled={pending} onClick={handleFollow}>
              {profile.following ? 'Unfollow' : 'Follow'}
            </button>
          ) : <Link className="text-link" to="/signin">Sign in to follow</Link>}
          {error && <p role="alert">{error}</p>}
        </div>
      </header>
      <nav aria-label="Creator posts" className="creator-profile__tabs">
        <Link to={{ search: '' }} aria-current={showBlogs ? undefined : 'page'}>Recipes <span>{recipes.length}</span></Link>
        <Link to={{ search: '?view=blogs' }} aria-current={showBlogs ? 'page' : undefined}>Blogs <span>{blogs.length}</span></Link>
      </nav>
      {showBlogs ? (
        blogs.length ? <div className="blog-grid">{blogs.map((post) => <BlogCard key={post._id} post={{ ...post, authorId: user }} />)}</div> : <p className="empty-results">No kitchen stories to read yet.</p>
      ) : (
        recipes.length ? <div className="recipe-grid">{recipes.map((recipe) => <RecipeCard key={recipe._id} recipe={{ ...recipe, authorId: user }} isSaved={savedRecipes.some((saved) => (saved._id || saved.id) === recipe._id)} onToggleSave={onToggleSave} />)}</div> : <p className="empty-results">No recipes to cook from yet.</p>
      )}
    </main>
  );
}

export default function PublicProfilePage(props) {
  const { id } = useParams();
  const viewerId = props.auth?.user?._id || props.auth?.user?.id;
  return <CreatorProfile key={`${id}:${viewerId || 'guest'}`} id={id} {...props} />;
}

import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import BlogCard from '../components/BlogCard';
import ProfileHeader from '../components/ProfileHeader';
import ProfileTabs from '../components/ProfileTabs';
import RecipeCard from '../components/RecipeCard';
import { getPublicProfile, toggleFollow } from '../services/recipeApi';

function CreatorProfile({ id, auth, savedRecipes, onToggleSave }) {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') || params.get('view')) === 'blogs' ? 'blogs' : 'recipes';
  const isOwner = String(auth?.user?._id || auth?.user?.id) === id;

  useEffect(() => {
    let active = true;
    getPublicProfile(id, auth?.token).then((result) => {
      if (active) { setProfile(result); setError(''); }
    }).catch((err) => { if (active) setError(err.message); });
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

  if (!profile) return <main className="profile-page ph-content"><p role={error ? 'alert' : 'status'}>{error || 'Loading creator profile…'}</p></main>;

  const { user, recipes, blogs, followerCount } = profile;
  const actions = isOwner ? (
    <Link className="ph-btn ph-btn--primary" to="/profile">Edit your profile</Link>
  ) : auth ? (
    <button className="ph-btn ph-btn--primary" type="button" disabled={pending} onClick={handleFollow}>
      {profile.following ? 'Following ✓' : 'Follow'}
    </button>
  ) : <Link className="ph-btn ph-btn--primary" to="/signin">Sign in to follow</Link>;

  return (
    <main className="profile-page">
      <ProfileHeader
        user={user}
        isOwner={isOwner}
        actions={actions}
        shareUrl={`${window.location.origin}/creators/${id}`}
        stats={[
          { label: 'recipes', value: recipes.length },
          { label: 'blogs', value: blogs.length },
          { label: followerCount === 1 ? 'follower' : 'followers', value: followerCount },
        ]}
      />
      {error && <p className="api-note" role="alert">{error}</p>}
      <ProfileTabs
        active={tab}
        onSelect={(next) => setParams(next === 'recipes' ? {} : { tab: next }, { replace: true })}
        tabs={[{ id: 'recipes', label: 'Recipes', count: recipes.length }, { id: 'blogs', label: 'Blogs', count: blogs.length }]}
      />
      <section className="ph-content" role="tabpanel">
        {tab === 'blogs' ? (
          blogs.length
            ? <div className="blog-grid">{blogs.map((post) => <BlogCard key={post._id} post={{ ...post, authorId: user }} />)}</div>
            : <div className="empty-profile"><h3>No kitchen stories to read yet.</h3></div>
        ) : (
          recipes.length
            ? <div className="recipe-grid">{recipes.map((recipe) => (
                <RecipeCard key={recipe._id} recipe={{ ...recipe, authorId: user }}
                  isSaved={savedRecipes.some((saved) => (saved._id || saved.id) === recipe._id)} onToggleSave={onToggleSave} />
              ))}</div>
            : <div className="empty-profile"><h3>No recipes to cook from yet.</h3></div>
        )}
      </section>
    </main>
  );
}

export default function PublicProfilePage(props) {
  const { id } = useParams();
  const viewerId = props.auth?.user?._id || props.auth?.user?.id;
  return <CreatorProfile key={`${id}:${viewerId || 'guest'}`} id={id} {...props} />;
}
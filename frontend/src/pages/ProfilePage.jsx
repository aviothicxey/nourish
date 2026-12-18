import './ProfilePage.css';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import BlogCard from '../components/BlogCard';
import ProfileEditor from '../components/ProfileEditor';
import ProfileHeader from '../components/ProfileHeader';
import ProfileTabs from '../components/ProfileTabs';
import RecipeCard from '../components/RecipeCard';
import { createChannel, getMyBlogs, getMyRecipes, getPublicProfile, getRecipes } from '../services/recipeApi';

const TABS = ['recipes', 'blogs', 'saved', 'group'];
const idOf = (item) => String(item._id || item.id);

function mergeById(...lists) {
  const seen = new Set();
  return lists.flat().filter((item) => {
    const id = idOf(item);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

function ProfilePage({ auth, savedRecipes, myRecipes, onToggleSave, onLogout, onProfileUpdated }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const user = auth?.user || {};
  const userId = user.id || user._id;
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'recipes';

  const [ownedRecipes, setOwnedRecipes] = useState(myRecipes || []);
  const [recipeLoadError, setRecipeLoadError] = useState('');
  const [isLoadingRecipes, setIsLoadingRecipes] = useState(true);
  const [blogPosts, setBlogPosts] = useState(null);
  const [blogLoadError, setBlogLoadError] = useState('');
  const [followerCount, setFollowerCount] = useState(null);
  const [channelName, setChannelName] = useState('');
  const [channelDescription, setChannelDescription] = useState('');
  const [channelMessage, setChannelMessage] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');

  useEffect(() => {
    let active = true;
    getMyBlogs(auth.token)
      .then((response) => { if (active) { setBlogPosts(response.data); setBlogLoadError(''); } })
      .catch((error) => { if (active) setBlogLoadError(error.message); });
    return () => { active = false; };
  }, [auth.token]);

  useEffect(() => {
    let active = true;
    getPublicProfile(userId, auth.token)
      .then((result) => { if (active) setFollowerCount(result.followerCount); })
      .catch(() => {});
    return () => { active = false; };
  }, [userId, auth.token]);

  useEffect(() => {
    let active = true;
    getMyRecipes(auth.token)
      .then((response) => {
        if (active) setOwnedRecipes((current) => mergeById(response.data || response, current));
      })
      .catch((error) => getRecipes()
        .then((response) => {
          const mine = (response.data || response).filter(
            (recipe) => String(recipe.authorId?._id || recipe.authorId) === String(userId)
          );
          if (active) { setOwnedRecipes((current) => mergeById(mine, current)); setRecipeLoadError(''); }
        })
        .catch(() => { if (active) setRecipeLoadError(error.message); }))
      .finally(() => { if (active) setIsLoadingRecipes(false); });
    return () => { active = false; };
  }, [auth.token, userId]);

  const isSaved = (recipe) => savedRecipes.some((saved) => idOf(saved) === idOf(recipe));
  const selectTab = (next) => setParams(next === 'recipes' ? {} : { tab: next }, { replace: true });

  function handleLogout() {
    onLogout();
    navigate('/');
  }

  async function handleCreateChannel(event) {
    event.preventDefault();
    try {
      await createChannel(channelName, channelDescription, auth.token);
      setChannelMessage('Your broadcast group is ready. Members can find it in Community.');
      setChannelName('');
      setChannelDescription('');
    } catch (error) {
      setChannelMessage(error.message);
    }
  }

  const isAdmin = user.role === 'admin';
  const canEditProfile = userId !== 'configured-admin';
  const shareUrl = `${window.location.origin}/creators/${userId}`;

  const actions = (
    <>
      {canEditProfile && (
        <button className="ph-btn ph-btn--primary" type="button" aria-expanded={isEditing}
          onClick={() => { setIsEditing(true); setProfileMessage(''); }}>
          Edit profile
        </button>
      )}
      {isAdmin && <Link className="ph-btn" to="/admin">Administrator page</Link>}
      <button className="ph-btn ph-btn--ghost" type="button" onClick={handleLogout}>Sign out</button>
    </>
  );

  const editor = isEditing ? (
    <ProfileEditor
      auth={auth}
      onCancel={() => setIsEditing(false)}
      onSaved={(updatedUser) => {
        onProfileUpdated(updatedUser);
        setIsEditing(false);
        setProfileMessage('Your profile has been updated.');
      }}
    />
  ) : profileMessage && <p className="profile-save-message" role="status">{profileMessage}</p>;

  if (isAdmin) {
    return (
      <main className="profile-page">
        <ProfileHeader user={user} isOwner actions={actions} stats={[{ label: 'Administrator', value: '★' }]} />
        {editor}
      </main>
    );
  }

  const stats = [
    { label: 'recipes', value: ownedRecipes.length },
    { label: 'followers', value: followerCount ?? '–' },
    { label: 'saved', value: savedRecipes.length },
  ];

  return (
    <main className="profile-page">
      <ProfileHeader user={user} isOwner stats={stats} actions={actions} shareUrl={shareUrl} />
      {editor}
      <ProfileTabs
        active={tab}
        onSelect={selectTab}
        tabs={[
          { id: 'recipes', label: 'My recipes', count: ownedRecipes.length },
          { id: 'blogs', label: 'My blogs', count: blogPosts ? blogPosts.length : null },
          { id: 'saved', label: 'Saved', count: savedRecipes.length },
          { id: 'group', label: 'Broadcast group' },
        ]}
      />

      <section className="ph-content" role="tabpanel">
        {tab === 'recipes' && (
          <>
            {recipeLoadError && !ownedRecipes.length && <p className="api-note">We could not load your recipes: {recipeLoadError}</p>}
            {isLoadingRecipes && !ownedRecipes.length ? <p role="status">Loading your recipes…</p> : ownedRecipes.length ? (
              <div className="recipe-grid">
                <Link className="ph-new-card" to="/create-recipe"><span>+</span>Share a new recipe</Link>
                {ownedRecipes.map((recipe) => (
                  <div className="ph-owned" key={idOf(recipe)}>
                    <RecipeCard recipe={recipe} isSaved={isSaved(recipe)} onToggleSave={onToggleSave} />
                    <Link className="ph-owned__edit" to={`/recipes/${recipe._id}/edit`}>Edit recipe</Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-profile">
                <h3>Your kitchen is quiet.</h3>
                <p>Share your first recipe and let the community taste it.</p>
                <Link className="pill-button pill-button--green" to="/create-recipe">Share a recipe <span>→</span></Link>
              </div>
            )}
          </>
        )}

        {tab === 'blogs' && (
          <>
            <div className="ph-panel-head">
              <h2>Kitchen stories</h2>
              <Link className="ph-btn ph-btn--primary" to="/create-blog">Write a blog</Link>
            </div>
            {blogLoadError ? <p className="api-note" role="alert">{blogLoadError}</p>
              : !blogPosts ? <p role="status">Loading your blog posts…</p>
              : blogPosts.length ? (
                <div className="blog-grid">
                  {blogPosts.map((post) => (
                    <div className="ph-owned" key={idOf(post)}>
                      <BlogCard post={{ ...post, authorId: { _id: userId, name: user.name } }} />
                      <div className="ph-owned__row">
                        <Link className="ph-owned__edit" to={`/blog/${post._id}/edit`}>Edit post</Link>
                        {['archived', 'hidden'].includes(post.status) && <span className="ph-badge">{post.status}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-profile">
                  <h3>No stories yet.</h3>
                  <p>Tell people about the dish behind the recipe.</p>
                  <Link className="pill-button pill-button--green" to="/create-blog">Write your first post <span>→</span></Link>
                </div>
              )}
          </>
        )}

        {tab === 'saved' && (
          savedRecipes.length ? (
            <div className="recipe-grid">
              {savedRecipes.map((recipe) => <RecipeCard key={idOf(recipe)} recipe={recipe} isSaved onToggleSave={onToggleSave} />)}
            </div>
          ) : (
            <div className="empty-profile">
              <h3>Nothing saved yet.</h3>
              <p>Tap the heart on any recipe you want to make later.</p>
              <Link className="pill-button pill-button--green" to="/recipes">Find a recipe <span>→</span></Link>
            </div>
          )
        )}

        {tab === 'group' && (
          <>
            <div className="ph-panel-head">
              <h2>Broadcast group</h2>
              <div>
                <Link className="ph-btn" to="/community?mine=1">Open your group</Link>{' '}
                <Link className="ph-btn" to="/community">Explore community</Link>
              </div>
            </div>
            <p className="profile-group-copy">Create a group to share updates, recipes and cooking conversations with your followers.</p>
            <form className="ph-group-form" onSubmit={handleCreateChannel}>
              <input value={channelName} onChange={(e) => setChannelName(e.target.value)} placeholder="Group name" maxLength={100} required />
              <input value={channelDescription} onChange={(e) => setChannelDescription(e.target.value)} placeholder="What will you share?" maxLength={500} />
              <button className="ph-btn ph-btn--primary" type="submit">Create group</button>
            </form>
            {channelMessage && <p className="api-note profile-group-status">{channelMessage}</p>}
          </>
        )}
      </section>
    </main>
  );
}

export default ProfilePage;
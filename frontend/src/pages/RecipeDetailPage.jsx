import './RecipeView.css';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bookmark, ChefHat, Clock, Link2, MessageCircle, Pencil, Printer, Send, Share2, Star, Users } from 'lucide-react';
import BackButton from '../components/BackButton';
import RecipeCard from '../components/RecipeCard';
import { editorialRecipes } from '../data/content';
import {
  createComment, getComments, getPublicProfile, getRecipe, getRecipeEngagement,
  rateRecipe, sendBroadcastMessage, toggleFollow,
} from '../services/recipeApi';

function parseQty(value) {
  const s = String(value ?? '').trim();
  if (!s) return null;
  const mixed = s.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  const frac = s.match(/^(\d+)\/(\d+)$/);
  if (frac) return Number(frac[1]) / Number(frac[2]);
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
const scaleQty = (qty, factor) => {
  const n = parseQty(qty);
  return n === null ? String(qty ?? '') : String(Math.round(n * factor * 100) / 100);
};

function timeAgo(value) {
  const minutes = Math.floor((Date.now() - new Date(value).getTime()) / 60000);
  if (Number.isNaN(minutes)) return '';
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}

function Avatar({ person, size = 40 }) {
  const name = person?.name || 'Community member';
  return (
    <span className="rd-avatar" style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {person?.avatarUrl ? <img src={person.avatarUrl} alt="" /> : name.charAt(0).toUpperCase()}
    </span>
  );
}

function Stars({ value = 0, onRate, label }) {
  return (
    <div className="rd-stars" role={onRate ? 'radiogroup' : 'img'} aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => onRate ? (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => onRate(n)}>
          <Star size={22} fill={n <= value ? 'currentColor' : 'none'} />
        </button>
      ) : <Star key={n} size={16} fill={n <= Math.round(value) ? 'currentColor' : 'none'} />)}
    </div>
  );
}

function RecipeDetail({ id, auth, savedRecipes, onToggleSave }) {
  const fallback = editorialRecipes.find((item) => item.id === id);
  const [recipe, setRecipe] = useState(fallback);
  const [error, setError] = useState('');
  const [comments, setComments] = useState([]);
  const [commentError, setCommentError] = useState('');
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [engagement, setEngagement] = useState(null);
  const [creator, setCreator] = useState(null);
  const [servingsOverride, setServingsOverride] = useState(null);
  const [checked, setChecked] = useState(() => new Set());
  const [shareOpen, setShareOpen] = useState(false);
  const [status, setStatus] = useState('');
  const [sharingGroup, setSharingGroup] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      let loaded = fallback;
      if (!loaded) {
        try {
          loaded = await getRecipe(id);
          if (cancelled) return;
          setRecipe(loaded);
        } catch (err) {
          if (!cancelled) setError(err.message);
          return;
        }
      }
      const rid = loaded._id || loaded.id || id;
      const isDb = Boolean(loaded._id) && loaded.contentType !== 'editorial';
      const authorKey = typeof loaded.authorId === 'object' ? loaded.authorId?._id : loaded.authorId;
      const [commentResult, engagementResult, creatorResult] = await Promise.allSettled([
        getComments(rid),
        isDb ? getRecipeEngagement(rid, auth?.token) : Promise.reject(),
        isDb && authorKey ? getPublicProfile(authorKey, auth?.token) : Promise.reject(),
      ]);
      if (cancelled) return;
      if (commentResult.status === 'fulfilled') setComments(commentResult.value);
      else setCommentError(commentResult.reason?.message || 'Could not load comments.');
      if (engagementResult.status === 'fulfilled') setEngagement(engagementResult.value);
      if (creatorResult.status === 'fulfilled') setCreator(creatorResult.value);
    }
    load();
    return () => { cancelled = true; };
  }, [id, fallback, auth?.token]);

  useEffect(() => {
    if (recipe?.title) document.title = `${recipe.title} | Nourish`;
    return () => { document.title = 'Nourish'; };
  }, [recipe?.title]);

  if (error) {
    return (
      <main className="rd"><BackButton fallback="/recipes" label="recipes" />
        <div className="empty-profile"><h3>Recipe unavailable</h3><p>{error}</p>
          <Link className="pill-button pill-button--green" to="/recipes">Back to recipes <span>→</span></Link></div></main>
    );
  }
  if (!recipe) return <main className="rd"><BackButton fallback="/recipes" label="recipes" /><div className="skeleton rd-skeleton" /></main>;

  const rid = recipe._id || recipe.id;
  const isEditorial = recipe.contentType === 'editorial';
  const author = recipe.authorId && typeof recipe.authorId === 'object' ? recipe.authorId : null;
  const authorKey = author?._id || author?.id || recipe.authorId;
  const authorName = isEditorial ? 'Nourish Kitchen' : author?.name || 'Community member';
  const isOwner = !isEditorial && String(authorKey) === String(auth?.user?.id || auth?.user?._id);
  const isSaved = savedRecipes.some((saved) => (saved._id || saved.id) === rid);
  const image = recipe.image || recipe.coverUrl;
  const time = recipe.time || (recipe.cookTime ? `${recipe.cookTime} min` : '');
  const baseServings = Number(recipe.servings) || 0;
  const servings = servingsOverride ?? baseServings;
  const factor = baseServings ? servings / baseServings : 1;
  const ingredients = recipe.ingredients || [];
  const steps = recipe.steps || [];
  const tags = [...new Set(recipe.tags || [])];
  const moreFromCook = (creator?.recipes || []).filter((item) => item._id !== rid).slice(0, 3);
  const topComments = comments.filter((comment) => !comment.parentId);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatus('Link copied to clipboard.');
    } catch {
      setStatus(window.location.href);
    }
    setShareOpen(false);
  }

  function shareWhatsApp() {
    const text = encodeURIComponent(`Check out this recipe: ${recipe.title}\n${window.location.href}`);
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
    setShareOpen(false);
  }

  async function shareToGroup() {
    setSharingGroup(true);
    try {
      await sendBroadcastMessage(auth.user.id, { text: `Shared a recipe: ${recipe.title}`, recipeId: rid }, auth.token);
      setStatus('Shared to your broadcast group.');
      setShareOpen(false);
    } catch (err) {
      setStatus(err.message || 'Could not share to your broadcast group.');
    } finally {
      setSharingGroup(false);
    }
  }

  async function handleFollow() {
    try {
      const result = await toggleFollow(authorKey, auth.token);
      setCreator((current) => ({ ...current, following: result.following, followerCount: result.followerCount }));
    } catch (err) {
      setStatus(err.message);
    }
  }

  async function handleRate(value) {
    try {
      setEngagement(await rateRecipe(rid, value, auth.token));
    } catch (err) {
      setStatus(err.message);
    }
  }

  async function submitComment(event, parentId = null) {
    event.preventDefault();
    const text = (parentId ? replyText : commentText).trim();
    if (!text) return;
    try {
      const created = await createComment(rid, text, auth.token, parentId);
      setComments((current) => [...current, created]);
      if (parentId) { setReplyTo(null); setReplyText(''); } else setCommentText('');
      setCommentError('');
    } catch (err) {
      setCommentError(err.message);
    }
  }

  const toggleChecked = (index) => setChecked((current) => {
    const next = new Set(current);
    if (next.has(index)) next.delete(index); else next.add(index);
    return next;
  });

  return (
    <main className="rd">
      <BackButton fallback="/recipes" label="recipes" />

      <header className="rd-head">
        <div className="rd-head__copy">
          {tags.length > 0 && <div className="rd-tags">{tags.slice(0, 5).map((tag) => <span key={tag}>{tag}</span>)}</div>}
          <h1>{recipe.title}</h1>
          {recipe.description && <p className="rd-lead">{recipe.description}</p>}
          <div className="rd-author">
            <Avatar person={isEditorial ? { name: authorName } : author} />
            <div>
              {authorKey && !isEditorial ? <Link to={`/creators/${authorKey}`}><strong>{authorName}</strong></Link> : <strong>{authorName}</strong>}
              {creator && <small>{creator.followerCount} follower{creator.followerCount === 1 ? '' : 's'} · {creator.recipes?.length || 0} recipes</small>}
            </div>
            {creator && auth && !isOwner && (
              <button className="btn btn--primary" type="button" onClick={handleFollow}>{creator.following ? 'Following ✓' : 'Follow'}</button>
            )}
          </div>
          {engagement && (
            <div className="rd-rating">
              <Stars value={engagement.avgRating || 0} label={`Average rating ${engagement.avgRating || 0} out of 5`} />
              <span>{engagement.ratingCount ? `${Number(engagement.avgRating).toFixed(1)} (${engagement.ratingCount})` : 'No ratings yet'}</span>
            </div>
          )}
        </div>
        <div className="rd-head__media">
          {image ? <img src={image} alt={recipe.title} /> : <span className="rd-noimg"><ChefHat size={56} /></span>}
        </div>
      </header>

      <section className="rd-meta" aria-label="Recipe facts">
        {time && <div><Clock size={20} /><span>Time</span><strong>{time}</strong></div>}
        {baseServings > 0 && <div><Users size={20} /><span>Serves</span><strong>{servings}</strong></div>}
        {recipe.difficulty && <div><ChefHat size={20} /><span>Level</span><strong className="cap">{recipe.difficulty}</strong></div>}
        {(recipe.cuisine || recipe.category) && <div><Bookmark size={20} /><span>Cuisine</span><strong>{recipe.cuisine || recipe.category}</strong></div>}
      </section>

      <div className="rd-actions">
        <button className={`btn${isSaved ? ' btn--primary' : ''}`} type="button" aria-pressed={isSaved} onClick={() => onToggleSave(recipe)}>
          <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} /> {isSaved ? 'Saved' : 'Save'}
        </button>
        <div className="rd-share">
          <button className="btn" type="button" aria-expanded={shareOpen} onClick={() => { setShareOpen((open) => !open); setStatus(''); }}>
            <Share2 size={16} /> Share
          </button>
          {shareOpen && (
            <div className="nh-pop nh-menu rd-share__menu">
              <button type="button" onClick={copyLink}><Link2 size={16} /> Copy link</button>
              <button type="button" onClick={shareWhatsApp}><MessageCircle size={16} /> WhatsApp</button>
              {auth?.token && !isEditorial && rid && (
                <button type="button" disabled={sharingGroup} onClick={shareToGroup}><Send size={16} /> {sharingGroup ? 'Sharing…' : 'Broadcast group'}</button>
              )}
            </div>
          )}
        </div>
        <button className="btn" type="button" onClick={() => window.print()}><Printer size={16} /> Print</button>
        {isOwner && <Link className="btn" to={`/recipes/${rid}/edit`}><Pencil size={16} /> Edit</Link>}
      </div>
      {status && <p className="rd-status" role="status">{status}</p>}

      <div className="rd-body">
        <aside className="rd-ingredients">
          <h2>Ingredients</h2>
          {baseServings > 0 && (
            <div className="rd-scaler" aria-label="Adjust servings">
              <button type="button" aria-label="Fewer servings" disabled={servings <= 1} onClick={() => setServingsOverride(Math.max(1, servings - 1))}>−</button>
              <span><strong>{servings}</strong> servings</span>
              <button type="button" aria-label="More servings" disabled={servings >= 50} onClick={() => setServingsOverride(servings + 1)}>+</button>
            </div>
          )}
          <ul>
            {ingredients.length ? ingredients.map((item, index) => (
              <li key={index} className={checked.has(index) ? 'is-done' : ''}>
                <label>
                  <input type="checkbox" checked={checked.has(index)} onChange={() => toggleChecked(index)} />
                  <span><b>{scaleQty(item.qty, factor)} {item.unit}</b> {item.name}</span>
                </label>
              </li>
            )) : <li>No ingredients listed.</li>}
          </ul>
        </aside>

        <section className="rd-method">
          <h2>Method</h2>
          <ol>
            {steps.length ? steps.map((step, index) => (
              <li key={index}>
                <span className="rd-step__n">{index + 1}</span>
                <div>
                  <p>{step.text || step}</p>
                  {step.image && <img src={step.image} alt={`Step ${index + 1}`} loading="lazy" />}
                </div>
              </li>
            )) : <li><div><p>No steps listed.</p></div></li>}
          </ol>
        </section>
      </div>

      {engagement && !isEditorial && (
        <section className="rd-rate">
          <h2>Made it? Rate it.</h2>
          {auth
            ? <Stars value={engagement.myRating || 0} onRate={handleRate} label="Your rating" />
            : <p><Link to="/signin">Sign in</Link> to rate this recipe.</p>}
        </section>
      )}

      <section className="rd-comments">
        <h2>Comments<small>{comments.length}</small></h2>
        {commentError && <p className="api-note" role="alert">{commentError}</p>}
        {!isEditorial && (auth ? (
          <form className="rd-compose" onSubmit={(event) => submitComment(event)}>
            <Avatar person={auth.user} size={40} />
            <input value={commentText} onChange={(event) => setCommentText(event.target.value)} placeholder="Ask a question or share how it turned out…" maxLength={1000} aria-label="Write a comment" />
            <button className="btn btn--primary" type="submit" disabled={!commentText.trim()}>Post</button>
          </form>
        ) : <p className="rd-signin"><Link to="/signin">Sign in</Link> to join the conversation.</p>)}

        <div className="rd-thread">
          {topComments.map((comment) => (
            <article className="rd-comment" key={comment._id}>
              <Avatar person={comment.authorId} size={36} />
              <div className="rd-comment__main">
                <header>
                  <strong>{comment.authorId?.name || 'Community member'}</strong>
                  {String(comment.authorId?._id) === String(authorKey) && <span className="rd-badge">Author</span>}
                  <small>{timeAgo(comment.createdAt)}</small>
                </header>
                <p>{comment.text}</p>
                {!isEditorial && auth && <button className="rd-link" type="button" onClick={() => setReplyTo(replyTo === comment._id ? null : comment._id)}>Reply</button>}
                {comments.filter((reply) => String(reply.parentId) === String(comment._id)).map((reply) => (
                  <div className="rd-comment rd-comment--reply" key={reply._id}>
                    <Avatar person={reply.authorId} size={28} />
                    <div className="rd-comment__main">
                      <header>
                        <strong>{reply.authorId?.name || 'Community member'}</strong>
                        {String(reply.authorId?._id) === String(authorKey) && <span className="rd-badge">Author</span>}
                        <small>{timeAgo(reply.createdAt)}</small>
                      </header>
                      <p>{reply.text}</p>
                    </div>
                  </div>
                ))}
                {replyTo === comment._id && (
                  <form className="rd-compose rd-compose--reply" onSubmit={(event) => submitComment(event, comment._id)}>
                    <input autoFocus value={replyText} onChange={(event) => setReplyText(event.target.value)} placeholder="Write a reply…" maxLength={1000} aria-label="Write a reply" />
                    <button className="btn btn--primary" type="submit" disabled={!replyText.trim()}>Reply</button>
                  </form>
                )}
              </div>
            </article>
          ))}
          {!commentError && !comments.length && (
            <div className="empty-profile"><h3>No questions yet.</h3><p>{isEditorial ? 'Comments are not open on editorial recipes.' : 'Be the first to ask or share how it went.'}</p></div>
          )}
        </div>
      </section>

      {moreFromCook.length > 0 && (
        <section className="rd-more">
          <h2>More from {authorName}</h2>
          <div className="recipe-grid">
            {moreFromCook.map((item) => (
              <RecipeCard key={item._id} recipe={{ ...item, authorId: author || creator?.user }}
                isSaved={savedRecipes.some((saved) => (saved._id || saved.id) === item._id)} onToggleSave={onToggleSave} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export default function RecipeDetailPage(props) {
  const { id } = useParams();
  return <RecipeDetail key={id} id={id} {...props} />;
}
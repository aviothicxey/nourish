import './RecipeDetailPage.css';
import CreatorByline from '../components/CreatorByline';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { editorialRecipes } from '../data/content';
import BackButton from '../components/BackButton';
import { createComment, getComments, getRecipe, sendBroadcastMessage } from '../services/recipeApi';

function RecipeDetailPage({ auth, savedRecipes, onToggleSave }) {
  const { id } = useParams();
  const fallback = editorialRecipes.find((recipe) => recipe.id === id);
  const [recipe, setRecipe] = useState(fallback);
  const [error, setError] = useState('');
  const [commentError, setCommentError] = useState('');
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [shareOpen, setShareOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState('');
  const [sharingGroup, setSharingGroup] = useState(false);

  function handleShareWhatsApp() {
    const shareUrl = window.location.href;
    const text = encodeURIComponent(`Check out this recipe: ${recipe.title}\n${shareUrl}`);
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
    setShareOpen(false);
  }

  async function handleShareInstagram() {
    const shareUrl = window.location.href;
    const text = `Check out this recipe: ${recipe.title} - ${shareUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      setShareStatus('Recipe link copied! Paste it in Instagram DM or Story.');
    } catch {
      setShareStatus(`Copy this link for Instagram: ${shareUrl}`);
    }
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
    setShareOpen(false);
  }

  async function handleShareBroadcastGroup() {
    if (!auth?.token || !auth?.user?.id) {
      setShareStatus('Sign in to share recipes to your broadcast group.');
      return;
    }
    if (!recipe?._id) {
      setShareStatus('Editorial recipes cannot be attached as database cards yet.');
      return;
    }

    try {
      setSharingGroup(true);
      setShareStatus('');
      await sendBroadcastMessage(
        auth.user.id,
        {
          text: `Shared a recipe: ${recipe.title}`,
          recipeId: recipe._id,
        },
        auth.token
      );
      setShareStatus('Shared to your broadcast group!');
      setShareOpen(false);
    } catch (err) {
      setShareStatus(err.message || 'Could not share to your broadcast group.');
    } finally {
      setSharingGroup(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function loadRecipeAndComments() {
      let loadedRecipe = fallback;
      if (!loadedRecipe) {
        try {
          loadedRecipe = await getRecipe(id);
          if (cancelled) return;
          setRecipe(loadedRecipe);
        } catch (err) {
          if (!cancelled) setError(err.message);
          return;
        }
      }

      try {
        const loadedComments = await getComments(loadedRecipe._id || loadedRecipe.id || id);
        if (!cancelled) setComments(loadedComments);
      } catch (err) {
        if (!cancelled) setCommentError(err.message);
      }
    }

    loadRecipeAndComments();
    return () => {
      cancelled = true;
    };
  }, [id, fallback]);

  if (error) {
    return <main className="detail-page"><BackButton fallback="/recipes" label="recipes" /><div className="empty-results"><h1>Recipe unavailable</h1><p>{error}</p><Link className="pill-button pill-button--green" to="/recipes">Back to recipes <span>→</span></Link></div></main>;
  }
  if (!recipe) return <main className="detail-page"><BackButton fallback="/recipes" label="recipes" /><p>Loading recipe…</p></main>;

  const ingredients = recipe.ingredients || [];
  const steps = recipe.steps || [];
  const authorId = typeof recipe.authorId === 'object' ? recipe.authorId?._id : recipe.authorId;
  const canEdit = recipe.contentType !== 'editorial' && String(authorId) === String(auth?.user?.id);
  const isEditorial = recipe.contentType === 'editorial';
  const recipeId = recipe._id || recipe.id;
  const isSaved = savedRecipes.some((saved) => (saved._id || saved.id) === recipeId);
  const category = recipe.category || recipe.cuisine || 'Recipe';
  const time = recipe.time || `${recipe.cookTime || 20} mins`;
  const servings = recipe.servings ? `${recipe.servings} servings` : 'Fresh and delicious';
  async function handleComment(event) {
    event.preventDefault();
    if (!commentText.trim()) return;
    try {
      const comment = await createComment(recipeId, commentText, auth.token);
      setComments((current) => [...current, comment]);
      setCommentText('');
      setCommentError('');
    } catch (err) {
      setCommentError(err.message);
    }
  }

  async function handleReply(event) {
    event.preventDefault();
    if (!replyText.trim()) return;
    try {
      const reply = await createComment(recipeId, replyText, auth.token, replyTo);
      setComments((current) => [...current, reply]);
      setReplyTo(null);
      setReplyText('');
      setCommentError('');
    } catch (err) {
      setCommentError(err.message);
    }
  }
  return (
    <main className="detail-page">
      <BackButton fallback="/recipes" label="recipes" />
      <section className="detail-intro">
        <div className="detail-intro__copy">
          <div className="recipe-facts">
            <span>◷ {time}</span>
            <span>♧ {servings}</span>
            <span>≡ {category}</span>
          </div>
          <div className="detail-intro__art detail-intro__art--subtle" aria-hidden="true">🥨</div>
          <h1>{recipe.title}</h1>
          <p><CreatorByline item={recipe} /></p>
          <p>{recipe.description || 'A Nourish community recipe made for sharing.'}</p>
          <div className="detail-actions">
            {shareStatus && (
              <p className="api-note">
                {shareStatus}{' '}
                {shareStatus.includes('broadcast group!') && (
                  <Link to="/community?mine=1">Open group →</Link>
                )}
              </p>
            )}
            <button className="detail-save-button" type="button" onClick={() => onToggleSave(recipe)}>
              {isSaved ? 'Saved Recipe' : 'Save Recipe'}
            </button>
            {canEdit && <Link className="detail-edit-link" to={`/recipes/${recipe._id}/edit`}>Edit recipe <span>→</span></Link>}
            <div className="detail-share" style={{ position: 'relative', display: 'inline-block' }}>
              <button
                className="detail-save-button"
                type="button"
                onClick={() => {
                  setShareOpen((prev) => !prev);
                  setShareStatus('');
                }}
              >
                Share Recipe
              </button>

              {shareOpen && (
                <div
                  className="share-dropdown"
                  style={{
                    position: 'absolute',
                    top: '110%',
                    left: 0,
                    zIndex: 20,
                    minWidth: '220px',
                    padding: '0.5rem',
                    borderRadius: '12px',
                    background: '#fff',
                    border: '1px solid rgba(0,0,0,0.12)',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.35rem',
                  }}
                >
                  <button type="button" className="pill-button" onClick={handleShareWhatsApp}>
                    Share on WhatsApp
                  </button>
                  <button type="button" className="pill-button" onClick={handleShareInstagram}>
                    Share on Instagram
                  </button>
                  {auth?.token && recipe?._id && (
                    <button
                      type="button"
                      className="pill-button pill-button--green"
                      disabled={sharingGroup}
                      onClick={handleShareBroadcastGroup}
                    >
                      {sharingGroup ? 'Sharing...' : 'Share to Broadcast Group'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="detail-intro__art" aria-hidden="true">🥨</div>
      </section>
      <section className="detail-recipe">
        <div className="detail-recipe__image">
          <img src={recipe.image || recipe.coverUrl} alt={recipe.title} />
          <span className="detail-badge">Made<br />with love</span>
        </div>
        <div className="detail-ingredients">
          <p className="eyebrow">What you need</p>
          <h2>Ingredients</h2>
          <ul>{ingredients.length ? ingredients.map((item, index) => <li key={index}>{item.qty} {item.unit} {item.name}</li>) : <li>Use your favourite fresh ingredients and make it your own.</li>}</ul>
        </div>

      </section>
      <section className="detail-method">
        <p className="eyebrow">Take your time</p>
        <h2>How to make it</h2>
        <ol>{steps.length ? steps.map((step, index) => <li key={index}><span>{String(index + 1).padStart(2, '0')}</span>{step.text || step}</li>) : <li>Follow along and enjoy the process.</li>}</ol>
      </section>
      <section className="recipe-comments">
        <p className="eyebrow">Cook together</p>
        <h2>Questions & answers</h2>
        {commentError && <p className="api-note" role="alert">Comments could not be loaded: {commentError}</p>}
        {!isEditorial && auth && <form className="comment-form" onSubmit={handleComment}>
          <input value={commentText} onChange={(event) => setCommentText(event.target.value)} placeholder="Ask the recipe creator a question..." maxLength={1000} />
          <button className="pill-button pill-button--green" type="submit">Ask</button>
        </form>}
        {!isEditorial && !auth && <p className="api-note">Sign in to ask a question or reply.</p>}
        <div className="comment-list">
          {comments.filter((comment) => !comment.parentId).map((comment) => <article className="comment-item" key={comment._id}>
            <strong>{comment.authorId.name}</strong><p>{comment.text}</p>
            {!isEditorial && auth && <button type="button" className="comment-reply" onClick={() => setReplyTo(comment._id)}>Reply</button>}
            {comments.filter((reply) => String(reply.parentId) === String(comment._id)).map((reply) => <div className="comment-reply-item" key={reply._id}><strong>{reply.authorId.name}</strong><p>{reply.text}</p></div>)}
            {!isEditorial && auth && replyTo === comment._id && <form className="comment-form comment-form--reply" onSubmit={handleReply}><input value={replyText} onChange={(event) => setReplyText(event.target.value)} placeholder="Write an answer..." maxLength={1000} /><button className="pill-button pill-button--green" type="submit">Reply</button></form>}
          </article>)}
          {!commentError && !comments.length && <p className="api-note">{isEditorial ? 'No questions are available for this editorial recipe yet.' : 'Be the first to ask a question about this recipe.'}</p>}
        </div>
      </section>
    </main>
  );
}

export default RecipeDetailPage;

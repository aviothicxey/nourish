import { Link, useNavigate, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { blogPosts } from '../data/content';
import BackButton from '../components/BackButton';
import { deleteBlog, getBlog, updateBlog } from '../services/recipeApi';

function BlogPost({ id, auth, userId }) {
  const navigate = useNavigate();
  const token = auth?.token;
  const post = blogPosts.find((item) => String(item.id) === id);
  const [loadedPost, setLoadedPost] = useState(post);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (post) return;
    let active = true;
    getBlog(id, token).then((result) => {
      if (!active) return;
      setLoadedPost(result);
      setError('');
    }).catch((loadError) => {
      if (active) setError(loadError.message);
    });
    return () => { active = false; };
  }, [id, post, token]);

  const isAuthor = Boolean(loadedPost?._id && userId && String(loadedPost.authorId?._id || loadedPost.authorId) === String(userId));
  const isArchived = loadedPost?.status === 'archived';

  async function toggleArchive() {
    setError('');
    setIsSaving(true);
    try {
      setLoadedPost(await updateBlog(id, { status: isArchived ? 'published' : 'archived' }, token));
    } catch (updateError) {
      setError(updateError.message);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Permanently delete this blog post?')) return;
    setError('');
    setIsSaving(true);
    try {
      await deleteBlog(id, token);
      navigate('/profile', { replace: true });
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setIsSaving(false);
    }
  }

  if (!loadedPost) {
    return <main className="detail-page"><BackButton fallback="/blog" label="journal" /><div className="empty-results"><h1>{error || 'Loading story…'}</h1><Link className="pill-button pill-button--green" to="/blog">Back to journal <span>→</span></Link></div></main>;
  }

  return (
    <main className="journal-detail">
      <BackButton fallback={isAuthor ? '/profile' : '/blog'} label={isAuthor ? 'profile' : 'journal'} />
      <section className="blog-post-page">
        {loadedPost.image && <img src={loadedPost.image} alt="" />}
        <article>
          <p className="eyebrow">{loadedPost.contentType === 'editorial' ? 'Editorial' : `By ${loadedPost.authorId?.name || 'Community member'}`} · {loadedPost.category}</p>
          <h1>{loadedPost.title}</h1>
          {isAuthor && (
            <>
              {isArchived && <p role="status">Archived. Only you can see this post.</p>}
              {loadedPost.status === 'hidden' && <p role="status">This post is hidden from the public.</p>}
              {error && <p className="auth-error" role="alert">{error}</p>}
              <div className="blog-post-actions">
                <Link className="pill-button pill-button--green" to={`/blog/${id}/edit`}>Edit post</Link>
                {loadedPost.status !== 'hidden' && (
                  <button className="pill-button pill-button--white" type="button" disabled={isSaving} onClick={toggleArchive}>
                    {isArchived ? 'Unarchive post' : 'Archive post'}
                  </button>
                )}
                <button className="pill-button pill-button--white" type="button" disabled={isSaving} onClick={handleDelete}>Delete post</button>
              </div>
            </>
          )}
          <p className="blog-post-lede">{loadedPost.excerpt}</p>
          <p>{loadedPost.content || 'Good food does not have to be complicated. A few thoughtful choices, a little preparation, and the freedom to enjoy the process can make everyday eating feel more joyful. Start small, use what you have, and make this idea your own.'}</p>
          <Link className="text-link" to="/blog">More from the journal <span>→</span></Link>
        </article>
      </section>
    </main>
  );
}

export default function BlogPostPage(props) {
  const { id } = useParams();
  const userId = props.auth?.user?._id || props.auth?.user?.id;
  return <BlogPost key={`${id}:${userId || 'guest'}`} id={id} userId={userId} {...props} />;
}

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createBlog, getBlog, updateBlog, uploadImage } from '../services/recipeApi';

const emptyForm = { title: '', category: 'Community', excerpt: '', content: '', image: '' };
const defaultCover = 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=1200&q=85';

function BlogForm({ auth, id }) {
  const navigate = useNavigate();
  const { token, user } = auth;
  const userId = user._id || user.id;
  const [form, setForm] = useState(id ? null : emptyForm);
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;

    getBlog(id, token).then((post) => {
      if (!active) return;
      if (String(post.authorId?._id || post.authorId) !== String(userId)) {
        setError('Only the author can edit this post.');
        return;
      }
      const { title, category, excerpt, content, image = '' } = post;
      setForm({ title, category, excerpt, content, image });
      setError('');
    }).catch((loadError) => {
      if (active) setError(loadError.message);
    });

    return () => { active = false; };
  }, [id, token, userId]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleImageChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    setIsUploading(true);
    try {
      update('image', await uploadImage(file, token));
    } catch (err) {
      setError(err.message);
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if ([form.title, form.category, form.excerpt, form.content].some((value) => !value.trim())) {
      setError('Enter a title, category, introduction, and story.');
      return;
    }

    setError('');
    setIsSaving(true);
    try {
      const post = id
        ? await updateBlog(id, form, token)
        : await createBlog({ ...form, image: form.image || defaultCover }, token);
      navigate(`/blog/${post._id}`, { replace: Boolean(id) });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="create-page">
      <section className="create-card">
        <p className="eyebrow">Your voice in the community</p>
        <h1>{id ? 'Edit blog post' : 'Write a blog post.'}</h1>
        {!id && <p className="create-intro">Share a cooking story, a helpful tip, or something that makes eating well feel more joyful.</p>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        {!form && !error && <p role="status">Loading your blog post…</p>}
        {form && <form onSubmit={handleSubmit}>
          <input required maxLength={140} aria-label="Post title" placeholder="Post title" value={form.title} onChange={(event) => update('title', event.target.value)} />
          <input required maxLength={60} aria-label="Category" placeholder="Category (e.g. Wellness)" value={form.category} onChange={(event) => update('category', event.target.value)} />
          <label className="upload-field">Blog cover image
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} disabled={isUploading} />
            <small>{isUploading ? 'Uploading image…' : 'JPG, PNG or WEBP up to 5 MB'}</small>
          </label>
          <input type="url" aria-label="Cover image URL" placeholder="Or paste a cover image URL (optional)" value={form.image} onChange={(event) => update('image', event.target.value)} />
          <textarea required maxLength={500} rows="3" aria-label="Short introduction" placeholder="Short introduction" value={form.excerpt} onChange={(event) => update('excerpt', event.target.value)} />
          <textarea required maxLength={10000} rows="12" aria-label="Story" placeholder="Write your story here…" value={form.content} onChange={(event) => update('content', event.target.value)} />
          <button className="pill-button pill-button--green" type="submit" disabled={isUploading || isSaving}>
            {isUploading ? 'Uploading…' : isSaving ? 'Saving…' : id ? 'Save changes' : 'Publish blog post'} <span>→</span>
          </button>
        </form>}
        {id && <p><Link className="text-link" to={`/blog/${id}`}>Back to post</Link></p>}
      </section>
    </main>
  );
}

export default function CreateBlogPage({ auth, isEditing }) {
  const { id } = useParams();
  return <BlogForm key={isEditing ? id : 'new'} auth={auth} id={isEditing ? id : undefined} />;
}

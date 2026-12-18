import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ImagePlus, Plus, Trash2 } from 'lucide-react';
import { createRecipe, getRecipe, updateRecipe, uploadImage } from '../services/recipeApi';

const UNITS = ['', 'g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'oz', 'lb', 'piece', 'clove', 'pinch'];
const SUGGESTED_TAGS = ['vegetarian', 'vegan', 'gluten-free', 'dairy-free', 'quick', 'budget', 'high-protein', 'dessert'];
const emptyIngredient = () => ({ qty: '', unit: '', name: '' });
const initialForm = { title: '', description: '', coverUrl: '', cuisine: '', diet: 'none', cookTime: '', servings: '', difficulty: 'easy' };

function CreateRecipePage({ auth, onCreated, isEditing = false }) {
  const navigate = useNavigate();
  const { id } = useParams();
  const [form, setForm] = useState(initialForm);
  const [ingredients, setIngredients] = useState([emptyIngredient()]);
  const [steps, setSteps] = useState(['']);
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (!isEditing) return;
    getRecipe(id).then((recipe) => {
      setForm({
        title: recipe.title || '',
        description: recipe.description || '',
        coverUrl: recipe.coverUrl || '',
        cuisine: recipe.cuisine || '',
        diet: recipe.diet || 'none',
        cookTime: recipe.cookTime || '',
        servings: recipe.servings || '',
        difficulty: recipe.difficulty || 'easy',
      });
      setIngredients(recipe.ingredients?.length
        ? recipe.ingredients.map((item) => ({ qty: String(item.qty ?? ''), unit: item.unit || '', name: item.name || '' }))
        : [emptyIngredient()]);
      setSteps(recipe.steps?.length ? recipe.steps.map((step) => step.text || step) : ['']);
      setTags(recipe.tags || []);
    }).catch((err) => setError(err.message));
  }, [id, isEditing]);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const updateIngredient = (index, field, value) => setIngredients((rows) => rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  const updateStep = (index, value) => setSteps((rows) => rows.map((row, i) => (i === index ? value : row)));

  function addTag(raw) {
    const tag = raw.trim().toLowerCase();
    if (!tag || tags.includes(tag) || tags.length >= 8) return;
    setTags((current) => [...current, tag]);
  }
  const toggleTag = (tag) => setTags((current) => (current.includes(tag) ? current.filter((t) => t !== tag) : current.length < 8 ? [...current, tag] : current));

  async function handleImageChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError('Choose a JPG, PNG or WebP image no larger than 5 MB.');
      event.target.value = '';
      return;
    }
    setError('');
    setIsUploading(true);
    try {
      update('coverUrl', await uploadImage(file, auth.token));
    } catch (err) {
      setError(err.message);
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    const cleanIngredients = ingredients
      .filter((row) => row.name.trim())
      .map((row) => ({ qty: row.qty.trim(), unit: row.unit, name: row.name.trim() }));
    const cleanSteps = steps.map((text) => text.trim()).filter(Boolean).map((text, index) => ({ order: index + 1, text }));
    if (!cleanIngredients.length) return setError('Add at least one ingredient.');
    if (!cleanSteps.length) return setError('Add at least one step.');

    setIsSubmitting(true);
    try {
      const recipe = { ...form, cookTime: Number(form.cookTime), servings: Number(form.servings), tags, ingredients: cleanIngredients, steps: cleanSteps };
      const saved = isEditing ? await updateRecipe(id, recipe, auth.token) : await createRecipe(recipe, auth.token);
      onCreated(saved);
      navigate(`/recipes/${saved._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="cr">
      <form className="cr__card" onSubmit={handleSubmit}>
        <p className="eyebrow">Your community contribution</p>
        <h1>{isEditing ? 'Edit your recipe.' : 'Share a recipe.'}</h1>
        <p className="cr__intro">Great recipes have a clear photo, exact quantities and short, numbered steps.</p>
        {error && <p className="cr-error" role="alert">{error}</p>}

        <section className="cr-section">
          <h2>The basics</h2>
          <div className="cr-stack">
            <label className="cr-field"><span>Recipe title</span>
              <input required maxLength={120} value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="e.g. Creamy tomato pasta" /></label>
            <label className="cr-field"><span>What makes it special?</span>
              <textarea required rows="3" maxLength={600} value={form.description} onChange={(e) => update('description', e.target.value)} /></label>
            <div className="cr-field"><span>Cover photo</span>
              <label className="cr-cover">
                {form.coverUrl ? <img src={form.coverUrl} alt="Recipe preview" /> : (
                  <span><ImagePlus size={28} /><br />{isUploading ? 'Uploading…' : 'Click to add a photo'}<br /><small>JPG, PNG or WebP, up to 5 MB</small></span>
                )}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} disabled={isUploading} aria-label="Upload cover photo" />
              </label>
              <input type="url" value={form.coverUrl} onChange={(e) => update('coverUrl', e.target.value)} placeholder="Or paste an image URL" />
            </div>
          </div>
        </section>

        <section className="cr-section">
          <h2>Details</h2>
          <div className="cr-grid">
            <label className="cr-field"><span>Cuisine</span>
              <input required value={form.cuisine} onChange={(e) => update('cuisine', e.target.value)} placeholder="e.g. Indian" /></label>
            <label className="cr-field"><span>Cook time (minutes)</span>
              <input required type="number" min="1" value={form.cookTime} onChange={(e) => update('cookTime', e.target.value)} /></label>
            <label className="cr-field"><span>Servings</span>
              <input required type="number" min="1" value={form.servings} onChange={(e) => update('servings', e.target.value)} /></label>
            <label className="cr-field"><span>Difficulty</span>
              <select value={form.difficulty} onChange={(e) => update('difficulty', e.target.value)}>
                <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
              </select></label>
          </div>
          <div className="cr-field" style={{ marginTop: '1rem' }}><span>Tags <small>(up to 8, help people find your recipe)</small></span>
            <div className="cr-chips">
              {[...new Set([...SUGGESTED_TAGS, ...tags])].map((tag) => (
                <button type="button" className="chip" key={tag} aria-pressed={tags.includes(tag)} onClick={() => toggleTag(tag)}>{tag}</button>
              ))}
            </div>
            <input value={tagInput} onChange={(e) => setTagInput(e.target.value)} placeholder="Add your own tag and press Enter"
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(tagInput); setTagInput(''); } }} />
          </div>
        </section>

        <section className="cr-section">
          <h2>Ingredients</h2>
          {ingredients.map((row, index) => (
            <div className="cr-row" key={index}>
              <input required aria-label={`Ingredient ${index + 1} quantity`} placeholder="Qty" value={row.qty} onChange={(e) => updateIngredient(index, 'qty', e.target.value)} />
              <select aria-label={`Ingredient ${index + 1} unit`} value={row.unit} onChange={(e) => updateIngredient(index, 'unit', e.target.value)}>
                {[...new Set([...UNITS, row.unit])].map((unit) => <option key={unit} value={unit}>{unit || 'unit'}</option>)}
              </select>
              <input className="cr-row__name" aria-label={`Ingredient ${index + 1} name`} placeholder="Ingredient, e.g. tomatoes" value={row.name} onChange={(e) => updateIngredient(index, 'name', e.target.value)} />
              <button className="btn btn--icon cr-row__remove" type="button" aria-label={`Remove ingredient ${index + 1}`} disabled={ingredients.length === 1}
                onClick={() => setIngredients((rows) => rows.filter((_, i) => i !== index))}><Trash2 size={16} /></button>
            </div>
          ))}
          <button className="btn" type="button" onClick={() => setIngredients((rows) => [...rows, emptyIngredient()])}><Plus size={16} /> Add ingredient</button>
        </section>

        <section className="cr-section">
          <h2>Steps</h2>
          {steps.map((text, index) => (
            <div className="cr-step" key={index}>
              <span className="cr-step__n">{index + 1}</span>
              <textarea rows="2" aria-label={`Step ${index + 1}`} placeholder="Describe this step" value={text} onChange={(e) => updateStep(index, e.target.value)} />
              <button className="btn btn--icon" type="button" aria-label={`Remove step ${index + 1}`} disabled={steps.length === 1}
                onClick={() => setSteps((rows) => rows.filter((_, i) => i !== index))}><Trash2 size={16} /></button>
            </div>
          ))}
          <button className="btn" type="button" onClick={() => setSteps((rows) => [...rows, ''])}><Plus size={16} /> Add step</button>
        </section>

        <div className="cr-actions">
          <button className="btn" type="button" onClick={() => navigate(-1)}>Cancel</button>
          <button className="btn btn--primary" type="submit" disabled={isSubmitting || isUploading}>
            {isSubmitting ? 'Saving…' : isEditing ? 'Save changes' : 'Publish recipe'}
          </button>
        </div>
      </form>
    </main>
  );
}

export default CreateRecipePage;
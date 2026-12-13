import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  deleteChannelMessage,
  getChannel,
  getCreators,
  getOwnChannel,
  searchCreators,
  sendBroadcastMessage,
  toggleFollow,
  updateChannelSettings,
} from '../services/recipeApi';

function CommunityPage({ auth }) {
  const [creators, setCreators] = useState([]);
  const [selected, setSelected] = useState(null);
  const [channel, setChannel] = useState(null);
  const [message, setMessage] = useState('');
  const [replyToMsg, setReplyToMsg] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [searchParams] = useSearchParams();

  // Group settings state (for group owner)
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [messageLimit, setMessageLimit] = useState(3);
  const [windowSeconds, setWindowSeconds] = useState(60);
  const [settingsStatus, setSettingsStatus] = useState('');

  useEffect(() => {
    getCreators(auth.token).then(setCreators).catch((err) => setError(err.message));
    if (searchParams.get('mine')) {
      getOwnChannel(auth.token)
        .then((result) => {
          setSelected({
            id: result.channel.ownerId._id,
            name: result.channel.ownerId.name,
            following: true,
            isOwner: true,
          });
          setChannel(result);
        })
        .catch((err) => setError(err.message));
    }
  }, [auth.token, searchParams]);

  useEffect(() => {
    if (channel?.channel) {
      setGroupName(channel.channel.name || '');
      setGroupDesc(channel.channel.description || '');
      setMessageLimit(channel.channel.messageLimit ?? 3);
      setWindowSeconds(channel.channel.windowSeconds ?? 60);
    }
  }, [channel?.channel?._id]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (selected) getChannel(selected.id, auth.token).then(setChannel).catch(() => { });
    }, 10000);
    return () => clearInterval(timer);
  }, [auth.token, selected]);

  function chooseCreator(creator) {
    setSelected(creator);
    setReplyToMsg(null);
    setSettingsOpen(false);
    setSettingsStatus('');
    setError('');
    getChannel(creator.id, auth.token).then(setChannel).catch((err) => setError(err.message));
  }

  function handleSearch(event) {
    event.preventDefault();
    (search.trim() ? searchCreators(search.trim(), auth.token) : getCreators(auth.token))
      .then(setCreators)
      .catch((err) => setError(err.message));
  }

  async function handleFollow(creator) {
    try {
      const result = await toggleFollow(creator.id, auth.token);
      setCreators((current) =>
        current.map((item) =>
          item.id === creator.id
            ? { ...item, following: result.following, followerCount: result.followerCount }
            : item
        )
      );
      if (selected?.id === creator.id) chooseCreator({ ...creator, following: result.following });
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleMessage(event) {
    event.preventDefault();
    if (!message.trim() || !selected) return;
    try {
      const newMessage = await sendBroadcastMessage(
        selected.id,
        {
          text: message.trim(),
          replyTo: replyToMsg?._id || null,
        },
        auth.token
      );
      setChannel((current) => ({
        ...current,
        messages: [...current.messages, newMessage],
      }));
      setMessage('');
      setReplyToMsg(null);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteMessage(messageId) {
    if (!selected) return;
    try {
      await deleteChannelMessage(selected.id, messageId, auth.token);
      setChannel((current) => ({
        ...current,
        messages: current.messages.filter((m) => m._id !== messageId),
      }));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveSettings(event) {
    event.preventDefault();
    try {
      setSettingsStatus('');
      const updated = await updateChannelSettings(
        {
          name: groupName.trim(),
          description: groupDesc.trim(),
          messageLimit: Number(messageLimit),
          windowSeconds: Number(windowSeconds),
        },
        auth.token
      );
      setChannel((current) => ({
        ...current,
        channel: { ...current.channel, ...updated },
      }));
      setSettingsStatus('Group settings saved.');
      setSettingsOpen(false);
    } catch (err) {
      setSettingsStatus(err.message || 'Could not update settings.');
    }
  }

  const isGroupOwner =
    channel?.channel?.ownerId?._id &&
    String(channel.channel.ownerId._id) === String(auth?.user?.id);

  return (
    <main className="community-page">
      <section className="community-hero">
        <p className="eyebrow">Nourish community</p>
        <h1>Cook together, learn together.</h1>
        <p>Follow recipe creators, join their kitchen broadcasts, and ask questions directly on every recipe.</p>
      </section>

      <section className="community-content">
        <div>
          <p className="eyebrow">Creators to follow</p>
          <form className="community-search" onSubmit={handleSearch}>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search creators..."
            />
            <button className="pill-button pill-button--green" type="submit">
              Search
            </button>
          </form>
          {error && <p className="api-note">{error}</p>}

          <div className="creator-list">
            {creators.map((creator) => (
              <article
                className={`creator-card ${selected?.id === creator.id ? 'creator-card--active' : ''}`}
                key={creator.id}
              >
                <button
                  type="button"
                  className="creator-card__info"
                  onClick={() => chooseCreator(creator)}
                >
                  <span className="user-avatar">{creator.name.charAt(0).toUpperCase()}</span>
                  <span>
                    <strong>{creator.name}</strong>
                    <small>{creator.followerCount} followers</small>
                  </span>
                </button>
                <button
                  type="button"
                  className="pill-button pill-button--green"
                  disabled={creator.isOwner}
                  onClick={() => handleFollow(creator)}
                >
                  {creator.isOwner ? 'Your group' : creator.following ? 'Following' : 'Follow'}
                </button>
              </article>
            ))}
          </div>
        </div>

        <div className="channel-panel">
          {channel ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                <div>
                  <p className="eyebrow">Broadcast channel</p>
                  <h2>{channel.channel.name}</h2>
                  <p>{channel.channel.description || 'A place to share cooking notes and ask questions.'}</p>
                </div>
                {isGroupOwner && (
                  <button
                    type="button"
                    className="pill-button"
                    onClick={() => {
                      setSettingsOpen((prev) => !prev);
                      setSettingsStatus('');
                    }}
                  >
                    {settingsOpen ? 'Close Settings' : 'Group Permissions'}
                  </button>
                )}
              </div>

              {isGroupOwner && settingsOpen && (
                <form
                  onSubmit={handleSaveSettings}
                  style={{
                    padding: '1rem',
                    marginBottom: '1rem',
                    borderRadius: '12px',
                    border: '1px solid rgba(0,0,0,0.12)',
                    display: 'grid',
                    gap: '0.75rem',
                  }}
                >
                  <strong>Broadcast Group Settings & Follower Limits</strong>
                  <input
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="Group name"
                    required
                  />
                  <input
                    value={groupDesc}
                    onChange={(e) => setGroupDesc(e.target.value)}
                    placeholder="Group description"
                  />
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <label style={{ flex: 1 }}>
                      <small>Max messages per follower</small>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={messageLimit}
                        onChange={(e) => setMessageLimit(e.target.value)}
                      />
                    </label>
                    <label style={{ flex: 1 }}>
                      <small>Cooldown window (seconds)</small>
                      <input
                        type="number"
                        min={5}
                        max={86400}
                        value={windowSeconds}
                        onChange={(e) => setWindowSeconds(e.target.value)}
                      />
                    </label>
                  </div>
                  <button type="submit" className="pill-button pill-button--green">
                    Save Group Settings
                  </button>
                </form>
              )}

              {settingsStatus && <p className="api-note">{settingsStatus}</p>}

              <div className="channel-messages">
                {channel.messages.map((item) => {
                  const canDelete =
                    isGroupOwner ||
                    String(item.authorId?._id || item.authorId) === String(auth?.user?.id);

                  return (
                    <div
                      key={item._id}
                      style={{
                        padding: '0.65rem 0.85rem',
                        borderRadius: '10px',
                        background: 'rgba(0,0,0,0.03)',
                        marginBottom: '0.5rem',
                      }}
                    >
                      {item.replyTo && (
                        <div
                          style={{
                            fontSize: '0.82rem',
                            opacity: 0.75,
                            borderLeft: '2px solid currentColor',
                            paddingLeft: '0.5rem',
                            marginBottom: '0.35rem',
                          }}
                        >
                          Replying to <strong>{item.replyTo.authorId?.name || 'Member'}</strong>:{' '}
                          {item.replyTo.text}
                        </div>
                      )}

                      <p style={{ margin: 0 }}>
                        <strong>{item.authorId?.name}</strong> {item.text}
                      </p>

                      {item.recipeId && (
                        <Link
                          to={`/recipes/${item.recipeId._id || item.recipeId}`}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.65rem',
                            marginTop: '0.45rem',
                            padding: '0.5rem',
                            borderRadius: '8px',
                            border: '1px solid rgba(0,0,0,0.12)',
                            textDecoration: 'none',
                            color: 'inherit',
                            background: '#fff',
                          }}
                        >
                          {item.recipeId.coverUrl && (
                            <img
                              src={item.recipeId.coverUrl}
                              alt={item.recipeId.title}
                              style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px' }}
                            />
                          )}
                          <div>
                            <small style={{ display: 'block', opacity: 0.7 }}>Shared Recipe</small>
                            <strong>{item.recipeId.title}</strong>
                          </div>
                        </Link>
                      )}

                      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.35rem' }}>
                        <button
                          type="button"
                          className="comment-reply"
                          onClick={() => setReplyToMsg(item)}
                        >
                          Reply
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            className="comment-reply"
                            onClick={() => handleDeleteMessage(item._id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {replyToMsg && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.4rem 0.75rem',
                    marginBottom: '0.4rem',
                    borderRadius: '8px',
                    background: 'rgba(0,0,0,0.06)',
                    fontSize: '0.85rem',
                  }}
                >
                  <span>
                    Replying to <strong>{replyToMsg.authorId?.name}</strong>: {replyToMsg.text}
                  </span>
                  <button type="button" onClick={() => setReplyToMsg(null)}>
                    ✕
                  </button>
                </div>
              )}

              <form className="comment-form" onSubmit={handleMessage}>
                <input
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Write to the channel..."
                  maxLength={1000}
                />
                <button className="pill-button pill-button--green" type="submit">
                  Send
                </button>
              </form>
            </>
          ) : (
            <p>Select a creator to see their broadcast channel.</p>
          )}
        </div>
      </section>
    </main>
  );
}

export default CommunityPage;
import { useEffect, useRef, useState } from 'react';
import { deleteChannelMessage, getChannel, getCreators, getOwnChannel, postChannelMessage, searchCreators, toggleFollow } from '../services/recipeApi';
import { Link, useSearchParams } from 'react-router-dom';

function CommunityPage({ auth }) {
  const [creators, setCreators] = useState([]);
  const [selected, setSelected] = useState(null);
  const [channel, setChannel] = useState(null);
  const [message, setMessage] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [busy, setBusy] = useState(false);
  const [chatError, setChatError] = useState('');
  const channelVersion = useRef(0);
  const messageInput = useRef(null);
  const userId = String(auth.user.id || auth.user._id);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [searchParams] = useSearchParams();

  useEffect(() => {
    getCreators(auth.token).then(setCreators).catch((err) => setError(err.message));
    let active = true;
    if (searchParams.get('mine')) {
      const version = channelVersion.current;
      getOwnChannel(auth.token).then((result) => {
        if (!active || channelVersion.current !== version) return;
        setSelected({ id: result.channel.ownerId._id, name: result.channel.ownerId.name, following: true });
        setChannel(result);
      }).catch((err) => { if (active) setError(err.message); });
    }
    return () => { active = false; };
  }, [auth.token, searchParams]);

  useEffect(() => {
    if (!selected) return;
    let active = true;
    const timer = setInterval(() => {
      const version = channelVersion.current;
      getChannel(selected.id, auth.token).then((result) => {
        if (active && channelVersion.current === version) setChannel(result);
      }).catch(() => {});
    }, 10000);
    return () => { active = false; clearInterval(timer); };
  }, [auth.token, selected]);

  function chooseCreator(creator) {
    const version = ++channelVersion.current;
    setSelected(creator);
    setChannel(null);
    setReplyTo(null);
    setMessage('');
    setChatError('');
    getChannel(creator.id, auth.token).then((result) => {
      if (channelVersion.current === version) setChannel(result);
    }).catch((err) => {
      if (channelVersion.current === version) setChatError(err.message);
    });
  }

  function handleSearch(event) {
    event.preventDefault();
    (search.trim() ? searchCreators(search.trim(), auth.token) : getCreators(auth.token))
      .then(setCreators).catch((err) => setError(err.message));
  }

  async function handleFollow(creator) {
    try {
      const result = await toggleFollow(creator.id, auth.token);
      setCreators((current) => current.map((item) => item.id === creator.id
        ? { ...item, following: result.following, followerCount: result.followerCount }
        : item));
      if (selected?.id === creator.id) chooseCreator({ ...creator, following: result.following });
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleMessage(event) {
    event.preventDefault();
    if (!message.trim() || !selected || busy) return;
    const version = ++channelVersion.current;
    setBusy(true);
    setChatError('');
    try {
      const newMessage = await postChannelMessage(selected.id, message, auth.token, replyTo?._id);
      if (channelVersion.current !== version) return;
      channelVersion.current++;
      setChannel((current) => ({
        ...current,
        messages: [...current.messages.filter((item) => item._id !== newMessage._id), newMessage].slice(-50)
      }));
      setMessage('');
      setReplyTo(null);
    } catch (err) {
      if (channelVersion.current === version) setChatError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(item) {
    if (!selected || busy || !window.confirm('Delete this message from the group?')) return;
    const version = ++channelVersion.current;
    setBusy(true);
    setChatError('');
    try {
      await deleteChannelMessage(selected.id, item._id, auth.token);
      if (channelVersion.current !== version) return;
      channelVersion.current++;
      setChannel((current) => ({
        ...current,
        messages: current.messages.filter((entry) => entry._id !== item._id).map((entry) => (
          entry.replyTo?._id === item._id ? { ...entry, replyTo: { _id: item._id, deleted: true } } : entry
        ))
      }));
      if (replyTo?._id === item._id) setReplyTo(null);
    } catch (err) {
      if (channelVersion.current === version) setChatError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function startReply(item) {
    setReplyTo(item);
    setChatError('');
    messageInput.current?.focus();
  }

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
          <form className="community-search" onSubmit={handleSearch}><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search creators..." /><button className="pill-button pill-button--green" type="submit">Search</button></form>
          {error && <p className="api-note">{error}</p>}
          <div className="creator-list">
            {creators.map((creator) => (
              <article className={`creator-card ${selected?.id === creator.id ? 'creator-card--active' : ''}`} key={creator.id}>
                <button type="button" className="creator-card__info" onClick={() => chooseCreator(creator)}>
                  <span className="user-avatar">{creator.name.charAt(0).toUpperCase()}</span>
                  <span><small>Open broadcast</small></span>
                </button>
                <div><Link className="creator-link" to={`/creators/${creator.id}`}>{creator.name}</Link><p>{creator.followerCount} followers</p></div>
                <button type="button" className="pill-button pill-button--green" disabled={creator.isOwner} onClick={() => handleFollow(creator)}>
                  {creator.isOwner ? 'Your group' : creator.following ? 'Following' : 'Follow'}
                </button>
              </article>
            ))}
          </div>
        </div>
        <div className="channel-panel">
          {chatError && <p className="api-note" role="alert">{chatError}</p>}
          {channel ? (
            <>
              <p className="eyebrow">Broadcast channel</p>
              <h2>{channel.channel.name}</h2>
              <p>{channel.channel.description || 'Share what you are cooking or ask the group for advice.'}</p>
              <div className="channel-messages">
                {channel.messages.map((item) => (
                  <article className="broadcast-message" key={item._id}>
                    {item.replyTo && <blockquote>{item.replyTo.deleted ? 'Message deleted' : <><strong>{item.replyTo.authorId?.name || 'Nourish member'}</strong> {item.replyTo.text}</>}</blockquote>}
                    <p><strong>{item.authorId?.name || 'Nourish member'}</strong> {item.text}</p>
                    <div className="broadcast-message__actions">
                      <button className="text-link" type="button" disabled={busy} onClick={() => startReply(item)}>Reply</button>
                      {(selected?.id === userId || item.authorId?._id === userId) && <button className="text-link" type="button" disabled={busy} onClick={() => handleDelete(item)}>Delete</button>}
                    </div>
                  </article>
                ))}
                {!channel.messages.length && <p>No messages yet. Start the conversation.</p>}
              </div>
              {replyTo && (
                <div className="broadcast-reply" id="broadcast-reply-context">
                  <div>
                    <strong>Replying to {replyTo.authorId?.name || 'a Nourish member'}</strong>
                    <p>{replyTo.text}</p>
                  </div>
                  <button type="button" className="text-link" disabled={busy} onClick={() => setReplyTo(null)}>Cancel reply</button>
                </div>
              )}
              <form className="comment-form" onSubmit={handleMessage}>
                <input ref={messageInput} aria-label={replyTo ? 'Reply' : 'Message'} aria-describedby={replyTo ? 'broadcast-reply-context' : undefined} disabled={busy} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Write to the group…" maxLength={1000} />
                <button className="pill-button pill-button--green" type="submit" disabled={busy || !message.trim()}>{replyTo ? 'Send reply' : 'Send'}</button>
              </form>
            </>
          ) : !chatError && <p>{selected ? 'Loading broadcast group...' : 'Select a creator to open their broadcast group.'}</p>}
        </div>
      </section>
    </main>
  );
}

export default CommunityPage;

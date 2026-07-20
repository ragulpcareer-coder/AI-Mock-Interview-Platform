export default function MessageBubble({ sender, title, body, meta, accent = "" }) {
  return (
    <article className={`message-bubble ${sender} ${accent}`.trim()}>
      <div className="message-head">
        <span>{title}</span>
        {meta ? <small>{meta}</small> : null}
      </div>
      <p>{body}</p>
    </article>
  );
}

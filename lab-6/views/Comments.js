const React = require("react");

function formatDate(iso) {
  return new Date(iso).toLocaleString("uk-UA", {
    day: "numeric", month: "long", hour: "2-digit", minute: "2-digit"
  });
}

function CommentItem({ comment }) {
  return (
    <li>
      <span className="author">{comment.name}</span>
      <time dateTime={comment.date}>{formatDate(comment.date)}</time>
      <p>{comment.text}</p>
    </li>
  );
}

function RecentComments({ comments }) {
  return (
    <ul className="comments">
      {comments.map((c) => <CommentItem key={c.id} comment={c} />)}
    </ul>
  );
}

function Pagination({ page, totalPages }) {
  if (totalPages <= 1) return null;
  const items = [];
  for (let i = 1; i <= totalPages; i++) {
    items.push(
      <li key={i}>
        <a href={"/plant.html?page=" + i} aria-current={i === page ? "page" : undefined}>{i}</a>
      </li>
    );
  }
  return (
    <nav aria-label="Сторінки коментарів">
      <ul className="pagination">{items}</ul>
    </nav>
  );
}

function CommentForm({ user, action }) {
  if (!user) {
    return (
      <p>
        Щоб залишити коментар, <a href="/login.html">увійдіть</a> або <a href="/register.html">зареєструйтесь</a>.
      </p>
    );
  }
  return (
    <form action={action || "/plant.html"} method="post">
      <fieldset>
        <legend>Коментар від імені {user.name}</legend>
        <div className="field">
          <label htmlFor="c-text">Ваш коментар</label>
          <textarea id="c-text" name="comment" required minLength={2} maxLength={500}></textarea>
        </div>
        <button className="button" type="submit">Надіслати</button>
      </fieldset>
    </form>
  );
}

function PlantComments({ comments, page, totalPages, user }) {
  return (
    <section aria-labelledby="comments-title">
      <h2 id="comments-title">Коментарі</h2>
      {comments.length === 0 ? <p>Коментарів ще немає.</p> : <RecentComments comments={comments} />}
      <Pagination page={page} totalPages={totalPages} />
      <CommentForm user={user} />
    </section>
  );
}

function ThemeSwitch() {
  return (
    <div className="container theme-switch">
      <p>
        Тема: <a href="/theme?set=day">світла</a> · <a href="/theme?set=night">темна</a> · <a href="/theme?set=auto">за часом доби</a>
      </p>
    </div>
  );
}

function CommentItems({ comments }) {
  return (
    <>
      {comments.map((c) => <CommentItem key={c.id} comment={c} />)}
    </>
  );
}

module.exports = { RecentComments, PlantComments, ThemeSwitch, CommentItems, CommentForm };
const React = require("react");

const LEVELS = { beginner: "Новачок", medium: "Середній", pro: "Досвідчений" };

function Profile({ user, plants, available, cityMessage }) {
  return (
    <section aria-labelledby="profile-title">
      <h1 id="profile-title">Мій профіль</h1>
      <dl className="profile-data">
        <dt>Ім'я</dt>
        <dd>{user.name}</dd>
        <dt>Електронна пошта</dt>
        <dd>{user.email}</dd>
        <dt>Рівень досвіду</dt>
        <dd>{LEVELS[user.level] || "Новачок"}</dd>
      </dl>
  
      <h2>Моє місто</h2>
       <p>
        {user.city
          ? "Ваше місто: " + user.city.name + ". Для нього показується погода."
          : "Місто не вибрано, тому на сайті показується Київ."}
      </p>
      <form className="add-plant" action="/profile/city" method="post">
        <label htmlFor="city">Змінити місто</label>
        <input id="city" name="city" type="text" required minLength={2} maxLength={60} placeholder="Наприклад, Львів" />
        <button className="button" type="submit">Зберегти</button>
      </form>
      {cityMessage ? <p role="alert">{cityMessage}</p> : null}

      <h2>Мої рослини</h2>
      {plants.length === 0 ? (
        <p>Ви ще не додали жодної рослини.</p>
      ) : (
        <ul className="my-plants">
          {plants.map((name) => (
            <li key={name}>
              <span>{name}</span>
              <form action="/my-plants/remove" method="post">
                <input type="hidden" name="plant" value={name} />
                <button className="button button-light" type="submit">Видалити</button>
              </form>
            </li>
          ))}
        </ul>
      )}

      {available.length > 0 ? (
        <form className="add-plant" action="/my-plants" method="post">
          <label htmlFor="plant">Додати рослину</label>
          <select id="plant" name="plant">
            {available.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
          <button className="button" type="submit">Додати</button>
        </form>
      ) : null}
    </section>
  );
}

module.exports = { Profile };
import React, { useState } from "react";
import { Coffee, Salad, Heart, MapPin, Star, Plus } from "lucide-react";
import { Card, Modal, Form, Field, Empty, useApp } from "./ui";
import { Photo } from "./Campus";
import { pairs, Dish, Vendor } from "./extensions";

export function MarketAdmin() {
  const { services: s, perform } = useApp();
  return (
    <Card title="Cafeteria approvals">
      <p>
        Approve café managers under Accounts, then assign existing cafés or
        review new registrations here.
      </p>
      {!s.vendors.length && <Empty>No café registrations yet.</Empty>}
      {s.vendors.map((v) => (
        <form
          className="entry stack"
          key={v.name + v.status + v.owner}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            perform("food.manage", {
              cafe: v.name,
              owner: Number(f.get("owner")),
              status: f.get("status"),
            });
          }}
        >
          <div>
            <h3>
              {v.name} · {v.status}
            </h3>
            <small>
              {v.location} {v.hours}
            </small>
          </div>
          <div className="serviceGrid">
            <label>
              Manager
              <select name="owner" defaultValue={v.owner}>
                <option value={0}>Unassigned</option>
                {s.managers.map((m) => (
                  <option value={m.id} key={m.id}>
                    {m.name} · #{m.id}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Decision
              <select
                name="status"
                defaultValue={v.status === "Pending" ? "Approved" : v.status}
              >
                {["Approved", "Paused", "Declined"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </div>
          <button className="outline">Save café access</button>
        </form>
      ))}
    </Card>
  );
}
function MenuEditor({
  dish,
  cafe,
  index,
}: {
  dish?: Dish;
  cafe: string;
  index: number;
}) {
  const { perform } = useApp();
  const [photo, setPhoto] = useState(""),
    [waiting, wait] = useState(false);
  return (
    <Modal title={(dish ? "Edit item · " : "New item · ") + cafe}>
      <Form
        submit={waiting ? "Preparing photo…" : "Save menu item"}
        on={(v) => {
          if (!waiting)
            perform("food.item", {
              ...v,
              index,
              cafe,
              price: +v.price,
              available: v.status === "Available",
              drink: v.type === "Drink",
              special: v.special === "Today’s special",
              upload: photo,
              removePhoto: v.remove === "on",
            });
        }}
      >
        <Field name="name" label="Item" value={dish?.name} />
        <div className="serviceGrid">
          <Field
            name="price"
            label="Price in Rs."
            type="number"
            min={1}
            max={100000}
            value={dish?.price}
          />
          <Field
            name="serving"
            label="Serving size"
            value={dish?.serving || "Standard"}
          />
          <Field
            name="category"
            label="Category"
            value={dish?.category || (dish?.drink ? "Drinks" : "Lunch")}
          />
          <Field
            name="type"
            label="Type"
            options={["Meal", "Drink"]}
            value={dish?.drink ? "Drink" : "Meal"}
          />
          <Field
            name="status"
            label="Availability"
            options={["Available", "Sold out"]}
            value={dish && !dish.available ? "Sold out" : "Available"}
          />
          <Field
            name="special"
            label="Promotion"
            options={["Regular", "Today’s special"]}
            value={dish?.special ? "Today’s special" : "Regular"}
          />
        </div>
        <Photo set={setPhoto} label="Food photo" busy={wait} />
        {dish?.photo && (
          <label className="tick">
            <input type="checkbox" name="remove" />
            Remove existing photo
          </label>
        )}
        {dish?.history?.length ? (
          <details>
            <summary>Price history</summary>
            {dish.history.map((h, i) => (
              <small key={i}>
                {h.at.replace("T", " ")} · Rs. {h.price}
              </small>
            ))}
          </details>
        ) : null}
      </Form>
    </Modal>
  );
}
function CafeDetails({ v, manager }: { v: Vendor; manager: boolean }) {
  const { perform, open } = useApp();
  const own = v.reviews.find((x) => x.mine);
  return (
    <Card
      title={v.name}
      extra={
        manager ? (
          <button className="actionButton" onClick={() => open("location")}>
            Edit profile
          </button>
        ) : v.managed && !own ? (
          <small>Your café</small>
        ) : (
          <button className="actionButton" onClick={() => open("review")}>
            {own ? "Edit review" : "Write a review"}
          </button>
        )
      }
    >
      <div className="flex">
        <MapPin />
        {v.location || "Campus café"} · {v.hours || "Hours unconfirmed"}
        {manager && <span className="badge">{v.status}</span>}
      </div>
      <details>
        <summary>
          {v.reviews.length
            ? "★ " +
              (
                v.reviews.reduce((a, b) => a + b.stars, 0) / v.reviews.length
              ).toFixed(1) +
              " · " +
              v.reviews.length +
              (v.reviews.length === 1 ? " review" : " reviews")
            : "No reviews yet"}
        </summary>
        {v.reviews.map((x, i) => (
          <div className="entry" key={i}>
            <b>
              {x.stars}/5 {x.mine ? " · Your review" : ""}
            </b>
            <p>{x.body}</p>
            <small>{x.at.replace("T", " ")}</small>
          </div>
        ))}
      </details>
    </Card>
  );
}
export function Food() {
  const { db, u, services: s, role, perform, open, idx, modal, ur } = useApp(),
    manager = role === "cafe";
  const [selected, choose] = useState(""),
    [q, search] = useState(""),
    [budget, limit] = useState(""),
    [tab, pick] = useState("Menu"),
    [category, filter] = useState(""),
    [order, sort] = useState("Lowest price"),
    [rating, minimum] = useState(0),
    [only, available] = useState(false);
  const vendors = s.vendors,
    v =
      vendors.find((a) => a.name === selected) ||
      (manager ? vendors[0] : undefined),
    own = v?.reviews.find((x) => x.mine);
  const all = db.food as Dish[],
    dish = all[idx],
    menu = all.filter((a) => !v || a.cafe === v.name),
    cap = budget === "" ? Infinity : +budget;
  const combo = tab === "Meal + drink",
    archived = tab === "Archived",
    chosen = combo ? pairs(menu, cap) : menu;
  const rows = chosen
    .filter(
      (x) =>
        !!x.archived === archived &&
        x.price <= cap &&
        (!only || x.available) &&
        (!category ||
          combo ||
          (x.category || (x.drink ? "Drinks" : "Meals")) === category) &&
        (!rating || combo || x.rating >= rating) &&
        (tab !== "Favourites" || x.favorite) &&
        (tab !== "Specials" || x.special) &&
        [x.name, x.cafe, x.serving, x.category]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
    .sort((a, b) =>
      order === "Top rated" && !combo ? b.rating - a.rating : a.price - b.price,
    );
  return (
    <div className="stack">
      <section className="serviceIntro">
        <div>
          <h2>
            {manager
              ? "Manage your cafés"
              : ur
                ? "کیمپس کا مینیو"
                : "Find a meal on campus"}
          </h2>
          <p>
            {manager
              ? "Register a café or update a menu you manage."
              : "Compare servings and prices, then buy in person."}
          </p>
        </div>
        {manager ? (
          <button className="outline" onClick={() => open("applyCafe")}>
            <Plus />
            Register café
          </button>
        ) : (
          <b>{vendors.length} cafés</b>
        )}
      </section>
      {!manager && (
        <button className="actionButton" onClick={() => open("role")}>
          Manage a café? Request staff access
        </button>
      )}
      {!!vendors.length && (
        <label>
          Cafeteria
          <select
            value={v?.name || ""}
            onChange={(e) => {
              choose(e.target.value);
              filter("");
              pick("Menu");
            }}
          >
            {!manager && <option value="">All cafés</option>}
            {vendors.map((c) => (
              <option key={c.name}>{c.name}</option>
            ))}
          </select>
        </label>
      )}
      {v && <CafeDetails v={v} manager={manager} />}
      {manager && v?.status !== "Approved" ? (
        <Card title={v?.status || "No assigned café"}>
          <p>
            Register a new café or ask your administrator to assign an existing
            one. Only approved cafés can publish a menu.
          </p>
        </Card>
      ) : (
        <Card
          title={manager ? "Menu items" : "Compare menus"}
          extra={
            manager ? (
              <button className="primary" onClick={() => open("dish")}>
                <Plus />
                Add item
              </button>
            ) : null
          }
        >
          <div className="serviceFilters">
            <input
              type="search"
              aria-label="Search food"
              value={q}
              placeholder="Search dishes or cafés"
              onChange={(e) => search(e.target.value)}
            />
            <input
              type="number"
              min={0}
              aria-label="Maximum price"
              placeholder="Budget in Rs."
              value={budget}
              onChange={(e) => limit(e.target.value)}
            />
            {!combo && (
              <>
                <select
                  aria-label="Food category"
                  value={category}
                  onChange={(e) => filter(e.target.value)}
                >
                  <option value="">All categories</option>
                  {Array.from(
                    new Set(
                      menu.map(
                        (a) => a.category || (a.drink ? "Drinks" : "Meals"),
                      ),
                    ),
                  ).map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <select
                  aria-label="Minimum rating"
                  value={rating}
                  onChange={(e) => minimum(+e.target.value)}
                >
                  <option value={0}>Any rating</option>
                  {[3, 4, 5].map((x) => (
                    <option value={x} key={x}>
                      {x}+ stars
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Sort"
                  value={order}
                  onChange={(e) => sort(e.target.value)}
                >
                  <option>Lowest price</option>
                  <option>Top rated</option>
                </select>
                <label className="tick">
                  <input
                    type="checkbox"
                    checked={only}
                    onChange={(e) => available(e.target.checked)}
                  />
                  Available only
                </label>
              </>
            )}
          </div>
          <div className="tabs catalogTabs">
            {(manager
              ? ["Menu", "Specials", "Archived"]
              : ["Menu", "Meal + drink", "Specials", "Favourites"]
            ).map((x) => (
              <button key={x} aria-pressed={x === tab} onClick={() => pick(x)}>
                {x}
              </button>
            ))}
          </div>
          {!rows.length && (
            <Empty>No matching items. Try another café or budget.</Empty>
          )}
          {rows.map((a, i) => {
            const index = all.indexOf(a),
              similar = all.filter(
                (x) =>
                  x.name.toLowerCase() === a.name.toLowerCase() &&
                  (x.serving || "Standard") === (a.serving || "Standard") &&
                  x.cafe !== a.cafe &&
                  x.available &&
                  !x.archived,
              ),
              delta = Math.min(...similar.map((x) => x.price)) - a.price;
            return (
              <article key={i} className="serviceRow">
                {a.photo ? (
                  <img
                    className="dishPhoto"
                    alt={a.name}
                    src={"/api/food/photo/" + a.photo}
                  />
                ) : (
                  <span className="tile amber">
                    {a.drink ? <Coffee /> : <Salad />}
                  </span>
                )}
                <div className="grow">
                  <h3>{a.name}</h3>
                  <button
                    className="actionButton"
                    onClick={() => {
                      choose(a.cafe);
                      filter("");
                    }}
                  >
                    {a.cafe}
                  </button>
                  <small>
                    {a.serving || "Standard"} ·{" "}
                    {a.available ? "Available" : "Sold out"}
                    {!combo && a.count
                      ? " · ★ " + a.rating + " (" + a.count + ")"
                      : ""}
                  </small>
                  {!combo && (
                    <small>
                      {a.updated
                        ? "Updated " + a.updated.replace("T", " ") + " PKT"
                        : "Price not recently confirmed"}
                      {a.updated &&
                      Date.now() - Date.parse(a.updated + "+05:00") > 86400000
                        ? " · Confirm at counter"
                        : ""}
                    </small>
                  )}
                  {!combo && a.special && (
                    <span className="badge">Special</span>
                  )}
                  {!manager &&
                    !combo &&
                    a.available &&
                    similar.length > 0 &&
                    delta > 0 && (
                      <small className="serviceSavings">
                        Save Rs. {delta} over the next café
                      </small>
                    )}
                </div>
                <strong>Rs. {a.price}</strong>
                {!combo &&
                  (manager ? (
                    <div className="flex">
                      {!archived && (
                        <button
                          className="outline"
                          onClick={() => open("dish", index)}
                        >
                          Edit
                        </button>
                      )}
                      <button
                        className="actionButton"
                        onClick={() => perform("food.archive", { index })}
                      >
                        {archived ? "Restore" : "Archive"}
                      </button>
                    </div>
                  ) : (
                    <div className="flex">
                      <button
                        className="icon"
                        aria-label={"Favourite " + a.name}
                        aria-pressed={a.favorite}
                        onClick={() => perform("food.favorite", { index })}
                      >
                        <Heart fill={a.favorite ? "currentColor" : "none"} />
                      </button>
                      {!vendors.some((x) => x.name === a.cafe && x.managed) && (
                        <button
                          className="outline"
                          onClick={() => open("stars", index)}
                        >
                          <Star />
                          {a.ratings[u] || "Rate"}
                        </button>
                      )}
                    </div>
                  ))}
              </article>
            );
          })}
        </Card>
      )}
      {modal === "dish" && v && (
        <MenuEditor dish={dish} index={idx} cafe={v.name} />
      )}
      {modal === "stars" && dish && (
        <Modal title={dish.name}>
          <p>{dish.cafe} · Choose a rating out of five.</p>
          <div className="flex">
            {[1, 2, 3, 4, 5].map((x) => (
              <button
                key={x}
                className="outline"
                onClick={() => perform("food.rate", { index: idx, stars: x })}
              >
                {x}
                <Star />
              </button>
            ))}
          </div>
        </Modal>
      )}
      {(modal === "applyCafe" || modal === "location") && (
        <Modal title={modal === "location" ? "Café profile" : "Register café"}>
          <Form
            submit={modal === "location" ? "Save details" : "Request approval"}
            on={(x) =>
              perform(modal === "location" ? "food.profile" : "food.apply", {
                ...x,
                cafe: v?.name,
              })
            }
          >
            {modal === "applyCafe" && <Field name="name" label="Café name" />}
            <Field
              name="location"
              label="Location on campus"
              value={modal === "location" ? v?.location : ""}
            />
            <Field
              name="hours"
              label="Opening hours"
              value={modal === "location" ? v?.hours : ""}
            />
          </Form>
        </Modal>
      )}
      {modal === "review" && v && (
        <Modal title={"Review " + v.name}>
          <Form
            submit="Publish review"
            on={(x) =>
              perform("food.review", {
                cafe: v.name,
                stars: +x.stars,
                body: x.body,
              })
            }
          >
            <Field
              name="stars"
              label="Stars"
              options={["5", "4", "3", "2", "1"]}
              value={own?.stars}
            />
            <label>
              Campus review
              <textarea
                name="body"
                required
                maxLength={400}
                defaultValue={own?.body}
              />
            </label>
            <small>Your review is visible on campus without your name.</small>
          </Form>
          {own && (
            <button
              className="actionButton"
              onClick={() =>
                perform("food.review", { cafe: v.name, remove: true })
              }
            >
              Remove my review
            </button>
          )}
        </Modal>
      )}
    </div>
  );
}

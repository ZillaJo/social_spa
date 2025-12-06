/* MiniSocial — SPA sans framework */

const AppState = {
  currentUser: null,
  users: [],
  posts: [],
  comments: [],
  messages: [],
};

/* --------- Utils --------- */
const uid = () => Math.random().toString(36).slice(2, 10);
const now = () => new Date().toISOString();

const timeAgo = (iso) => {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return `${Math.floor(diff)}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}j`;
};

const save = () => localStorage.setItem("minisocial", JSON.stringify(AppState));
const load = () => {
  const raw = localStorage.getItem("minisocial");
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    Object.assign(AppState, data);
  } catch {
    /* ignore */
  }
};

const seed = () => {
  const userA = {
    id: uid(),
    name: "Aline",
    handle: "@aline",
    bio: "UX designer à Kigali",
    joinedAt: now(),
  };
  const userB = {
    id: uid(),
    name: "Samir",
    handle: "@samir",
    bio: "JS addict",
    joinedAt: now(),
  };
  const userC = {
    id: uid(),
    name: "Marta",
    handle: "@marta",
    bio: "Photographe",
    joinedAt: now(),
  };
  AppState.users = [userA, userB, userC];

  AppState.currentUser = userB;

  const p1 = {
    id: uid(),
    authorId: userA.id,
    text: "Première journée à Gisenyi, le lac est magnifique ✨",
    createdAt: now(),
    likes: 2,
  };
  const p2 = {
    id: uid(),
    authorId: userB.id,
    text: "Construire une SPA sans framework, juste pour le fun.",
    createdAt: now(),
    likes: 5,
  };
  const p3 = {
    id: uid(),
    authorId: userC.id,
    text: "Golden hour, le meilleur moment pour shooter.",
    createdAt: now(),
    likes: 1,
  };
  AppState.posts = [p2, p1, p3];

  AppState.comments = [
    {
      id: uid(),
      postId: p2.id,
      authorId: userA.id,
      text: "Courage 💪",
      createdAt: now(),
    },
    {
      id: uid(),
      postId: p1.id,
      authorId: userC.id,
      text: "Profite bien !",
      createdAt: now(),
    },
  ];
  save();
};

/* --------- Auth --------- */
const login = (name, handle) => {
  const existing = AppState.users.find((u) => u.handle === handle);
  if (existing) {
    AppState.currentUser = existing;
  } else {
    const user = {
      id: uid(),
      name,
      handle,
      bio: "Nouveau venu",
      joinedAt: now(),
    };
    AppState.users.push(user);
    AppState.currentUser = user;
  }
  save();
  navigate("#/feed");
};

const logout = () => {
  AppState.currentUser = null;
  save();
  navigate("#/login");
};

/* --------- Data helpers --------- */
const getUser = (id) => AppState.users.find((u) => u.id === id);
const byHandle = (handle) => AppState.users.find((u) => u.handle === handle);
const postsOf = (userId) => AppState.posts.filter((p) => p.authorId === userId);

const publishPost = (text) => {
  const trimmed = text.trim();
  if (!trimmed) return;
  AppState.posts.unshift({
    id: uid(),
    authorId: AppState.currentUser.id,
    text: trimmed,
    createdAt: now(),
    likes: 0,
  });
  save();
  render();
};

const likePost = (id) => {
  const p = AppState.posts.find((x) => x.id === id);
  if (!p) return;
  p.likes++;
  save();
  render();
};

const addComment = (postId, text) => {
  const trimmed = text.trim();
  if (!trimmed) return;
  AppState.comments.push({
    id: uid(),
    postId,
    authorId: AppState.currentUser.id,
    text: trimmed,
    createdAt: now(),
  });
  save();
  render();
};

const deletePost = (id) => {
  AppState.posts = AppState.posts.filter((p) =>
    p.id !== id || p.authorId !== AppState.currentUser.id ? true : false
  );
  save();
  render();
};

/* --------- Router --------- */
const routes = {
  "#/login": LoginView,
  "#/feed": FeedView,
  "#/explore": ExploreView,
  "#/profile": ProfileView,
  "#/profile/": ProfileHandleView, // dynamic: #/profile/@handle
  "#/messages": MessagesView  
};

function navigate(hash) {
  window.location.hash = hash;
}

window.addEventListener("hashchange", render);
document.addEventListener("DOMContentLoaded", () => {
  load();
  if (!AppState.users.length) seed();

  const searchInput = document.getElementById("searchInput");
  searchInput?.addEventListener("input", (e) => {
    const q = e.target.value.toLowerCase();
    const el = document.querySelector("#feed-list");
    if (!el) return;
    [...el.children].forEach((node) => {
      const text = (node.dataset.text || "").toLowerCase();
      node.style.display = text.includes(q) ? "" : "none";
    });
  });

  const logoutBtn = document.getElementById("logoutBtn");
  logoutBtn?.addEventListener("click", logout);

  if (!window.location.hash) navigate("#/feed");
  render();
});

/* --------- Views --------- */
function render() {
  const root = document.getElementById("app");
  if (!root) return;

  const hash = window.location.hash || "#/feed";
  const base = hash.split("?")[0];

  // dynamic profile route: #/profile/@handle
  if (base.startsWith("#/profile/@")) {
    root.innerHTML = ProfileHandleView(base.replace("#/profile/", ""));
    highlightNav("#/profile");
    return;
  }

  const view = routes[base] || NotFoundView;
  root.innerHTML = view();
  highlightNav(base);
}

function highlightNav(activeHash) {
  document.querySelectorAll(".nav-link").forEach((a) => {
    const match = a.getAttribute("href") === activeHash;
    a.classList.toggle("active", match);
  });
}

/* --------- Components --------- */
function Avatar(name = "") {
  return `<div class="avatar" title="${name}"></div>`;
}

function PostItem(post) {
  const author = getUser(post.authorId);
  const comments = AppState.comments.filter((c) => c.postId === post.id);
  const owner = AppState.currentUser?.id === post.authorId;
  return `
  <article class="card post" data-text="${post.text}">
    <div class="post-header">
      ${Avatar(author?.name)}
      <div>
        <div class="author">${author?.name || "Inconnu"} <span class="handle">${
    author?.handle || ""
  }</span></div>
        <div class="time">${timeAgo(post.createdAt)}</div>
      </div>
    </div>
    <div class="post-content">${escapeHTML(post.text)}</div>
    <div class="post-actions">
      <button class="icon-btn" onclick="likePost('${post.id}')">👍 ${
    post.likes
  }</button>
      <button class="icon-btn" onclick="openComment('${post.id}')">💬 ${
    comments.length
  }</button>
      ${
        owner
          ? `<button class="icon-btn danger" onclick="deletePost('${post.id}')">Supprimer</button>`
          : ""
      }
    </div>
    <div id="c-${post.id}" class="stack small muted" style="display:none;">
      ${comments.map(CommentItem).join("")}
      <div class="composer-row">
        <input id="ci-${
          post.id
        }" type="text" placeholder="Ajouter un commentaire..." />
        <button class="ok" onclick="submitComment('${
          post.id
        }')">Envoyer</button>
      </div>
    </div>
  </article>`;
}

function CommentItem(c) {
  const author = getUser(c.authorId);
  return `
    <div>
      <strong>${author?.name || "Anonyme"}</strong> <span class="handle">${
    author?.handle || ""
  }</span>
      <span class="time">• ${timeAgo(c.createdAt)}</span>
      <div>${escapeHTML(c.text)}</div>
    </div>`;
}

function FeedView() {
  if (!AppState.currentUser) return LoginView();
  return `
    <section class="grid">
      <div class="stack">
        <div class="card composer">
          <textarea id="composer" maxlength="280" placeholder="Quoi de neuf ?"></textarea>
          <div class="composer-row">
            <span class="counter"><span id="counter">0</span>/280</span>
            <button id="publishBtn">Publier</button>
          </div>
        </div>
        <div id="feed-list" class="stack">
          ${AppState.posts.map(PostItem).join("")}
        </div>
      </div>
      <aside class="stack">
        <div class="card">
          <div class="profile-header">
            ${Avatar(AppState.currentUser.name)}
            <div>
              <div class="author">${AppState.currentUser.name}</div>
              <div class="handle">${AppState.currentUser.handle}</div>
              <div class="small muted">Membre depuis ${new Date(
                AppState.currentUser.joinedAt
              ).toLocaleDateString()}</div>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="small muted">Astuce: filtrez le flux avec la barre de recherche.</div>
        </div>
      </aside>
    </section>
    <script>
      const c = document.getElementById('composer');
      const cnt = document.getElementById('counter');
      c.addEventListener('input', () => cnt.textContent = c.value.length);
      document.getElementById('publishBtn').addEventListener('click', () => publishPost(c.value));
    </script>
  `;
}

function ExploreView() {
  const top = [...AppState.posts]
    .sort((a, b) => b.likes - a.likes)
    .slice(0, 10);
  return `
    <section class="stack">
      <div class="card"><strong>Populaire</strong> <span class="muted small">— Top 10 par likes</span></div>
      ${top.map(PostItem).join("")}
    </section>
  `;
}

function ProfileView() {
  if (!AppState.currentUser) return LoginView();
  const me = AppState.currentUser;
  const myPosts = postsOf(me.id);
  return `
    <section class="stack">
      <div class="card profile-header">
        ${Avatar(me.name)}
        <div>
          <div class="author">${me.name} <span class="handle">${
    me.handle
  }</span></div>
          <div class="profile-stats">
            <span class="badge">${myPosts.length} posts</span>
            <span class="badge">${
              AppState.comments.filter((c) => c.authorId === me.id).length
            } commentaires</span>
          </div>
          <div class="muted small">${escapeHTML(me.bio)}</div>
        </div>
      </div>
      <div class="stack">
        ${myPosts.map(PostItem).join("")}
      </div>
    </section>
  `;
}

function ProfileHandleView(handle) {
  const user = byHandle(handle);
  if (!user)
    return `<section class="card">Utilisateur ${handle} introuvable.</section>`;
  const ups = postsOf(user.id);
  return `
    <section class="stack">
      <div class="card profile-header">
        ${Avatar(user.name)}
        <div>
          <div class="author">${user.name} <span class="handle">${
    user.handle
  }</span></div>
          <div class="profile-stats">
            <span class="badge">${ups.length} posts</span>
          </div>
          <div class="muted small">${escapeHTML(user.bio)}</div>
        </div>
      </div>
      <div class="stack">
        ${ups.map(PostItem).join("")}
      </div>
    </section>
  `;
}

function LoginView() {
  return `
    <section class="stack" style="max-width:480px;margin:2rem auto;">
      <div class="card center">
        <h2>Connexion</h2>
        <p class="muted small">Créez un compte léger ou connectez-vous via votre @handle.</p>
        <div class="stack" style="text-align:left;">
          <label>Nom</label>
          <input id="loginName" type="text" placeholder="Ex: Aline" />
          <label>Handle</label>
          <input id="loginHandle" type="text" placeholder="@aline" />
          <button id="loginBtn">Continuer</button>
        </div>
      </div>
      <script>
        const n = document.getElementById('loginName');
        const h = document.getElementById('loginHandle');
        document.getElementById('loginBtn').addEventListener('click', () => {
          const name = n.value.trim() || "Invité";
          let handle = h.value.trim();
          if (!handle.startsWith('@')) handle = '@' + handle.replace(/\s+/g,'').toLowerCase();
          login(name, handle);
        });
      </script>
    </section>
  `;
}

/* --------- Messagerie --------- */
function MessagesView() {
  if (!AppState.currentUser) return LoginView();

  const me = AppState.currentUser;
  const convUsers = AppState.users.filter(u => u.id !== me.id);

  return `
    <section class="stack">
      <div class="card"><strong>Messagerie privée</strong></div>
      ${convUsers.map(u => ConversationPreview(u)).join("")}
    </section>
  `;
}

function ConversationPreview(user) {
  const msgs = AppState.messages.filter(
    m => (m.fromId === AppState.currentUser.id && m.toId === user.id) ||
         (m.toId === AppState.currentUser.id && m.fromId === user.id)
  );
  const last = msgs[msgs.length - 1];
  const unread = msgs.filter(m => m.toId === AppState.currentUser.id && !m.read).length;
  return `
    <div class="card">
      <div><strong>${user.name}</strong> <span class="handle">${user.handle}</span></div>
      <div class="muted small">${last ? escapeHTML(last.text) : "Pas encore de messages"}</div>
      ${unread ? `<span class="badge alert">${unread}</span>` : ""}
      <button onclick="openConversation('${user.id}')">Ouvrir</button>
    </div>
  `;
}

function openConversation(userId) {
  const user = getUser(userId);
  const msgs = AppState.messages.filter(
    m => (m.fromId === AppState.currentUser.id && m.toId === user.id) ||
         (m.toId === AppState.currentUser.id && m.fromId === user.id)
  );
  // marquer comme lus
  msgs.forEach(m => {
    if (m.toId === AppState.currentUser.id) m.read = true;
  });
  save();
  updateBadge();

  const root = document.getElementById("app");
  root.innerHTML = `
    <section class="stack">
      <div class="card"><strong>Conversation avec ${user.name}</strong></div>
      <div class="stack">
        ${msgs.map(m => MessageItem(m)).join("")}
      </div>
      <div class="composer-row">
        <input id="msgInput" type="text" placeholder="Écrire un message..." />
        <button onclick="sendMessage('${user.id}')">Envoyer</button>
      </div>
    </section>
  `;
}

function MessageItem(m) {
  const author = getUser(m.fromId);
  return `<div><strong>${author.name}:</strong> ${escapeHTML(m.text)} <span class="time">${timeAgo(m.createdAt)}</span></div>`;
}

function sendMessage(toId) {
  const input = document.getElementById("msgInput");
  const text = input.value.trim();
  if (!text) return;
  AppState.messages.push({
    id: uid(),
    fromId: AppState.currentUser.id,
    toId,
    text,
    createdAt: now(),
    read: false
  });
  save();
  openConversation(toId);
}

/* --------- Badge de notification --------- */
function updateBadge() {
  const badge = document.getElementById("msgBadge");
  if (!badge) return;
  const unread = AppState.messages.filter(m => m.toId === AppState.currentUser?.id && !m.read).length;
  if (unread > 0) {
    badge.textContent = unread;
    badge.classList.remove("hidden");
    badge.classList.add("alert");
  } else {
    badge.classList.add("hidden");
  }
}

/* --------- Interactions --------- */
function openComment(postId) {
  const el = document.getElementById(`c-${postId}`);
  if (!el) return;
  el.style.display = el.style.display === "none" ? "grid" : "none";
}
function submitComment(postId) {
  const input = document.getElementById(`ci-${postId}`);
  if (!input) return;
  addComment(postId, input.value);
  input.value = "";
}

/* --------- Security --------- */
function escapeHTML(str = "") {
  return str.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[c] || c)
  );
}

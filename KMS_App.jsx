import { useState, useContext, createContext, useEffect, useCallback } from "react";

// ============================================================
// API LAYER
// ============================================================
const API_URL = "http://localhost:5000/api";

async function api(method, path, body, token) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Ошибка сервера");
  return data;
}

// ============================================================
// AUTH CONTEXT
// ============================================================
const AuthContext = createContext(null);

function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("kms_token"));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      api("GET", "/auth/me", null, token)
        .then(user => setCurrentUser(user))
        .catch(() => { localStorage.removeItem("kms_token"); setToken(null); })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (username, password) => {
    const data = await api("POST", "/auth/login", { username, password });
    localStorage.setItem("kms_token", data.token);
    setToken(data.token);
    setCurrentUser(data.user);
  };

  const logout = () => {
    localStorage.removeItem("kms_token");
    setToken(null);
    setCurrentUser(null);
  };

  const can = (action) => {
    if (!currentUser) return false;
    const r = currentUser.role;
    const rules = {
      createArticle: ["editor", "admin"],
      editArticle: ["editor", "admin"],
      deleteArticle: ["admin"],
      publishArticle: ["editor", "admin"],
      manageUsers: ["admin"],
      manageCategories: ["admin"],
      moderateComments: ["admin"],
      comment: ["viewer", "editor", "admin"],
      favorite: ["viewer", "editor", "admin"],
    };
    return rules[action]?.includes(r) ?? false;
  };

  const call = useCallback((method, path, body) => api(method, path, body, token), [token]);

  return (
    <AuthContext.Provider value={{ currentUser, token, login, logout, can, call, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

function useAuth() { return useContext(AuthContext); }

// ============================================================
// ROUTER
// ============================================================
function useRouter() {
  const [route, setRoute] = useState({ page: "home", params: {} });
  const navigate = (page, params = {}) => setRoute({ page, params });
  return { route, navigate };
}

// ============================================================
// UI PRIMITIVES
// ============================================================
const styles = {
  app: { fontFamily: "sans-serif", minHeight: "100vh", background: "#f5f6fa", color: "#222" },
  nav: { background: "#2E5496", color: "white", padding: "0 24px", display: "flex", alignItems: "center", justifyContent: "space-between", height: 52 },
  navBrand: { fontWeight: "bold", fontSize: 18, cursor: "pointer" },
  navLinks: { display: "flex", gap: 16, alignItems: "center" },
  navLink: { color: "white", cursor: "pointer", padding: "4px 10px", borderRadius: 4, fontSize: 14 },
  navLinkActive: { background: "rgba(255,255,255,0.2)" },
  main: { maxWidth: 1100, margin: "0 auto", padding: "28px 20px" },
  card: { background: "white", borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.08)", padding: 24, marginBottom: 16 },
  btn: { padding: "7px 16px", borderRadius: 5, border: "none", cursor: "pointer", fontSize: 14, fontWeight: 500 },
  btnPrimary: { background: "#2E5496", color: "white" },
  btnSecondary: { background: "#eee", color: "#333" },
  btnDanger: { background: "#d32f2f", color: "white" },
  btnSuccess: { background: "#2e7d32", color: "white" },
  btnSm: { padding: "4px 10px", fontSize: 12 },
  input: { width: "100%", padding: "8px 12px", border: "1px solid #ccc", borderRadius: 5, fontSize: 14, boxSizing: "border-box" },
  textarea: { width: "100%", padding: "8px 12px", border: "1px solid #ccc", borderRadius: 5, fontSize: 14, minHeight: 140, resize: "vertical", boxSizing: "border-box" },
  select: { width: "100%", padding: "8px 12px", border: "1px solid #ccc", borderRadius: 5, fontSize: 14, background: "white" },
  label: { display: "block", marginBottom: 5, fontWeight: 500, fontSize: 13, color: "#444" },
  formGroup: { marginBottom: 16 },
  badge: { display: "inline-block", padding: "2px 8px", borderRadius: 12, fontSize: 11, fontWeight: 600, marginRight: 4 },
  badgePublished: { background: "#e8f5e9", color: "#2e7d32" },
  badgeDraft: { background: "#fff3e0", color: "#e65100" },
  badgeAdmin: { background: "#ede7f6", color: "#4527a0" },
  badgeEditor: { background: "#e3f2fd", color: "#1565c0" },
  badgeViewer: { background: "#f5f5f5", color: "#555" },
  pageTitle: { fontSize: 22, fontWeight: 700, marginBottom: 20, color: "#1F3864" },
  sectionTitle: { fontSize: 16, fontWeight: 600, marginBottom: 12, color: "#2E5496" },
  divider: { border: "none", borderTop: "1px solid #eee", margin: "16px 0" },
  grid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 },
  flexRow: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" },
  error: { color: "#d32f2f", fontSize: 13, marginTop: 4 },
  info: { color: "#777", fontSize: 13 },
  empty: { textAlign: "center", color: "#999", padding: "40px 0", fontSize: 15 },
  statBox: { background: "white", borderRadius: 8, padding: "20px 24px", textAlign: "center", boxShadow: "0 1px 4px rgba(0,0,0,0.08)" },
  statNum: { fontSize: 32, fontWeight: 700, color: "#2E5496" },
  statLabel: { fontSize: 13, color: "#777", marginTop: 4 },
  spinner: { textAlign: "center", padding: 40, color: "#999" },
};

function Btn({ variant = "primary", sm, onClick, children, disabled }) {
  const s = { ...styles.btn, ...(variant === "primary" ? styles.btnPrimary : variant === "danger" ? styles.btnDanger : variant === "success" ? styles.btnSuccess : styles.btnSecondary), ...(sm ? styles.btnSm : {}), opacity: disabled ? 0.6 : 1 };
  return <button style={s} onClick={onClick} disabled={disabled}>{children}</button>;
}

function Badge({ type, children }) {
  const s = { ...styles.badge, ...(type === "published" ? styles.badgePublished : type === "draft" ? styles.badgeDraft : type === "admin" ? styles.badgeAdmin : type === "editor" ? styles.badgeEditor : styles.badgeViewer) };
  return <span style={s}>{children}</span>;
}

function Input({ label, value, onChange, type = "text", placeholder, onKeyDown }) {
  return (
    <div style={styles.formGroup}>
      {label && <label style={styles.label}>{label}</label>}
      <input style={styles.input} type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} onKeyDown={onKeyDown} />
    </div>
  );
}

function Textarea({ label, value, onChange, placeholder }) {
  return (
    <div style={styles.formGroup}>
      {label && <label style={styles.label}>{label}</label>}
      <textarea style={styles.textarea} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

function Select({ label, value, onChange, options }) {
  return (
    <div style={styles.formGroup}>
      {label && <label style={styles.label}>{label}</label>}
      <select style={styles.select} value={value} onChange={e => onChange(e.target.value)}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function Spinner() { return <div style={styles.spinner}>Загрузка...</div>; }

function ErrorMsg({ msg }) { return msg ? <div style={styles.error}>{msg}</div> : null; }

function confirmDelete(msg, onConfirm) { if (window.confirm(msg)) onConfirm(); }

function NotFoundPage({ navigate }) {
  return (
    <div style={{ textAlign: "center", padding: "80px 20px" }}>
      <div style={{ fontSize: 64 }}>🔍</div>
      <div style={{ fontSize: 24, fontWeight: 700, color: "#1F3864", marginTop: 16 }}>Страница не найдена</div>
      <div style={{ color: "#777", marginTop: 8, marginBottom: 24 }}>Запрашиваемый ресурс не существует или был удалён</div>
      <Btn onClick={() => navigate("home")}>На главную</Btn>
    </div>
  );
}

// ============================================================
// LOGIN PAGE
// ============================================================
function LoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!username || !password) { setError("Заполните все поля"); return; }
    setLoading(true);
    try {
      await login(username, password);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f5f6fa" }}>
      <div style={{ ...styles.card, width: 360, boxShadow: "0 4px 20px rgba(0,0,0,0.12)" }}>
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: "#2E5496" }}>📚 KMS</div>
          <div style={{ color: "#777", fontSize: 13, marginTop: 4 }}>Система управления знаниями</div>
        </div>
        <Input label="Логин" value={username} onChange={setUsername} placeholder="Введите логин" onKeyDown={e => e.key === "Enter" && handleLogin()} />
        <Input label="Пароль" value={password} onChange={setPassword} type="password" placeholder="Введите пароль" onKeyDown={e => e.key === "Enter" && handleLogin()} />
        <ErrorMsg msg={error} />
        <div style={{ marginTop: 12 }}>
          <Btn onClick={handleLogin} disabled={loading}>{loading ? "Вход..." : "Войти"}</Btn>
        </div>
        <div style={{ ...styles.info, marginTop: 16, textAlign: "center" }}>
          admin / admin123 · editor / editor123 · viewer / viewer123
        </div>
      </div>
    </div>
  );
}

// ============================================================
// NAVBAR
// ============================================================
function Navbar({ navigate, currentPage }) {
  const { currentUser, logout, can } = useAuth();
  const links = [
    { page: "home", label: "Главная" },
    { page: "articles", label: "Статьи" },
    { page: "search", label: "Поиск" },
    { page: "favorites", label: "Избранное" },
    ...(can("createArticle") ? [{ page: "article-new", label: "+ Статья" }] : []),
    ...(can("manageUsers") ? [{ page: "admin", label: "Админ-панель" }] : []),
  ];
  return (
    <nav style={styles.nav}>
      <div style={styles.navBrand} onClick={() => navigate("home")}>📚 KMS</div>
      <div style={styles.navLinks}>
        {links.map(l => (
          <span key={l.page} style={{ ...styles.navLink, ...(currentPage === l.page ? styles.navLinkActive : {}) }} onClick={() => navigate(l.page)}>{l.label}</span>
        ))}
        <span style={{ ...styles.navLink, borderLeft: "1px solid rgba(255,255,255,0.3)", paddingLeft: 16 }}>
          {currentUser?.username} <Badge type={currentUser?.role}>{currentUser?.role}</Badge>
        </span>
        <Btn variant="secondary" sm onClick={logout}>Выйти</Btn>
      </div>
    </nav>
  );
}

// ============================================================
// HOME PAGE
// ============================================================
function HomePage({ navigate }) {
  const { call, currentUser } = useAuth();
  const [stats, setStats] = useState(null);
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    call("GET", "/stats").then(setStats).catch(() => {});
    call("GET", "/articles?status=published").then(data => setArticles(data.slice(0, 5))).catch(() => {});
    call("GET", "/categories").then(setCategories).catch(() => {});
  }, []);

  return (
    <div>
      <div style={styles.pageTitle}>Добро пожаловать, {currentUser?.username}!</div>
      {stats && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
          {[
            { num: stats.articles, label: "Всего статей" },
            { num: stats.published, label: "Опубликовано" },
            { num: stats.users, label: "Пользователей" },
            { num: stats.comments, label: "Комментариев" },
          ].map((s, i) => (
            <div key={i} style={styles.statBox}>
              <div style={styles.statNum}>{s.num}</div>
              <div style={styles.statLabel}>{s.label}</div>
            </div>
          ))}
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 20 }}>
        <div style={styles.card}>
          <div style={styles.sectionTitle}>Последние статьи</div>
          {articles.length === 0 && <div style={styles.empty}>Статей пока нет</div>}
          {articles.map(a => (
            <div key={a.id} style={{ padding: "10px 0", borderBottom: "1px solid #f0f0f0", cursor: "pointer" }} onClick={() => navigate("article", { id: a.id })}>
              <div style={{ fontWeight: 500 }}>{a.title}</div>
              <div style={styles.info}>{a.createdAt} · 👁 {a.views}</div>
            </div>
          ))}
        </div>
        <div style={styles.card}>
          <div style={styles.sectionTitle}>Категории</div>
          {categories.map(c => (
            <div key={c.id} style={{ padding: "8px 0", borderBottom: "1px solid #f0f0f0", display: "flex", justifyContent: "space-between", cursor: "pointer" }} onClick={() => navigate("search", { categoryId: c.id })}>
              <span>{c.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// ARTICLES LIST
// ============================================================
function ArticlesPage({ navigate }) {
  const { call, can, currentUser } = useAuth();
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("published");

  const load = () => {
    setLoading(true);
    call("GET", `/articles?status=${filter}`)
      .then(setArticles).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [filter]);

  const handleDelete = (a) => confirmDelete(`Удалить статью "${a.title}"?`, async () => {
    await call("DELETE", `/articles/${a.id}`);
    load();
  });
  const handlePublish = async (a) => { await call("PATCH", `/articles/${a.id}/publish`); load(); };
  const handleUnpublish = async (a) => { await call("PATCH", `/articles/${a.id}/unpublish`); load(); };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div style={styles.pageTitle}>Статьи</div>
        {can("createArticle") && <Btn onClick={() => navigate("article-new")}>+ Новая статья</Btn>}
      </div>
      <div style={{ ...styles.flexRow, marginBottom: 16 }}>
        {["published", "draft"].map(f => (
          <Btn key={f} variant={filter === f ? "primary" : "secondary"} sm onClick={() => setFilter(f)}>
            {f === "published" ? "Опубликованные" : "Черновики"}
          </Btn>
        ))}
      </div>
      {loading ? <Spinner /> : articles.length === 0 ? <div style={styles.empty}>Статей не найдено</div> : articles.map(a => (
        <div key={a.id} style={styles.card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div style={{ cursor: "pointer", flex: 1 }} onClick={() => navigate("article", { id: a.id })}>
              <div style={{ fontSize: 17, fontWeight: 600, marginBottom: 6 }}>{a.title}</div>
              <div style={styles.info}>{a.categoryName} · {a.authorName} · {a.createdAt} · 👁 {a.views}</div>
              <div style={{ marginTop: 8 }}>
                <Badge type={a.status}>{a.status === "published" ? "Опубликовано" : "Черновик"}</Badge>
                {(a.tagNames || []).map(t => <Badge key={t} type="viewer">{t}</Badge>)}
              </div>
            </div>
            {(can("editArticle") || a.authorId === currentUser.id) && (
              <div style={styles.flexRow}>
                <Btn variant="secondary" sm onClick={() => navigate("article-edit", { id: a.id })}>Ред.</Btn>
                {can("publishArticle") && (
                  a.status === "draft"
                    ? <Btn variant="success" sm onClick={() => handlePublish(a)}>Опубл.</Btn>
                    : <Btn variant="secondary" sm onClick={() => handleUnpublish(a)}>В черновик</Btn>
                )}
                {can("deleteArticle") && <Btn variant="danger" sm onClick={() => handleDelete(a)}>Удал.</Btn>}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// ARTICLE VIEW
// ============================================================
function ArticleViewPage({ navigate, params }) {
  const { call, currentUser, can } = useAuth();
  const [article, setArticle] = useState(null);
  const [comments, setComments] = useState([]);
  const [isFav, setIsFav] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [editingComment, setEditingComment] = useState(null);
  const [editText, setEditText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      call("GET", `/articles/${params.id}`),
      call("GET", `/comments?articleId=${params.id}`),
      call("GET", `/favorites/${params.id}/check`),
    ]).then(([art, cmts, fav]) => {
      setArticle(art);
      setComments(cmts);
      setIsFav(fav.isFavorite);
    }).catch(e => setError(e.message)).finally(() => setLoading(false));
  }, [params.id]);

  const toggleFav = async () => {
    if (isFav) { await call("DELETE", `/favorites/${params.id}`); setIsFav(false); }
    else { await call("POST", `/favorites/${params.id}`); setIsFav(true); }
  };

  const submitComment = async () => {
    if (!commentText.trim()) return;
    const c = await call("POST", "/comments", { articleId: params.id, content: commentText });
    setComments(prev => [...prev, c]);
    setCommentText("");
  };

  const saveEditComment = async (id) => {
    await call("PUT", `/comments/${id}`, { content: editText });
    setComments(prev => prev.map(c => c.id === id ? { ...c, content: editText } : c));
    setEditingComment(null);
  };

  const deleteComment = (id) => confirmDelete("Удалить комментарий?", async () => {
    await call("DELETE", `/comments/${id}`);
    setComments(prev => prev.filter(c => c.id !== id));
  });

  if (loading) return <Spinner />;
  if (error) return <div style={styles.empty}>{error}</div>;
  if (!article) return <NotFoundPage navigate={navigate} />;

  return (
    <div>
      <Btn variant="secondary" sm onClick={() => navigate("articles")}>← Назад</Btn>
      <div style={{ ...styles.card, marginTop: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: "#1F3864", margin: 0, flex: 1 }}>{article.title}</h1>
          <div style={styles.flexRow}>
            {can("favorite") && (
              <Btn variant={isFav ? "danger" : "secondary"} sm onClick={toggleFav}>
                {isFav ? "★ Убрать" : "☆ Избранное"}
              </Btn>
            )}
            {(can("editArticle") || article.authorId === currentUser.id) && (
              <Btn variant="secondary" sm onClick={() => navigate("article-edit", { id: article.id })}>Редактировать</Btn>
            )}
          </div>
        </div>
        <div style={{ ...styles.info, marginTop: 8, marginBottom: 12 }}>
          {article.categoryName} · {article.authorName} · {article.createdAt} · 👁 {article.views}
        </div>
        <div style={{ marginBottom: 12 }}>
          <Badge type={article.status}>{article.status === "published" ? "Опубликовано" : "Черновик"}</Badge>
          {(article.tagNames || []).map(t => <Badge key={t} type="viewer">{t}</Badge>)}
        </div>
        <hr style={styles.divider} />
        <div style={{ lineHeight: 1.7, fontSize: 15, whiteSpace: "pre-wrap" }}>{article.content}</div>
      </div>

      <div style={styles.card}>
        <div style={styles.sectionTitle}>Комментарии ({comments.length})</div>
        {comments.length === 0 && <div style={styles.empty}>Комментариев пока нет</div>}
        {comments.map(c => (
          <div key={c.id} style={{ padding: "12px 0", borderBottom: "1px solid #f0f0f0" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div style={{ fontWeight: 500, fontSize: 13 }}>{c.authorName} <span style={styles.info}>· {c.createdAt}</span></div>
              <div style={styles.flexRow}>
                {c.authorId === currentUser.id && <Btn variant="secondary" sm onClick={() => { setEditingComment(c.id); setEditText(c.content); }}>Ред.</Btn>}
                {(c.authorId === currentUser.id || can("moderateComments")) && <Btn variant="danger" sm onClick={() => deleteComment(c.id)}>Удал.</Btn>}
              </div>
            </div>
            {editingComment === c.id ? (
              <div style={{ marginTop: 8 }}>
                <textarea style={{ ...styles.textarea, minHeight: 60 }} value={editText} onChange={e => setEditText(e.target.value)} />
                <div style={styles.flexRow}>
                  <Btn sm onClick={() => saveEditComment(c.id)}>Сохранить</Btn>
                  <Btn variant="secondary" sm onClick={() => setEditingComment(null)}>Отмена</Btn>
                </div>
              </div>
            ) : (
              <div style={{ marginTop: 6, fontSize: 14 }}>{c.content}</div>
            )}
          </div>
        ))}
        {can("comment") && (
          <div style={{ marginTop: 16 }}>
            <textarea style={{ ...styles.textarea, minHeight: 80 }} value={commentText} onChange={e => setCommentText(e.target.value)} placeholder="Написать комментарий..." />
            <Btn onClick={submitComment}>Отправить</Btn>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// ARTICLE FORM
// ============================================================
function ArticleFormPage({ navigate, params }) {
  const { call, can, currentUser } = useAuth();
  const isEdit = !!params.id;
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [selectedTags, setSelectedTags] = useState([]);
  const [status, setStatus] = useState("draft");
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([call("GET", "/categories"), call("GET", "/tags")]).then(([cats, tgs]) => {
      setCategories(cats);
      setTags(tgs);
      if (!isEdit && cats.length) setCategoryId(String(cats[0].id));
    });
    if (isEdit) {
      call("GET", `/articles/${params.id}`).then(a => {
        setTitle(a.title); setContent(a.content);
        setCategoryId(String(a.categoryId)); setSelectedTags(a.tagIds); setStatus(a.status);
      });
    }
  }, [params.id]);

  if (!can("createArticle")) return <div style={styles.empty}>Нет доступа</div>;

  const toggleTag = (id) => setSelectedTags(prev => prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]);

  const handleSave = async () => {
    if (!title.trim()) { setError("Введите заголовок"); return; }
    if (!content.trim()) { setError("Введите содержимое"); return; }
    setLoading(true);
    try {
      const data = { title, content, categoryId: Number(categoryId), tagIds: selectedTags, status };
      if (isEdit) await call("PUT", `/articles/${params.id}`, data);
      else await call("POST", "/articles", data);
      navigate("articles");
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <div style={styles.pageTitle}>{isEdit ? "Редактировать статью" : "Новая статья"}</div>
      <div style={styles.card}>
        <Input label="Заголовок" value={title} onChange={setTitle} placeholder="Введите заголовок статьи" />
        <Textarea label="Содержимое" value={content} onChange={setContent} placeholder="Введите текст статьи..." />
        <div style={styles.grid2}>
          <Select label="Категория" value={categoryId} onChange={setCategoryId} options={categories.map(c => ({ value: c.id, label: c.name }))} />
          <Select label="Статус" value={status} onChange={setStatus} options={[{ value: "draft", label: "Черновик" }, { value: "published", label: "Опубликовать" }]} />
        </div>
        <div style={styles.formGroup}>
          <label style={styles.label}>Теги</label>
          <div style={styles.flexRow}>
            {tags.map(t => (
              <span key={t.id} onClick={() => toggleTag(t.id)} style={{ ...styles.badge, cursor: "pointer", background: selectedTags.includes(t.id) ? "#2E5496" : "#eee", color: selectedTags.includes(t.id) ? "white" : "#333", padding: "5px 12px", fontSize: 13 }}>
                {t.name}
              </span>
            ))}
          </div>
        </div>
        <ErrorMsg msg={error} />
        <div style={styles.flexRow}>
          <Btn onClick={handleSave} disabled={loading}>{loading ? "Сохранение..." : isEdit ? "Сохранить" : "Создать"}</Btn>
          <Btn variant="secondary" onClick={() => navigate("articles")}>Отмена</Btn>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// SEARCH PAGE
// ============================================================
function SearchPage({ navigate, params }) {
  const { call } = useAuth();
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState(params?.categoryId ? String(params.categoryId) : "");
  const [tagId, setTagId] = useState("");
  const [results, setResults] = useState(null);
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);

  useEffect(() => {
    call("GET", "/categories").then(setCategories).catch(() => {});
    call("GET", "/tags").then(setTags).catch(() => {});
    if (params?.categoryId) handleSearch();
  }, []);

  const handleSearch = async () => {
    const q = new URLSearchParams();
    if (query) q.set("search", query);
    if (categoryId) q.set("categoryId", categoryId);
    if (tagId) q.set("tagId", tagId);
    const data = await call("GET", `/articles?${q.toString()}`);
    setResults(data.filter(a => a.status === "published"));
  };

  return (
    <div>
      <div style={styles.pageTitle}>Поиск</div>
      <div style={styles.card}>
        <Input label="Поисковый запрос" value={query} onChange={setQuery} placeholder="Введите слово или фразу... (Enter для поиска)" onKeyDown={e => e.key === "Enter" && handleSearch()} />
        <div style={styles.grid2}>
          <Select label="Категория" value={categoryId} onChange={setCategoryId} options={[{ value: "", label: "Все категории" }, ...categories.map(c => ({ value: String(c.id), label: c.name }))]} />
          <Select label="Тег" value={tagId} onChange={setTagId} options={[{ value: "", label: "Все теги" }, ...tags.map(t => ({ value: String(t.id), label: t.name }))]} />
        </div>
        <Btn onClick={handleSearch}>Найти</Btn>
      </div>
      {results !== null && (
        <div>
          <div style={{ ...styles.info, marginBottom: 12 }}>{results.length > 0 ? `Найдено: ${results.length}` : "Ничего не найдено"}</div>
          {results.map(a => (
            <div key={a.id} style={{ ...styles.card, cursor: "pointer" }} onClick={() => navigate("article", { id: a.id })}>
              <div style={{ fontWeight: 600, fontSize: 16 }}>{a.title}</div>
              <div style={styles.info}>{a.categoryName} · {a.authorName} · {a.createdAt}</div>
              <div style={{ marginTop: 8, fontSize: 14, color: "#555" }}>{a.content.slice(0, 120)}...</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================
// FAVORITES PAGE
// ============================================================
function FavoritesPage({ navigate }) {
  const { call } = useAuth();
  const [favs, setFavs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    call("GET", "/favorites").then(setFavs).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const remove = (articleId) => confirmDelete("Убрать из избранного?", async () => {
    await call("DELETE", `/favorites/${articleId}`);
    setFavs(prev => prev.filter(a => a.id !== articleId));
  });

  return (
    <div>
      <div style={styles.pageTitle}>Избранное</div>
      {loading ? <Spinner /> : favs.length === 0 ? <div style={styles.empty}>Избранных статей нет</div> : favs.map(a => (
        <div key={a.id} style={styles.card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ cursor: "pointer" }} onClick={() => navigate("article", { id: a.id })}>
              <div style={{ fontWeight: 600, fontSize: 16 }}>{a.title}</div>
              <div style={styles.info}>{a.categoryName} · {a.createdAt}</div>
            </div>
            <Btn variant="danger" sm onClick={() => remove(a.id)}>Убрать</Btn>
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// ADMIN PAGE
// ============================================================
function AdminPage() {
  const { call, can } = useAuth();
  const [tab, setTab] = useState("users");
  const [users, setUsers] = useState([]);
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [comments, setComments] = useState([]);
  const [newUsername, setNewUsername] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState("viewer");
  const [newCatName, setNewCatName] = useState("");
  const [newTagName, setNewTagName] = useState("");

  useEffect(() => {
    call("GET", "/users").then(setUsers).catch(() => {});
    call("GET", "/articles").then(setArticles).catch(() => {});
    call("GET", "/categories").then(setCategories).catch(() => {});
    call("GET", "/tags").then(setTags).catch(() => {});
    call("GET", "/comments").then(setComments).catch(() => {});
  }, []);

  if (!can("manageUsers")) return <div style={styles.empty}>Нет доступа</div>;

  const tabs = ["users", "articles", "categories", "tags", "comments"];
  const tabLabels = { users: "Пользователи", articles: "Статьи", categories: "Категории", tags: "Теги", comments: "Комментарии" };

  const addUser = async () => {
    if (!newUsername || !newPassword) return;
    const u = await call("POST", "/users", { username: newUsername, email: newEmail, password: newPassword, role: newRole });
    setUsers(prev => [...prev, u]);
    setNewUsername(""); setNewEmail(""); setNewPassword("");
  };

  const toggleUser = async (id) => {
    const res = await call("PATCH", `/users/${id}/toggle`);
    setUsers(prev => prev.map(u => u.id === id ? { ...u, active: res.active } : u));
  };

  const deleteArticle = (a) => confirmDelete(`Удалить статью "${a.title}"?`, async () => {
    await call("DELETE", `/articles/${a.id}`);
    setArticles(prev => prev.filter(x => x.id !== a.id));
  });

  const publishArticle = async (id) => {
    await call("PATCH", `/articles/${id}/publish`);
    setArticles(prev => prev.map(a => a.id === id ? { ...a, status: "published" } : a));
  };

  const addCategory = async () => {
    if (!newCatName.trim()) return;
    const c = await call("POST", "/categories", { name: newCatName });
    setCategories(prev => [...prev, c]); setNewCatName("");
  };

  const deleteCategory = (id) => confirmDelete("Удалить категорию?", async () => {
    await call("DELETE", `/categories/${id}`);
    setCategories(prev => prev.filter(c => c.id !== id));
  });

  const addTag = async () => {
    if (!newTagName.trim()) return;
    const t = await call("POST", "/tags", { name: newTagName });
    setTags(prev => [...prev, t]); setNewTagName("");
  };

  const deleteTag = (id) => confirmDelete("Удалить тег?", async () => {
    await call("DELETE", `/tags/${id}`);
    setTags(prev => prev.filter(t => t.id !== id));
  });

  const deleteComment = (id) => confirmDelete("Удалить комментарий?", async () => {
    await call("DELETE", `/comments/${id}`);
    setComments(prev => prev.filter(c => c.id !== id));
  });

  return (
    <div>
      <div style={styles.pageTitle}>Панель администратора</div>
      <div style={{ ...styles.flexRow, marginBottom: 20, borderBottom: "2px solid #eee", paddingBottom: 8 }}>
        {tabs.map(t => (
          <span key={t} onClick={() => setTab(t)} style={{ cursor: "pointer", padding: "6px 14px", borderRadius: 5, background: tab === t ? "#2E5496" : "transparent", color: tab === t ? "white" : "#333", fontWeight: tab === t ? 600 : 400, fontSize: 14 }}>
            {tabLabels[t]}
          </span>
        ))}
      </div>

      {tab === "users" && (
        <div>
          <div style={styles.card}>
            <div style={styles.sectionTitle}>Добавить пользователя</div>
            <div style={styles.grid2}>
              <Input label="Логин" value={newUsername} onChange={setNewUsername} placeholder="username" />
              <Input label="Email" value={newEmail} onChange={setNewEmail} placeholder="email@example.com" />
              <Input label="Пароль" value={newPassword} onChange={setNewPassword} type="password" placeholder="пароль" />
              <Select label="Роль" value={newRole} onChange={setNewRole} options={[{ value: "viewer", label: "viewer" }, { value: "editor", label: "editor" }, { value: "admin", label: "admin" }]} />
            </div>
            <Btn onClick={addUser}>Добавить</Btn>
          </div>
          <div style={styles.card}>
            <div style={styles.sectionTitle}>Пользователи ({users.length})</div>
            {users.map(u => (
              <div key={u.id} style={{ padding: "10px 0", borderBottom: "1px solid #f0f0f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <span style={{ fontWeight: 500 }}>{u.username}</span> <Badge type={u.role}>{u.role}</Badge>
                  <span style={styles.info}> · {u.email}</span>
                  {!u.active && <Badge type="draft"> Заблокирован</Badge>}
                </div>
                <Btn variant={u.active ? "danger" : "success"} sm onClick={() => toggleUser(u.id)}>
                  {u.active ? "Заблокировать" : "Разблокировать"}
                </Btn>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "articles" && (
        <div style={styles.card}>
          <div style={styles.sectionTitle}>Все статьи ({articles.length})</div>
          {articles.length === 0 && <div style={styles.empty}>Статей нет</div>}
          {articles.map(a => (
            <div key={a.id} style={{ padding: "10px 0", borderBottom: "1px solid #f0f0f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <span style={{ fontWeight: 500 }}>{a.title}</span> <Badge type={a.status}>{a.status === "published" ? "Опубл." : "Черновик"}</Badge>
                <span style={styles.info}> · {a.authorName}</span>
              </div>
              <div style={styles.flexRow}>
                {a.status === "draft" && <Btn variant="success" sm onClick={() => publishArticle(a.id)}>Опубл.</Btn>}
                <Btn variant="danger" sm onClick={() => deleteArticle(a)}>Удалить</Btn>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "categories" && (
        <div>
          <div style={styles.card}>
            <div style={styles.sectionTitle}>Добавить категорию</div>
            <div style={styles.flexRow}>
              <input style={{ ...styles.input, flex: 1 }} value={newCatName} onChange={e => setNewCatName(e.target.value)} onKeyDown={e => e.key === "Enter" && addCategory()} placeholder="Название категории" />
              <Btn onClick={addCategory}>Добавить</Btn>
            </div>
          </div>
          <div style={styles.card}>
            <div style={styles.sectionTitle}>Категории ({categories.length})</div>
            {categories.map(c => (
              <div key={c.id} style={{ padding: "8px 0", borderBottom: "1px solid #f0f0f0", display: "flex", justifyContent: "space-between" }}>
                <span>{c.name}</span>
                <Btn variant="danger" sm onClick={() => deleteCategory(c.id)}>Удалить</Btn>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "tags" && (
        <div>
          <div style={styles.card}>
            <div style={styles.sectionTitle}>Добавить тег</div>
            <div style={styles.flexRow}>
              <input style={{ ...styles.input, flex: 1 }} value={newTagName} onChange={e => setNewTagName(e.target.value)} onKeyDown={e => e.key === "Enter" && addTag()} placeholder="Название тега" />
              <Btn onClick={addTag}>Добавить</Btn>
            </div>
          </div>
          <div style={styles.card}>
            <div style={styles.sectionTitle}>Теги ({tags.length})</div>
            <div style={styles.flexRow}>
              {tags.map(t => (
                <span key={t.id} style={{ ...styles.badge, background: "#e3f2fd", color: "#1565c0", padding: "5px 12px", fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}>
                  {t.name}
                  <span style={{ cursor: "pointer", color: "#d32f2f", fontWeight: 700 }} onClick={() => deleteTag(t.id)}>×</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "comments" && (
        <div style={styles.card}>
          <div style={styles.sectionTitle}>Все комментарии ({comments.length})</div>
          {comments.length === 0 && <div style={styles.empty}>Комментариев нет</div>}
          {comments.map(c => (
            <div key={c.id} style={{ padding: "10px 0", borderBottom: "1px solid #f0f0f0", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <span style={{ fontWeight: 500 }}>{c.authorName}</span>
                <span style={styles.info}> · {c.createdAt}</span>
                <div style={{ fontSize: 14, marginTop: 4 }}>{c.content}</div>
              </div>
              <Btn variant="danger" sm onClick={() => deleteComment(c.id)}>Удалить</Btn>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================
// APP ROOT
// ============================================================
export default function App() {
  const { route, navigate } = useRouter();
  return (
    <AuthProvider>
      <AppInner route={route} navigate={navigate} />
    </AuthProvider>
  );
}

function AppInner({ route, navigate }) {
  const { currentUser, loading } = useAuth();

  if (loading) return <div style={styles.spinner}>Загрузка...</div>;
  if (!currentUser) return <LoginPage />;

  const renderPage = () => {
    switch (route.page) {
      case "home": return <HomePage navigate={navigate} />;
      case "articles": return <ArticlesPage navigate={navigate} />;
      case "article": return <ArticleViewPage navigate={navigate} params={route.params} />;
      case "article-new": return <ArticleFormPage navigate={navigate} params={{}} />;
      case "article-edit": return <ArticleFormPage navigate={navigate} params={route.params} />;
      case "search": return <SearchPage navigate={navigate} params={route.params} />;
      case "favorites": return <FavoritesPage navigate={navigate} />;
      case "admin": return <AdminPage />;
      default: return <NotFoundPage navigate={navigate} />;
    }
  };

  return (
    <div style={styles.app}>
      <Navbar navigate={navigate} currentPage={route.page} />
      <div style={styles.main}>{renderPage()}</div>
    </div>
  );
}

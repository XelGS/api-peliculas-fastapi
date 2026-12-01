// Frontend sencillo (HTML/CSS/JavaScript) que consume la API de películas con JWT.

const $ = (selector) => document.querySelector(selector);

const state = {
  token: sessionStorage.getItem('token'),
  editingId: null,
};

/* ---------- Utilidades ---------- */

function apiBase() {
  return ($('#apiUrl').value.trim() || window.API_URL).replace(/\/+$/, '');
}

function showMessage(text, type = 'info') {
  const box = $('#message');
  box.textContent = text;
  box.className = `message ${type}`;
  box.hidden = false;
}

function clearMessage() {
  $('#message').hidden = true;
}

// Convierte los errores 422 de FastAPI/Pydantic en un texto legible
function formatError(data, fallback) {
  if (data && Array.isArray(data.detail)) {
    return data.detail
      .map((e) => `${(e.loc || []).slice(1).join('.') || 'dato'}: ${e.msg}`)
      .join(' | ');
  }
  if (data && typeof data.detail === 'string') return data.detail;
  if (data && data.message) return data.message;
  return fallback;
}

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.token) headers['Authorization'] = `Bearer ${state.token}`;

  let res;
  try {
    res = await fetch(apiBase() + path, { ...options, headers });
  } catch (err) {
    showMessage('No se pudo conectar con la API. Revisa la URL y que el servidor esté activo.', 'error');
    throw err;
  }

  let data = null;
  try { data = await res.json(); } catch (e) { /* respuesta sin cuerpo */ }

  if (res.status === 401 || res.status === 403) {
    logout('La sesión no es válida o expiró. Inicia sesión de nuevo.');
    throw new Error('No autorizado');
  }
  return { res, data };
}

/* ---------- Sesión ---------- */

function renderSession() {
  const logged = Boolean(state.token);
  $('#loginView').hidden = logged;
  $('#appView').hidden = !logged;
  $('#tokenPreview').textContent = logged ? state.token : '';
}

function logout(message) {
  state.token = null;
  sessionStorage.removeItem('token');
  renderSession();
  if (message) showMessage(message, 'info');
}

async function login(event) {
  event.preventDefault();
  clearMessage();
  const body = JSON.stringify({ email: $('#email').value.trim(), password: $('#password').value });

  let res;
  let data = null;
  try {
    res = await fetch(apiBase() + '/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    data = await res.json();
  } catch (err) {
    showMessage('No se pudo conectar con la API. Revisa la URL y que el servidor esté activo.', 'error');
    return;
  }

  // La API devuelve el token como texto JSON; si las credenciales son incorrectas devuelve null
  if (res.ok && typeof data === 'string' && data.length > 0) {
    state.token = data;
    sessionStorage.setItem('token', data);
    $('#password').value = '';
    renderSession();
    showMessage('Inicio de sesión correcto. Token JWT recibido.', 'ok');
    loadMovies();
  } else {
    showMessage('Correo o contraseña incorrectos.', 'error');
  }
}

/* ---------- CRUD ---------- */

function renderMovies(movies) {
  const body = $('#moviesBody');
  body.replaceChildren();
  $('#emptyMsg').hidden = movies.length > 0;

  movies.forEach((m) => {
    const tr = document.createElement('tr');
    [m.id, m.title, m.overview, m.year, m.rating, m.category].forEach((value, i) => {
      const td = document.createElement('td');
      td.textContent = value;
      if (i === 0 || i === 3 || i === 4) td.className = 'num';
      tr.appendChild(td);
    });

    const actions = document.createElement('td');
    actions.className = 'actions-cell';
    const edit = document.createElement('button');
    edit.className = 'btn small';
    edit.textContent = 'Editar';
    edit.addEventListener('click', () => startEdit(m));
    const del = document.createElement('button');
    del.className = 'btn small danger';
    del.textContent = 'Eliminar';
    del.addEventListener('click', () => removeMovie(m));
    actions.append(edit, del);
    tr.appendChild(actions);

    body.appendChild(tr);
  });
}

async function loadMovies() {
  const { res, data } = await request('/movies');
  if (res.ok && Array.isArray(data)) {
    renderMovies(data);
  } else {
    showMessage(formatError(data, 'No se pudieron cargar las películas.'), 'error');
  }
}

async function searchMovie() {
  const id = $('#searchId').value;
  if (!id) return showMessage('Escribe un id para buscar.', 'info');
  const { res, data } = await request(`/movies/${id}`);
  if (res.ok && data && data.id !== undefined) {
    renderMovies([data]);
    showMessage(`Película con id ${id} encontrada.`, 'ok');
  } else {
    renderMovies([]);
    showMessage(formatError(data, `No existe una película con id ${id}.`), 'error');
  }
}

function formValues() {
  return {
    title: $('#title').value.trim(),
    overview: $('#overview').value.trim(),
    year: parseInt($('#year').value, 10),
    rating: parseFloat($('#rating').value),
    category: $('#category').value.trim(),
  };
}

async function saveMovie(event) {
  event.preventDefault();
  clearMessage();
  const editing = state.editingId !== null;
  const path = editing ? `/movies/${state.editingId}` : '/movies';
  const { res, data } = await request(path, {
    method: editing ? 'PUT' : 'POST',
    body: JSON.stringify(formValues()),
  });

  if (res.ok) {
    showMessage(data && data.message ? data.message : 'Película guardada.', 'ok');
    resetForm();
    loadMovies();
  } else {
    showMessage(formatError(data, 'No se pudo guardar la película.'), 'error');
  }
}

function startEdit(movie) {
  state.editingId = movie.id;
  $('#title').value = movie.title;
  $('#overview').value = movie.overview;
  $('#year').value = movie.year;
  $('#rating').value = movie.rating;
  $('#category').value = movie.category;
  $('#formTitle').textContent = `Editar película (id ${movie.id})`;
  $('#saveBtn').textContent = 'Guardar cambios';
  $('#cancelBtn').hidden = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetForm() {
  state.editingId = null;
  $('#movieForm').reset();
  $('#formTitle').textContent = 'Agregar película';
  $('#saveBtn').textContent = 'Guardar película';
  $('#cancelBtn').hidden = true;
}

async function removeMovie(movie) {
  if (!confirm(`¿Eliminar la película "${movie.title}"?`)) return;
  clearMessage();
  const { res, data } = await request(`/movies/${movie.id}`, { method: 'DELETE' });
  if (res.ok) {
    showMessage(data && data.message ? data.message : 'Película eliminada.', 'ok');
    if (state.editingId === movie.id) resetForm();
    loadMovies();
  } else {
    showMessage(formatError(data, 'No se pudo eliminar la película.'), 'error');
  }
}

/* ---------- Inicio ---------- */

function init() {
  $('#apiUrl').value = localStorage.getItem('apiUrl') || window.API_URL;
  $('#apiUrl').addEventListener('change', () => {
    localStorage.setItem('apiUrl', $('#apiUrl').value.trim());
  });

  $('#loginForm').addEventListener('submit', login);
  $('#logoutBtn').addEventListener('click', () => { resetForm(); logout('Sesión cerrada.'); });
  $('#movieForm').addEventListener('submit', saveMovie);
  $('#cancelBtn').addEventListener('click', resetForm);
  $('#reloadBtn').addEventListener('click', () => { clearMessage(); loadMovies(); });
  $('#searchBtn').addEventListener('click', searchMovie);

  renderSession();
  if (state.token) loadMovies();
}

document.addEventListener('DOMContentLoaded', init);

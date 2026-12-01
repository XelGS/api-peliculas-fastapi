# API de películas con FastAPI

API REST para gestionar un catálogo de películas, desarrollada con **FastAPI**, **Pydantic**, **JWT** y
**SQLAlchemy (SQLite)**, más un frontend sencillo en HTML/CSS/JavaScript que la consume.

## Estructura

```
├── main.py            # API: rutas CRUD, validaciones, JWT y CORS
├── user_jwt.py        # createToken() y validateToken()
├── bd/database.py     # conexión SQLAlchemy (SQLite)
├── models/movie.py    # modelo ORM de la tabla movies
├── frontend/          # interfaz web (login + CRUD)
├── requirements.txt   # dependencias
└── render.yaml        # configuración de despliegue en Render
```

## Endpoints

| Método | Ruta | Descripción | Requiere token |
|---|---|---|---|
| POST | `/login` | Devuelve el token JWT | No |
| GET | `/movies` | Lista las películas | Sí |
| GET | `/movies/{id}` | Consulta una película | Sí |
| POST | `/movies` | Crea una película | Sí |
| PUT | `/movies/{id}` | Modifica una película | Sí |
| DELETE | `/movies/{id}` | Elimina una película | Sí |

La documentación interactiva está en `/docs`.

## Ejecutar en local

```bash
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 4000
```

Después abre `http://127.0.0.1:4000/docs`.

## API en línea

- API: https://api-peliculas-fastapi.onrender.com
- Documentación: https://api-peliculas-fastapi.onrender.com/docs

## Frontend

Abre `frontend/index.html` en el navegador. Por defecto usa la URL definida en `frontend/config.js` (la API en
Render); también se puede cambiar desde el campo «URL de la API» de la página.

## Despliegue

Se despliega en Render como *Web Service* con:

- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`

> La base de datos SQLite se crea al iniciar la API. En el plan gratuito de Render el disco es temporal, por lo que
> los datos se reinician cuando el servicio se vuelve a desplegar o se reinicia.

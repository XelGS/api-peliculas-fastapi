import os
from sqlalchemy import create_engine
from sqlalchemy.orm.session import sessionmaker
from sqlalchemy.orm import declarative_base

sqliteName = 'movies.sqlite'
base_dir = os.path.dirname(os.path.realpath(__file__))

# En la nube se usa la variable de entorno DATABASE_URL (PostgreSQL); en local, SQLite
databaseUrl = os.getenv('DATABASE_URL', '').strip()

if databaseUrl:
    # SQLAlchemy necesita indicar el controlador: postgresql+psycopg://
    for prefix in ('postgresql://', 'postgres://'):
        if databaseUrl.startswith(prefix):
            databaseUrl = 'postgresql+psycopg://' + databaseUrl[len(prefix):]
else:
    databaseUrl = f"sqlite:///{os.path.join(base_dir, sqliteName)}"

# pool_pre_ping reconecta si la base en la nube cerró la conexión por inactividad
engine = create_engine(databaseUrl, echo=True, pool_pre_ping=True)

Session = sessionmaker(bind=engine)

Base = declarative_base()

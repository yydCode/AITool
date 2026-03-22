ARG PYTHON_BASE_IMAGE=docker.m.daocloud.io/library/python:3.12-slim
FROM ${PYTHON_BASE_IMAGE}

WORKDIR /app

COPY pyproject.toml ./
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir .

COPY app ./app
COPY alembic.ini ./alembic.ini
COPY alembic ./alembic
COPY scripts ./scripts

EXPOSE 8000

RUN chmod +x ./scripts/start-with-migrate.sh

CMD ["./scripts/start-with-migrate.sh", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

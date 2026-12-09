FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
# pyswisseph compiles C and C++ code; keep the toolchain so its runtime libs stay present
RUN apt-get update && apt-get install -y --no-install-recommends build-essential \
 && pip install --no-cache-dir -r requirements.txt \
 && rm -rf /var/lib/apt/lists/*
COPY app ./app
COPY tests ./tests
RUN python -m pytest -q
ENV PORT=8000
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]

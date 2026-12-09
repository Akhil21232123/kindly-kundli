FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
# pyswisseph compiles C code: install a compiler, build, then remove it to keep the image small
RUN apt-get update && apt-get install -y --no-install-recommends gcc libc6-dev \
 && pip install --no-cache-dir -r requirements.txt \
 && apt-get purge -y gcc libc6-dev && apt-get autoremove -y && rm -rf /var/lib/apt/lists/*
COPY app ./app
COPY tests ./tests
RUN python -m pytest -q
ENV PORT=8000
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from starlette.middleware.sessions import SessionMiddleware

from app.core.config import settings
from app.core.database import engine
from app.routers import auth, chat, users


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup / shutdown lifecycle."""
    yield
    await engine.dispose()


app = FastAPI(
    title=settings.APP_NAME,
    debug=settings.DEBUG,
    lifespan=lifespan,
)

# ── Middleware ────────────────────────────────────────────────
# SessionMiddleware is required by authlib for OAuth state storage
app.add_middleware(SessionMiddleware, secret_key=settings.JWT_SECRET_KEY)

# ── Static files ─────────────────────────────────────────────
app.mount("/static", StaticFiles(directory="static"), name="static")

# ── Routers ───────────────────────────────────────────────────
app.include_router(auth.router)
app.include_router(chat.router)
app.include_router(users.router)


# ── Health check ──────────────────────────────────────────────
@app.get("/health", tags=["health"])
async def health():
    return {"status": "ok"}


# ── Root → Landing page ──────────────────────────────────────
@app.get("/", include_in_schema=False)
async def root():
    from starlette.responses import FileResponse
    return FileResponse("static/index.html")


@app.get("/chat.html", include_in_schema=False)
async def chat_page():
    from starlette.responses import FileResponse
    return FileResponse("static/chat.html")

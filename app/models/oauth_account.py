import uuid

from sqlalchemy import ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class OAuthAccount(Base):
    __tablename__ = "oauth_accounts"
    __table_args__ = (
        UniqueConstraint("provider", "provider_user_id", name="uq_provider_user"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    provider: Mapped[str] = mapped_column(String(50))  # "google", "github", etc.
    provider_user_id: Mapped[str] = mapped_column(String(255))  # sub / id from provider
    provider_email: Mapped[str] = mapped_column(String(320))

    # Relationships
    user: Mapped["User"] = relationship(back_populates="oauth_accounts")


from app.models.user import User  # noqa: E402, F401

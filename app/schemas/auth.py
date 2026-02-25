import datetime
import uuid

from pydantic import BaseModel


class UserProfile(BaseModel):
    id: uuid.UUID
    email: str
    username: str
    is_active: bool
    created_at: datetime.datetime

    model_config = {"from_attributes": True}

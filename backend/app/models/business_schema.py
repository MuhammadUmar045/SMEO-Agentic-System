from pydantic import BaseModel


class BusinessRegisterSchema(BaseModel):
    name: str
    industry: str | None = None
    country: str | None = None

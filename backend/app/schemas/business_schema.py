from pydantic import BaseModel, EmailStr


class BusinessRegisterSchema(BaseModel):
    business_name: str
    business_type: str
    business_address: str
    city: str
    phone_number: str
    email: EmailStr
    inventory_type: str
    industry: str | None = None
    country: str | None = None
    number_of_employees: int | None = None


class BusinessUpdateSchema(BaseModel):
    business_name: str | None = None
    business_type: str | None = None
    business_address: str | None = None
    city: str | None = None
    phone_number: str | None = None
    email: EmailStr | None = None
    inventory_type: str | None = None
    industry: str | None = None
    country: str | None = None
    number_of_employees: int | None = None
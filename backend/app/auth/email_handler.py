import secrets
import smtplib
from email.message import EmailMessage

from app.config import BACKEND_URL, EMAIL_PASS, EMAIL_USER

def generate_verification_token() -> str:
    return secrets.token_urlsafe(32)

def send_verification_email(email: str, token: str) -> None:
    msg = EmailMessage()
    msg["Subject"] = "Verify your account"
    msg["From"] = EMAIL_USER
    msg["To"] = email

    link = f"{BACKEND_URL}/auth/verify?token={token}"
    msg.set_content(f"Click this link to verify your account:\n{link}")

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
        server.login(EMAIL_USER, EMAIL_PASS)
        server.send_message(msg)

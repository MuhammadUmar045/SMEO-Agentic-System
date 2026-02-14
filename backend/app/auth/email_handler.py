import secrets
import smtplib
import os
from email.message import EmailMessage
from app.config import EMAIL_USER, EMAIL_PASS

def generate_verification_token():
    return secrets.token_urlsafe(32)

def send_verification_email(email, token):
    msg = EmailMessage()
    msg["Subject"] = "Verify your account"
    msg["From"] = EMAIL_USER
    msg["To"] = email

    backend = os.getenv("BACKEND_URL", "http://localhost:8000")
    link = f"{backend}/auth/verify?token={token}"
    msg.set_content(f"Click this link to verify your account:\n{link}")

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
        server.login(EMAIL_USER, EMAIL_PASS)
        server.send_message(msg)

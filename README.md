# Agentic AI System for Automated SME Operations (AI COO)

## Abstract
[cite_start]This project proposes an AI Chief Operating Officer (AI COO) leveraging Generative AI, LLMs, and multi-agent architectures to assist SMEs in managing daily operations such as inventory control, financial analysis, and customer communication. [cite: 53]

## Team Members
* [cite_start]**Muhammad Umar Farooq** (CIIT/SP23-BCS-045/VHR) [cite: 8]
* [cite_start]**Taaha Shahzad** (CIIT/SP23-BCS-061/VHR) [cite: 9]

## Supervisor
* **Mr. [cite_start]Muhammad Abdullah** 

## Tech Stack
* **Frontend:** React.js 
* [cite_start]**Backend:** FastAPI 
* [cite_start]**AI/LLM:** LangChain, LangGraph, GPT-4o 
* **Database:** PostgreSQL, ChromaDB 

## Running the backend

From the `backend/` folder:

1. Create + activate a virtual environment (recommended)
	- Windows (PowerShell):
		- `python -m venv .venv`
		- `.\.venv\Scripts\Activate.ps1`
	- Windows (cmd):
		- `python -m venv .venv`
		- `.\.venv\Scripts\activate.bat`

	Tip (Windows): confirm you're using the backend venv:
	- PowerShell: `Get-Command python; Get-Command uvicorn`
	- cmd: `where python` and `where uvicorn`
	If these point somewhere else, re-activate `backend/.venv`.

2. Install deps into that environment:
	- `python -m pip install -r requirements.txt`

3. Start API (either works):
	- `uvicorn main:app --reload`
	- `uvicorn app.main:app --reload`

Optional (RBAC testing): set `ADMIN_EMAILS` (comma-separated) in `backend/.env` to grant admin access to those accounts.

## Modules
1.  **Planner Agent:** Task orchestration [cite: 97]
2.  **Finance Agent:** Profit/Loss & Forecasting [cite: 99]
3.  **Inventory Agent:** Stock monitoring & reorder alerts [cite: 101]
4.  **Communication Agent:** Customer engagement [cite: 103]

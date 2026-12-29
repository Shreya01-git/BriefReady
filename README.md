# BriefReady

**BriefReady** is an AI-powered SaaS web application that converts vague and incomplete client project requests into clear, structured, evidence-based project briefs.

## Features

- **Dashboard**: Total analyses count, average completeness score, recent analyses list, and quick workspace navigation.
- **Project Request Input**: Enter project name, select category (`Website`, `Mobile App`, `Software`, `Other`), paste raw client requests, or load realistic sample requests.
- **Evidence-Based AI Analysis (Google Gemini)**:
  - Extracts objectives, deliverables, features, functional/technical requirements, deadlines, budget, constraints, and responsibilities.
  - Classifies every requirement as `confirmed`, `unclear`, or `missing`.
  - Attaches exact verbatim supporting quotes from the original request for `confirmed` and `unclear` items.
- **Vague Language Detection**: Flags subjective words (`modern`, `simple`, `user-friendly`, `ASAP`, etc.) with context quotes and clarification reasons.
- **Scope Gap & Risk Detection**: Highlights missing decisions and project risks with `High`, `Medium`, and `Low` priorities.
- **Prioritised Client Questions**: Organised into High, Medium, and Low priority with one-click copy.
- **Editable Project Brief & Export**: Edit any section inline, copy individual sections or the complete brief, and export a formatted PDF.
- **Deliverables Checklist**: Editable checklist distinguishing `Confirmed` deliverables from items `Awaiting Confirmation`, with completion tracking.
- **Completeness Score**: Evaluates presence of core project info and explains missing areas (with an explicit discovery disclaimer).

## Tech Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Lucide React, jsPDF
- **Backend**: Python, FastAPI, Pydantic v2, SQLite, Google GenAI SDK (`google-genai`)

## Project Structure

```text
BriefReady/
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py
│   │   ├── database.py
│   │   ├── schemas.py
│   │   └── services/
│   │       └── gemini_service.py
│   └── tests/
│       └── test_api.py
└── frontend/
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── App.tsx
        ├── components/
        ├── data/
        ├── services/
        ├── test/
        ├── types/
        └── utils/
```

## Setup & Installation

### 1. Configure Environment Variables

Copy `.env.example` to `.env` in the project root and add your Google Gemini API key:

```powershell
Copy-Item .env.example .env
```

Edit `.env`:
```env
GEMINI_API_KEY=your_actual_gemini_api_key
```

### 2. Backend Setup

```powershell
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

### 3. Frontend Setup

```powershell
cd frontend
npm install
cd ..
```

## Running the Application

Start the backend server (from the project root):

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

In a second terminal, start the frontend dev server:

```powershell
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

## Running Tests

Backend tests (pytest):

```powershell
backend\.venv\Scripts\python.exe -m pytest backend\tests -v
```

Frontend tests (Vitest) & production build check:

```powershell
cd frontend
npm test
npm run build
```

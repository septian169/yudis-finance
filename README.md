# 💰 Yudis Finance

**Personal Finance Management Web Application**

Yudis Finance is a personal finance management application designed to help track income, expenses, savings, and financial activities through a web interface and Telegram Bot.

Built as a personal project using React, FastAPI, PostgreSQL, and Telegram Bot API.

---

## ✨ Features

- 📊 **Dashboard** — View financial summaries and overview.
- 💸 **Transaction Management** — Create, view, edit, and delete income and expense transactions.
- 🗂️ **Category Management** — Organize transactions using categories.
- 💰 **Savings Management** — Track savings deposits, withdrawals, and balances.
- 📈 **Financial Reports** — Review financial activities and summaries.
- 💾 **Backup & Restore** — Backup and restore application data.
- 🤖 **Telegram Bot Integration** — Manage transactions and check financial information through Telegram.
- 📱 **Responsive Interface** — Designed for convenient use across devices.

---

## 🖥️ Tech Stack

| Area | Technology |
|---|---|
| Frontend | React, Vite |
| Styling | Tailwind CSS |
| Icons | Lucide React |
| Routing | React Router |
| Backend | Python, FastAPI |
| ORM | SQLAlchemy |
| Validation | Pydantic |
| Database | PostgreSQL |
| Telegram Integration | Telegram Bot API, python-telegram-bot |
| Version Control | Git, GitHub |

---

## 📂 Project Structure

```text
yudis-finance/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── database/
│   │   ├── models/
│   │   ├── schemas/
│   │   └── telegram/
│   ├── tests/
│   └── requirements.txt
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── pages/
│   │   ├── services/
│   │   └── assets/
│   ├── package.json
│   └── vite.config.js
├── docs/
│   ├── API.md
│   ├── DATABASE.md
│   └── SDD.md
├── scripts/
├── .env.example
├── .gitignore
└── README.md
```

---

## 📸 Application Preview



---

## 🚀 Getting Started

### Requirements

- Python
- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the repository

```bash
git clone https://github.com/septian169/yudis-finance.git
cd yudis-finance
```

### 2. Configure environment variables

Create a `backend/.env` file based on `backend/.env.example`.

Configure the following variables:

```env
DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/yudis_finance
TELEGRAM_BOT_TOKEN=YOUR_TELEGRAM_BOT_TOKEN
TELEGRAM_ALLOWED_USER_ID=YOUR_TELEGRAM_USER_ID
```

Replace the placeholders with your own configuration.

> Never commit your `.env` file, credentials, or bot tokens.

### 3. Set up the backend

Create a Python virtual environment in the project root:

```bash
python -m venv .venv
```

Activate the environment on Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
cd backend
pip install -r requirements.txt
```

Run the FastAPI development server:

```bash
uvicorn app.main:app --reload
```

Backend URL:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 4. Set up the frontend

Open another terminal in the project root:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

### 5. Run Telegram Bot (Optional)

Open another terminal in the `backend` directory with the Python virtual environment activated:

```bash
python -m app.telegram.bot
```

Make sure Telegram configuration is set in `backend/.env`.

---

## 📚 Documentation

Detailed project documentation is available in the `docs/` directory.

- [API Documentation](docs/API.md)
- [Database Documentation](docs/DATABASE.md)
- [Software Design Document](docs/SDD.md)
- [Documentation Index](docs/README.md)

---

## 🔐 Security

Yudis Finance is designed as a personal finance application.

- Environment variables are used for sensitive configuration.
- Telegram Bot access is restricted using an authorized Telegram User ID.
- Secret credentials must not be committed to GitHub.
- The application should be protected with authentication before public deployment.

---

## 🎯 Project Status

Currently developed as a personal project and portfolio application.

Features include personal financial tracking, transaction and category management, savings management, reports, backup and restore, and Telegram Bot integration.

---

## 👨‍💻 Author

**Septian**

GitHub: [@septian169](https://github.com/septian169)

---

⭐ If you find this project interesting, feel free to explore the repository.

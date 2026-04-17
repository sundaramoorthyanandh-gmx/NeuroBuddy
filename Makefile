.PHONY: setup infra infra-stop dev-ui dev-api dev-parser logs clean help

# ── Colors ───────────────────────────────────────────────────────────────────
CYAN  := \033[36m
RESET := \033[0m

setup: ## Install all dependencies and set up Python venv
	@echo "$(CYAN)▶ Installing Node dependencies...$(RESET)"
	npm install
	@echo "$(CYAN)▶ Setting up Python virtual environment...$(RESET)"
	cd apps/python-parser && python -m venv venv && \
		. venv/bin/activate && \
		pip install -r requirements.txt
	@echo "$(CYAN)▶ Copying .env.example → .env (if not exists)...$(RESET)"
	@[ -f .env ] || cp .env.example .env
	@echo "✅ Setup complete! Edit .env and then run: make infra"

infra: ## Start infrastructure (Qdrant, Redis, Postgres)
	@echo "$(CYAN)▶ Starting infrastructure...$(RESET)"
	docker-compose up -d
	@echo "✅ Infrastructure running. Ports: Qdrant:6333, Redis:6379, Postgres:5432"

infra-stop: ## Stop infrastructure
	docker-compose down

dev-ui: ## Start UI dev server (Vite + React, port 5173)
	npm run dev --workspace=apps/ui-web

dev-api: ## Start API Core dev server (Express, port 3001)
	npm run dev --workspace=apps/api-core

dev-parser: ## Start Python parser (FastAPI, port 8000)
	cd apps/python-parser && . venv/bin/activate && \
		uvicorn main:app --port 8000 --reload

dev: ## Print dev instructions (run services in separate terminals)
	@echo ""
	@echo "$(CYAN)Run each in a separate terminal:$(RESET)"
	@echo "  Terminal 1 (infra):   make infra"
	@echo "  Terminal 2 (parser):  make dev-parser"
	@echo "  Terminal 3 (api):     make dev-api"
	@echo "  Terminal 4 (ui):      make dev-ui"
	@echo ""

logs: ## Stream infrastructure logs
	docker-compose logs -f

clean: ## Stop infra and remove data volumes
	docker-compose down -v
	rm -rf data/

help: ## Show available commands
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "$(CYAN)%-18s$(RESET) %s\n", $$1, $$2}'

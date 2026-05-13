# Temporary Chat MVP

Servico de chat temporario por rota com:

- Backend: Node.js + Express + Socket.IO + Redis
- Frontend: React + Vite + Socket.IO Client
- Infra local: Docker Compose

## Como rodar

1. Entre na pasta do projeto:

```bash
cd temporary-chat
```

2. Suba tudo (build + start):

```bash
docker compose up --build
```

3. Nas proximas execucoes, se voce nao mudou Dockerfile ou dependencias:

```bash
docker compose up
```

4. Se voce mudou Dockerfile ou dependencias:

```bash
docker compose up --build
```

5. (Opcional) Buildar apenas um servico para diagnostico:

```bash
docker compose build backend
docker compose up
```

6. Acesse:

- Frontend: http://localhost:5173
- Backend health: http://localhost:3000/health

## Troubleshooting (WSL)

- Se aparecer `npm error ENETUNREACH` durante o build, geralmente e instabilidade de rede entre WSL/Docker e o registry npm.
- Tente novamente sem `--no-cache` (evite rebuild completo desnecessario).
- Se continuar lento/falhando em `/mnt/c/...`, mover o projeto para o filesystem Linux (ex.: `~/projects`) costuma melhorar bastante.

## Endpoints principais

- `POST /api/rooms`
- `GET /api/rooms/:slug/status`
- `POST /api/rooms/:slug/join`
- `GET /api/rooms/:slug/messages` (Bearer `sessionId`)

## Eventos Socket.IO

Cliente envia:

- `join_room`
- `send_message`
- `leave_room`

Servidor envia:

- `room_joined`
- `new_message`
- `user_joined`
- `user_left`
- `online_users_updated`
- `room_expired`
- `error`

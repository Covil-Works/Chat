# Serviço de chat temporário por rota

## 1. Ideia central

O sistema será um serviço de chat temporário em Node.js, onde cada sala é acessada diretamente pela URL.

Exemplo:

```txt
chat.com/ilha
chat.com/festa
chat.com/trabalho
```

Cada parte depois da barra representa uma sala.

A home será:

```txt
chat.com
```

Na home, o usuário poderá criar uma nova sala.

---

# 2. Explicação rápida: `sessionStorage` vs `localStorage`

Como o usuário não vai ter conta nem login, precisamos guardar uma identificação temporária no navegador.

## `localStorage`

O `localStorage` fica salvo mesmo depois que a pessoa fecha o navegador.

Exemplo:

```txt
Usuário entrou como "David"
Fechou o navegador
Abriu amanhã
Ainda pode existir informação salva
```

Ele é mais permanente.

## `sessionStorage`

O `sessionStorage` dura só enquanto aquela aba/sessão estiver aberta.

Exemplo:

```txt
Usuário entrou como "David"
Atualizou a página
Continua como David

Fechou a aba
Perdeu a sessão
```

Para esse projeto, o melhor é `sessionStorage`, porque combina com a ideia de chat temporário.

Então o fluxo seria:

```txt
Usuário entra na sala
Escolhe o nome
Backend gera um sessionId
Frontend salva esse sessionId no sessionStorage
Enquanto a aba existir, ele continua sendo o mesmo participante
```

---

# 3. Stack definida para o MVP

## Backend

```txt
Node.js
Express
Socket.IO
Redis
```

## Frontend

```txt
React
Vite
Socket.IO Client
```

## Infraestrutura local

```txt
Docker
Docker Compose
```

## Banco/estado temporário

```txt
Redis
```

Aqui o Redis vai funcionar como um banco temporário em memória.

Ele vai guardar:

```txt
salas ativas
mensagens temporárias
usuários conectados
sessões temporárias
controle de expiração
```

No MVP, não vamos usar PostgreSQL ainda, porque as mensagens devem sumir de verdade quando a sala expirar.

---

# 4. O que é o Redis nesse projeto

O Redis é um banco muito usado para dados temporários e rápidos.

Nesse projeto, ele serve para guardar coisas que não precisam durar para sempre:

```txt
sala /ilha existe?
sala /ilha tem senha?
quem está online?
quais foram as últimas mensagens?
quando foi a última mensagem?
quando a sala ficou vazia?
```

Quando a sala morrer, tudo relacionado a ela é apagado.

Isso combina melhor com a proposta do projeto do que salvar tudo em banco relacional permanente.

---

# 5. Regras da sala

## Criação da sala

Na home, o usuário cria uma sala informando:

```txt
nome da sala
senha opcional
limite de usuários
```

O limite padrão será:

```txt
10 usuários
```

O limite máximo inicial também será:

```txt
10 usuários
```

Ou seja, no MVP o usuário pode até ver o campo de limite, mas não pode passar de 10.

---

## Nome da sala

O nome da sala será usado na URL.

Exemplo:

```txt
Ilha da Galera
```

vira:

```txt
/ilha-da-galera
```

Regras:

```txt
mínimo: 3 caracteres
máximo: 20 caracteres
permitido: letras, números e hífen
converter para minúsculo
remover acentos
trocar espaços por hífen
remover caracteres inválidos
remover hífens duplicados
bloquear nomes reservados
```

Exemplos:

```txt
"Ilha"            -> /ilha
"Ilha da Galera"  -> /ilha-da-galera
"Reunião 123"     -> /reuniao-123
"área teste"      -> /area-teste
```

Nomes bloqueados:

```txt
/api
/admin
/login
/register
/socket.io
/assets
/static
/uploads
/health
```

---

# 6. Quando acessar uma sala

## Caso a sala exista

Exemplo:

```txt
chat.com/ilha
```

Se a sala existir e não tiver senha:

```txt
abre a tela para escolher nome
usuário escolhe o nome
entra no chat
```

Se a sala existir e tiver senha:

```txt
abre tela de senha
usuário digita a senha
se estiver correta, escolhe o nome
entra no chat
```

Ou também pode ser uma tela única:

```txt
nome
senha, se necessário
botão entrar
```

---

## Caso a sala não exista

Não deve aparecer uma tela feia de erro 404 para o usuário.

Deve aparecer uma tela amigável dizendo:

```txt
Essa sala não existe ou não há nenhuma sala ativa com esse nome.
```

E um botão:

```txt
Criar uma nova sala
```

Ao clicar, o usuário volta para:

```txt
/
```

Na home ele cria uma nova sala.

---

# 7. Senha da sala

A senha é opcional.

Se a sala tiver senha, a senha protege tudo.

O usuário só pode:

```txt
ver mensagens
enviar mensagens
ver usuários online
entrar no socket da sala
```

depois de validar a senha.

A senha nunca será salva pura.

O backend deve salvar apenas o hash:

```txt
passwordHash
```

Biblioteca recomendada:

```txt
bcrypt
```

No MVP:

```txt
não altera senha
não recupera senha
não existe dono da sala
não existe admin da sala
```

---

# 8. Usuário sem conta

Não existe cadastro.

Não existe login.

Ao entrar na sala, o usuário informa apenas um nome.

Exemplo:

```txt
David
```

O backend cria uma sessão temporária:

```json
{
  "sessionId": "uuid",
  "roomSlug": "ilha",
  "displayName": "David",
  "joinedAt": "2026-05-10T22:00:00Z",
  "lastSeen": "2026-05-10T22:00:00Z"
}
```

O frontend salva o `sessionId` no `sessionStorage`.

Se o usuário atualizar a página, ele continua com a mesma sessão enquanto ela ainda existir.

---

# 9. Nome repetido

Pode ter nome repetido.

Exemplo:

```txt
David
David
David
```

Internamente, cada um tem um `sessionId` diferente.

Na interface pode aparecer o mesmo nome mesmo.

Para o MVP, não precisa diferenciar visualmente com `David (2)`.

---

# 10. Mensagens

No MVP, o chat terá apenas texto.

Sem imagem.

Sem arquivo.

Sem áudio.

Formato de uma mensagem:

```json
{
  "id": "uuid",
  "roomSlug": "ilha",
  "senderSessionId": "uuid",
  "senderName": "David",
  "type": "text",
  "content": "fala aí",
  "createdAt": "2026-05-10T22:00:00Z"
}
```

A mensagem deve ter limite de tamanho.

Sugestão:

```txt
mínimo: 1 caractere
máximo: 1000 caracteres
```

---

# 11. Histórico da sala

Quando um novo usuário entra, ele deve ver o histórico temporário.

Regra:

```txt
mostrar mensagens dos últimos 30 minutos
```

Como a sala também pode morrer depois de 30 minutos sem mensagem, isso mantém o comportamento consistente.

---

# 12. Expiração da sala

A sala é temporária.

Existem duas regras principais.

## Regra 1 — sala vazia

Se não tiver ninguém online:

```txt
expira depois de 5 minutos
```

Exemplo:

```txt
20:00 última pessoa saiu
20:05 sala é apagada
```

---

## Regra 2 — sala com pessoas online, mas sem mensagens

Se tiver gente online, mas ninguém mandar mensagem:

```txt
expira depois de 30 minutos sem mensagem
```

Exemplo:

```txt
20:00 última mensagem enviada
20:30 sala é apagada
```

Mesmo que ainda tenha gente conectada, se ninguém interagir por mensagem, a sala morre.

---

## Quando a sala expira

O sistema deve apagar imediatamente:

```txt
dados da sala
mensagens
sessões da sala
usuários online
senha/hash da sala
qualquer estado temporário relacionado
```

Depois disso, quem tentar acessar a rota verá:

```txt
Essa sala não existe ou não há nenhuma sala ativa com esse nome.
```

---

# 13. Usuários online

Dentro da sala deve aparecer uma lista simples de usuários online.

Exemplo:

```txt
Online
David
Polyana
Mateus
```

Essa lista deve atualizar em tempo real quando alguém entra ou sai.

---

# 14. Limite de usuários

Cada sala terá limite de usuários.

No MVP:

```txt
padrão: 10
máximo: 10
```

Se a sala estiver cheia, mostrar:

```txt
Essa sala atingiu o limite de usuários.
```

E impedir a entrada.

---

# 15. Sem dono da sala

No MVP, não existe dono.

Mesmo quem criou a sala não tem poderes especiais.

Então, nesta primeira versão, não existe:

```txt
encerrar sala manualmente
apagar mensagem
expulsar usuário
alterar senha
promover admin
moderação
```

Isso fica para uma versão futura.

---

# 16. Interface visual

A interface deve ser minimalista.

## Home

Tela branca, com um bloco central.

Campos:

```txt
Nome da sala
Senha opcional
Limite de usuários
Botão criar sala
```

Visual:

```txt
fundo branco
conteúdo centralizado
poucos elementos
sem poluição visual
```

---

## Tela de sala inexistente

Mensagem centralizada:

```txt
Essa sala não existe ou não há nenhuma sala ativa com esse nome.
```

Botão:

```txt
Criar uma nova sala
```

Esse botão leva para a home.

---

## Tela de entrada na sala

Se a sala não tiver senha:

```txt
Seu nome
Entrar
```

Se a sala tiver senha:

```txt
Seu nome
Senha da sala
Entrar
```

---

## Tela do chat

Layout minimalista, estilo chat simples.

Mensagens do próprio usuário:

```txt
lado direito
```

Mensagens dos outros usuários:

```txt
lado esquerdo
```

Em cima do balão, mostrar o nome de quem enviou:

```txt
David
[ mensagem aqui ]
```

A tela deve ter:

```txt
lista de mensagens
campo para digitar
botão enviar
lista de usuários online
```

---

# 17. Socket.IO

O Socket.IO será usado para tempo real.

Eventos principais:

## Cliente envia

```txt
join_room
send_message
leave_room
```

## Servidor envia

```txt
room_joined
new_message
user_joined
user_left
online_users_updated
room_expired
error
```

---

# 18. Endpoints HTTP

## Criar sala

```http
POST /api/rooms
```

Body:

```json
{
  "slug": "ilha",
  "password": "123456",
  "maxUsers": 10
}
```

Resposta:

```json
{
  "slug": "ilha",
  "url": "/ilha",
  "requiresPassword": true,
  "maxUsers": 10
}
```

---

## Verificar status da sala

```http
GET /api/rooms/:slug/status
```

Resposta se existir:

```json
{
  "exists": true,
  "slug": "ilha",
  "requiresPassword": true,
  "onlineCount": 3,
  "maxUsers": 10
}
```

Resposta se não existir:

```json
{
  "exists": false
}
```

---

## Entrar na sala

```http
POST /api/rooms/:slug/join
```

Body para sala sem senha:

```json
{
  "displayName": "David"
}
```

Body para sala com senha:

```json
{
  "displayName": "David",
  "password": "123456"
}
```

Resposta:

```json
{
  "sessionId": "uuid",
  "roomSlug": "ilha",
  "displayName": "David"
}
```

---

## Buscar mensagens recentes

```http
GET /api/rooms/:slug/messages
```

Essa rota só deve funcionar se o usuário tiver uma sessão válida.

Pode usar header:

```http
Authorization: Bearer sessionId
```

Resposta:

```json
{
  "messages": []
}
```

---

# 19. Estrutura sugerida do projeto

```txt
temporary-chat/
│
├── docker-compose.yml
├── README.md
│
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── server.js
│       ├── app.js
│       ├── config/
│       │   └── redis.js
│       ├── routes/
│       │   └── rooms.routes.js
│       ├── controllers/
│       │   └── rooms.controller.js
│       ├── services/
│       │   ├── rooms.service.js
│       │   ├── messages.service.js
│       │   ├── sessions.service.js
│       │   └── expiration.service.js
│       ├── sockets/
│       │   └── chat.socket.js
│       ├── utils/
│       │   ├── slugify.js
│       │   └── validators.js
│       └── middlewares/
│           └── sessionAuth.js
│
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── routes/
│       │   ├── Home.jsx
│       │   ├── Room.jsx
│       │   └── RoomNotFound.jsx
│       ├── components/
│       │   ├── ChatWindow.jsx
│       │   ├── MessageBubble.jsx
│       │   ├── OnlineUsers.jsx
│       │   ├── CreateRoomForm.jsx
│       │   └── JoinRoomForm.jsx
│       ├── services/
│       │   ├── api.js
│       │   └── socket.js
│       └── styles/
│           └── global.css
```

---

# 20. Docker

O projeto deve rodar com Docker Compose.

Serviços:

```txt
frontend
backend
redis
```

Exemplo conceitual:

```yaml
services:
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  backend:
    build: ./backend
    ports:
      - "3000:3000"
    environment:
      - REDIS_URL=redis://redis:6379
      - PORT=3000
    depends_on:
      - redis

  frontend:
    build: ./frontend
    ports:
      - "5173:5173"
    environment:
      - VITE_API_URL=http://localhost:3000
      - VITE_SOCKET_URL=http://localhost:3000
    depends_on:
      - backend
```

No MVP, eu não colocaria volume persistente no Redis, porque a proposta é justamente ser temporária.

Se reiniciar o Docker, as salas somem.

Isso é aceitável para essa primeira versão.

---

# 21. Fases de implementação para jogar no Codex

## Fase 1 — Docker e estrutura base

Criar:

```txt
docker-compose.yml
backend Node + Express
frontend React + Vite
redis
```

Garantir que:

```txt
frontend abre
backend responde /health
backend conecta no Redis
```

---

## Fase 2 — criação e validação de salas

Implementar:

```txt
POST /api/rooms
GET /api/rooms/:slug/status
normalização do slug
validação de 3 a 20 caracteres
bloqueio de nomes reservados
senha opcional com bcrypt
salvamento da sala no Redis
```

---

## Fase 3 — entrada na sala e sessão temporária

Implementar:

```txt
POST /api/rooms/:slug/join
validação de senha
limite de usuários
criação de sessionId
salvar sessão no Redis
sessionStorage no frontend
```

---

## Fase 4 — chat em tempo real

Implementar:

```txt
Socket.IO no backend
Socket.IO Client no frontend
join_room
send_message
new_message
online_users_updated
```

---

## Fase 5 — histórico temporário

Implementar:

```txt
salvar mensagens no Redis
buscar mensagens dos últimos 30 minutos
mostrar histórico ao entrar
```

---

## Fase 6 — expiração da sala

Implementar regras:

```txt
se sala vazia por 5 minutos, apagar
se sala com usuários online ficar 30 minutos sem mensagem, apagar
ao expirar, avisar clientes conectados
apagar dados da sala no Redis
```

---

## Fase 7 — interface minimalista

Implementar:

```txt
home centralizada
tela de sala inexistente
tela de entrada
chat com balões
minhas mensagens à direita
mensagens dos outros à esquerda
nome acima do balão
lista de usuários online
```

---

# 22. Resumo final do MVP

O MVP será:

```txt
Um serviço de chat temporário por URL, sem conta, com salas criadas pela home, senha opcional, usuários temporários por sessionId, mensagens em tempo real via Socket.IO, estado salvo no Redis, limite de 10 usuários por sala, histórico dos últimos 30 minutos e expiração automática da sala.
```

E não terá ainda:

```txt
imagem
arquivo
áudio
login
conta
dono da sala
moderação
banimento
controle por IP
painel admin
PostgreSQL
histórico permanente
```
# Colocar o Prismatic no ar (VPS)

O sistema roda na VPS do mesmo jeito que no seu computador (Docker), com três coisas a mais:
**HTTPS automático** pelo seu domínio, **senhas fortes geradas na instalação** e **backup todo dia**.

## O que você precisa

1. **Uma VPS com Ubuntu 22.04 ou 24.04**, com pelo menos **2 GB de RAM** e 40 GB de disco
   (Hostinger, Contabo, DigitalOcean, Hetzner, Locaweb... qualquer uma serve).
2. **Um domínio** (ex.: `suaempresa.com.br`), **opcional no começo**: sem ele o sistema abre
   pelo IP, em `http://IP-DA-VPS:8080`, e o domínio é ligado depois com um comando.
3. O **IP da VPS** e o acesso de root (o provedor manda por e-mail ou mostra no painel).

## Passo a passo

### 1. Apontar o domínio para a VPS (pule se ainda não tem domínio)

No painel onde está o DNS do domínio (Registro.br, Cloudflare, Hostinger...), crie um registro:

| Tipo | Nome | Valor |
| --- | --- | --- |
| A | `sistema` | o IP da VPS |

(Se usar Cloudflare, deixe a nuvem **cinza**, "somente DNS", pelo menos na primeira vez.)
Pode levar de alguns minutos a algumas horas para valer.

### 2. Entrar na VPS

- **Hostinger:** no hPanel, abra a VPS e clique em **Terminal do navegador** (já entra como root).
- **Mac:** abra o Terminal e digite `ssh root@IP-DA-VPS`
- **Windows:** abra o PowerShell e digite o mesmo comando.

Digite a senha que o provedor mandou (ela não aparece enquanto você digita, é normal).

### 3. Baixar o sistema e instalar

```bash
apt update && apt install -y git
git clone https://github.com/haroldorebelojr/prismatic.git
cd prismatic
sudo bash deploy/instalar.sh
```

(Se um dia o repositório ficar privado, o `git clone` vai pedir usuário e, como senha, um **token**
criado em GitHub → Settings → Developer settings → Personal access tokens.)

O instalador pergunta o **domínio** (`sistema.suaempresa.com.br`, ou só Enter para usar o IP) e o **e-mail do administrador**,
instala o Docker, liga o firewall, gera as senhas e sobe o sistema.
No fim ele mostra a **senha inicial do administrador: anote**.

### VPS que já tem outro site

O instalador percebe sozinho se as portas 80/443 já estão em uso (Nginx, painel da hospedagem...).
Nesse caso ele **não mexe no outro sistema**: o Prismatic fica só por dentro da VPS (em `127.0.0.1:3100`)
e você liga o domínio no servidor web que já existe, seguindo `deploy/nginx-exemplo.conf`
(ou criando um "reverse proxy" para `http://127.0.0.1:3100` no painel, se houver um).
O firewall também não é ligado nem alterado se estiver desligado.

### 4. Abrir

Acesse o endereço que o instalador mostrou no fim (`https://sistema.suaempresa.com.br`
ou `http://IP-DA-VPS:8080`) e entre com o e-mail e a senha mostrados.

> Pelo IP não tem cadeado (HTTPS): o que você digita vai sem criptografia. Serve para começar,
> mas ligue um domínio assim que puder.

### Ligar o domínio depois

1. Crie o registro A do passo 1 apontando para o IP da VPS e espere valer.
2. Na VPS, na pasta `prismatic`: `sudo bash deploy/ligar-dominio.sh sistema.suaempresa.com.br`

Os dados continuam os mesmos; só muda o endereço (e passa a ter cadeado).

### 5. Ligar a IA e o e-mail (opcional)

Na VPS: `nano .env`, preencha `ANTHROPIC_API_KEY` e, se quiser, as linhas `SMTP_*`
(veja o README), salve (`Ctrl+O`, Enter, `Ctrl+X`) e rode `docker compose up -d`.

---

## Dia a dia

Todos os comandos abaixo são na VPS, dentro da pasta `prismatic`.

| Para... | Comando |
| --- | --- |
| Atualizar para a versão nova | `sudo bash deploy/atualizar.sh` (faz backup antes) |
| Fazer um backup agora | `docker compose exec backup sh /backup.sh agora` |
| Ver os backups | `ls backups` |
| Voltar um backup | `sudo bash deploy/restaurar.sh 2026-12-20_0300` |
| Ver se está tudo rodando | `docker compose ps` |
| Ver o que o sistema está dizendo | `docker compose logs -f app` |
| Reiniciar | `docker compose restart app` |
| Ver ou trocar o endereço | `sudo bash deploy/ligar-dominio.sh --mostrar` |

**Backup:** todo dia às 3h (horário de Brasília) o banco e os anexos são salvos em `backups/`,
guardando os últimos 14 dias (mude `BACKUP_HORA` e `BACKUP_DIAS` no `.env`).
Eles ficam **na própria VPS**: de vez em quando copie para o seu computador, por exemplo no Mac:

```bash
scp -r root@IP-DA-VPS:prismatic/backups ~/Desktop/backups-prismatic
```

## Levar os dados do seu computador para a VPS (opcional)

Só se você já cadastrou coisas reais no sistema local e quer levá-las. Senão, comece limpo na VPS.

1. No computador, com o sistema rodando, na pasta do projeto:
   ```bash
   mkdir -p backups/local
   docker compose exec -T db pg_dump -U prismatic -Fc prismatic > backups/local/banco.dump
   docker compose exec -T app tar -czf - -C /app/uploads . > backups/local/anexos.tar.gz
   ```
2. Copie para a VPS: `scp -r backups/local root@IP-DA-VPS:prismatic/backups/`
3. Na VPS: `sudo bash deploy/restaurar.sh local`

Depois disso o login é o mesmo do seu computador.

## Como está montado

- `docker-compose.yml` (o mesmo do computador) + `docker-compose.prod.yml` (complemento da VPS).
  O `.env` da VPS tem `COMPOSE_FILE=...` para os dois serem usados juntos sem precisar digitar.
- **Caddy** (`deploy/Caddyfile`) recebe nas portas 80/443 e renova o certificado HTTPS sozinho.
- O sistema (porta 3000) e o banco **não** ficam abertos para a internet.
- As **migrações** do banco rodam sozinhas toda vez que o sistema sobe (`docker-entrypoint.sh`).
- Na VPS a simulação vem **desligada** (`SEED_DEMO=false`): começa só com catálogo, configurações e o admin.

# Prismatic

Sistema de gestão para comunicação visual: corte a laser em acrílico, neon LED, letra caixa, placas e adesivos.

**Etapa 1 (pronta):** login, clientes, insumos, modelos de produto, configurações de custo e orçamentos com cálculo automático, impressão e PDF.

Próximas etapas: produção e estoque com baixa automática, compras, financeiro, fiscal (NF-e), logística, RH e agentes de IA.

---

## Como rodar no seu computador (Windows ou Mac)

1. Instale o **Docker Desktop**: https://www.docker.com/products/docker-desktop/ e abra o programa (espere o ícone da baleia ficar verde).
2. Baixe este projeto: no GitHub, clique em **Code → Download ZIP** e descompacte, ou use `git clone`.
3. Abra o terminal **dentro da pasta do projeto**:
   - **Windows:** abra a pasta no Explorador, clique na barra de endereço, digite `powershell` e Enter.
   - **Mac:** clique com o botão direito na pasta → *Novo Terminal na Pasta*.
4. Rode:

   ```bash
   docker compose up --build
   ```

   Na primeira vez demora alguns minutos. Quando aparecer `Ready`, abra **http://localhost:3000**.

5. Entre com **admin@prismatic.local** e senha **admin123**.

Para parar: `Ctrl + C` no terminal (ou `docker compose down`). Os dados ficam guardados entre uma execução e outra.

### Dados de simulação

Na primeira vez o sistema já vem com:

- **88 insumos** (chapas de acrílico de 2 a 10 mm e cores, MDF, ACM, PVC, neon flex 12V/24V/220V em várias cores, fitas e módulos LED, fontes, colas, vinis, tintas, ferragens e embalagens), com **preços estimados** de mercado;
- **8 modelos de produto** (placa de acrílico, peças em MDF, neon em base de acrílico, letra caixa iluminada, letras em acrílico 10 mm, placa de PVC, fachada em ACM e adesivo);
- **8 clientes e 7 orçamentos fictícios** para você testar.

Ajuste os preços dos insumos em **Insumos** e os custos de hora de máquina, mão de obra, perda, margem e impostos em **Configurações**.

### Começar a usar de verdade (zerar a simulação)

Quando estiver tudo certo, com o sistema rodando, abra outro terminal na pasta e rode:

```bash
docker compose exec app npx tsx scripts/reset.ts
```

Digite `APAGAR` para confirmar. Isso apaga clientes, orçamentos (e anexos), parceiros, histórico da IA, fornecedores, pedidos de compra e ordens de produção de teste, zera o estoque e o histórico de movimentos, **mantendo** usuários, configurações, insumos e produtos. Para apagar também insumos e produtos, acrescente `--tudo` no fim do comando. A simulação não volta a ser criada depois disso.

### Trocar a senha do administrador

Antes do primeiro `docker compose up`, crie um arquivo `.env` na pasta com:

```
ADMIN_EMAIL=seu@email.com
ADMIN_PASSWORD=uma-senha-forte
AUTH_SECRET=um-texto-longo-e-aleatorio-com-mais-de-32-caracteres
```

---

## Como o preço é calculado

Para cada item do orçamento:

- **Insumos:** cada modelo de produto diz quanto consome de cada insumo, *por m² da peça*, *por metro linear* (neon, lateral de letra caixa) ou *por unidade* (fonte, plugue).
- **Perda:** percentual sobre os insumos (sobras de chapa).
- **Máquina e mão de obra:** minutos fixos + minutos por m² + minutos por metro linear, vezes o custo da hora.
- **Preço = custo ÷ (1 − (margem + impostos + comissão) ÷ 100)**, para que a margem seja sobre o preço de venda.

No orçamento dá para abrir a composição de cada item e ajustar insumos, tempos e margem à mão. Ao salvar, o servidor recalcula tudo com os custos atuais.

---

## Produção, estoque e compras (etapa 2)

- **Produção:** ao aprovar um orçamento, o sistema cria a ordem de produção (OP) com os itens, as medidas e os insumos. No quadro, a OP passa por Aguardando → Em produção → Acabamento → Pronto → Instalação (só se tiver instalação) → Entregue. Ao entrar em produção, os insumos saem do estoque. Cancelar devolve. A “Ficha para a oficina” imprime o que fazer e o que separar.
- **Estoque:** todo saldo muda por um movimento com histórico (compra, produção, estorno, entrada/saída avulsa, ajuste pela contagem). “Reservado” é o que as OPs ainda não baixaram; “A caminho” é o que foi pedido e não chegou.
- **Compras:** pedido ao fornecedor → marcar como enviado → receber (total ou em parte). Ao receber, o insumo entra no estoque e o custo é atualizado (média ponderada, último preço ou não muda, em Configurações → Geral).
- **Sugestão de compra:** calcula o que falta para as OPs abertas e para voltar ao mínimo, já descontando o que está a caminho, e cria rascunhos de pedido, um por fornecedor.
- **Letra caixa:** no cadastro de cada insumo, marque em que parte da letra ele entra (frente, fundo, lateral, LED, fonte, cabo, cola, tinta). A calculadora só mostra em cada campo os insumos marcados para ele.

## Financeiro, entregas, equipe e fiscal (etapa 3)

- **Financeiro**: orçamento aprovado gera as contas a receber (entrada na aprovação + saldo na entrega; o % da entrada fica em Configurações). Pedido de compra enviado gera a conta a pagar; recebido em parte, ajusta ao que chegou. Despesas como aluguel e energia entram em "Nova despesa", parceladas ou repetidas todo mês. Cada recebimento/pagamento vai para uma conta (caixa ou banco) e pode ser desfeito.
- **Resumo**: saldo das contas, vencidos, fluxo de caixa das próximas 8 semanas e o resultado do mês por categoria.
- **Entregas**: agenda de entregas, instalações, retiradas e visitas, com equipe, veículo, link do Maps (e rota do dia), aviso por WhatsApp e comprovante para assinar. Concluir uma entrega/instalação leva a ordem de produção para "Entregue".
- **Equipe**: custo real da hora (salário + encargos ÷ horas do mês), apontamento de horas por ordem (mostra se passou do orçado) e botão que lança a folha do mês em Contas a pagar.
- **Fiscal**: CPF/CNPJ conferido, CEP e inscrições do cliente, NCM/CFOP ou código de serviço no produto (com sugestão por tipo, a confirmar com o contador), regime tributário da empresa. O orçamento aprovado avisa o que falta para emitir a nota. A emissão em si ainda não está ligada.

## Agentes de IA, parceiros, anexos e e-mail (etapa 4)

- **Ligar a IA**: crie uma chave em [console.anthropic.com](https://console.anthropic.com) (API Keys) e coloque no arquivo `.env` da pasta, ao lado do `docker-compose.yml`: `ANTHROPIC_API_KEY=sua-chave`. Depois `docker compose up -d`. A chave fica só no servidor, nunca no banco. Em Configurações → Agentes de IA você escolhe o modelo, o limite de gasto por mês (US$) e vê o custo de cada uso.
- **Assistente**: pergunte em português ("quem está devendo?", "o que instalo amanhã?"). Só consulta, não altera nada.
- **Orçamento com IA** (Orçamentos → ✨): cole a mensagem do cliente e, se tiver, o desenho/foto/PDF. Sai um rascunho com letra caixa, instalação, neon, locação etc., premissas e perguntas ao cliente nas anotações internas, e os arquivos anexados.
- **Agente de compras** (Compras → ✨): prioridades, pedidos por fornecedor e a mensagem de WhatsApp. O pedido só é criado (como rascunho) quando você clica.
- **Cobrança com IA** (Financeiro → ✨): uma mensagem por cliente com títulos vencidos, no tom certo para o atraso. Você envia pelo WhatsApp.
- **Resumo do dia**: botão no topo do Painel.
- **Anexos**: desenhos, plantas e fotos do cliente no orçamento aparecem também na ordem de produção e na ficha da oficina. Ficam na pasta `uploads` (volume `uploads` no Docker: inclua no backup).
- **Parceiros** (cerimonialistas, arquitetos...): escolha em "Indicado por" no orçamento. O % entra no preço e, a cada pagamento do cliente, nasce a conta a pagar da comissão proporcional.
- **Novos itens**: locação de equipamento (diárias, montagem/frete, caução), serviço terceirizado (custo do terceiro + margem; vira conta a pagar ao aprovar) e corte a laser para terceiros (tempo de máquina, chapa opcional).
- **Enviar por e-mail**: o botão no orçamento monta o e-mail com o modelo de Configurações e um link público onde o cliente vê e aprova. Sem `SMTP_*` no `.env`, ele abre o rascunho pronto no Gmail. Com Gmail como servidor de saída: `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=seu e-mail`, `SMTP_PASS=` uma senha de app do Google. `PUBLIC_URL` deve ser o endereço do sistema (na VPS, o domínio com https).

## Site institucional

O endereço principal (`/`) agora é o site da empresa, aberto a qualquer visitante. O sistema continua no mesmo endereço, em **/painel** (o login leva direto para lá).

- **Início**: prisma interativo (a luz segue o mouse), serviços, simulador de neon (o visitante escreve a frase, escolhe cor, letra e parede e leva o desenho para o pedido), destaques do portfólio, como trabalhamos e contato.
- **/portfolio**: todos os trabalhos com filtro por categoria e página de cada trabalho com galeria em tela cheia.
- **/orcamento**: pedido em 4 passos, com perguntas próprias de cada serviço e envio de fotos/arquivos (até 5, de 15 MB).
- No sistema, menu **Site**:
  - **Pedidos do site**: cada pedido com respostas, arquivos, botão de WhatsApp e **Criar cliente e orçamento** (acha ou cria o cliente, abre um rascunho com o resumo nas anotações internas e os arquivos como anexos).
  - **Portfólio**: cadastre trabalhos e envie fotos; sem foto, o site mostra uma capa desenhada com a cor do trabalho. Os de "Exemplo" são da simulação e saem ao zerar os dados.
  - **Textos e contatos**: frase do topo, "quem somos", WhatsApp, Instagram, horário, mapa e números de destaque. Nome, telefone, e-mail e endereço vêm de Configurações.
- Com o e-mail (SMTP) configurado, cada pedido novo também chega por e-mail.

## Para desenvolvedores

Stack: Next.js 16 (App Router, Server Actions), PostgreSQL 16, Drizzle ORM, Tailwind CSS 4, Vitest.

```bash
cp .env.example .env          # ajuste DATABASE_URL para o seu Postgres
npm install
npm run db:migrate            # cria as tabelas
npm run db:seed               # admin + catálogo + simulação (use -- --sem-demo para pular a simulação)
npm run dev                   # http://localhost:3000
npm test                      # testes do motor de cálculo
```

| Comando | O que faz |
| --- | --- |
| `npm run db:generate` | gera migração depois de mudar `src/db/schema.ts` |
| `npm run db:migrate` | aplica migrações |
| `npm run db:seed` | cria admin, configurações, catálogo e simulação (sem duplicar) |
| `npm run db:reset-limpo` | zera a simulação (`-- --tudo` apaga também o catálogo, `-- --sim` pula a confirmação) |

Estrutura:

- `src/lib/pricing.ts` — motor de cálculo (funções puras, testadas em `pricing.test.ts`)
- `src/db/schema.ts` — tabelas
- `src/app/(app)/` — telas do sistema (orçamentos, clientes, insumos, produtos, configurações)
- `scripts/catalog.ts` — catálogo inicial de insumos e produtos
- `docker-compose.yml` — banco + sistema; o mesmo arquivo serve para a VPS

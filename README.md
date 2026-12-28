# KAMA Spa Dublin: site unificado

Um único site (em `https://www.kamaspa.vip` desde 18/12/2026; `kamaspanovo.vercel.app` mostra o
mesmo site: ver "Domínio e SEO") para as duas unidades da KAMA Spa em Dublin:

| Unidade | Rota | Perfil do Google Maps aponta para |
| --- | --- | --- |
| Dublin 8 · Portobello | `/dublin-8-portobello` | `https://www.kamaspa.vip/dublin-8-portobello` |
| Dublin 2 · St. Stephen's Green | `/dublin-2-stephens-green` | `https://www.kamaspa.vip/dublin-2-stephens-green` |

Stack: Astro (site estático) + Tailwind CSS 4, hospedado na Vercel. Conteúdo em inglês (en-IE).
Sem framework de cliente: o JavaScript do site é só o aviso de idade, o banner de cookies, o
tracking de cliques, o formulário de agendamento, as abas da equipe e o botão do chat.

## Regra de ouro: nunca misturar os números

Não existe central de agendamento. Cada unidade tem o próprio telefone e o próprio WhatsApp:

| Unidade | Telefone e WhatsApp |
| --- | --- |
| Dublin 8 · Portobello | +353 89 976 3979 |
| Dublin 2 · St. Stephen's Green | +353 83 375 8160 |

- Os números ficam **só** em [src/data/locations.ts](src/data/locations.ts).
- Cada número aparece **apenas** na página da sua unidade. A página inicial, o rodapé e o link
  "Our other spa" nunca mostram números, só linkam para a página da outra unidade.
- O build **falha** se as duas unidades tiverem o mesmo telefone/WhatsApp
  ([src/lib/validate.ts](src/lib/validate.ts)), mesmo escritos em formatos diferentes.
- Toda mensagem de WhatsApp cita a unidade ("Hello KAMA Spa Portobello (Dublin 8), …"), para a
  recepção saber na hora onde o cliente quer agendar.
- O chat também é separado: cada unidade tem a própria caixa no Crisp e a própria atendente, que
  não vê as conversas da outra (ver "Chat ao vivo"). O build falha se as duas usarem a mesma caixa.

## Fluxo

1. **Verificação de idade (+18)**: overlay em todas as páginas (não só na home), porque quem chega
   pelo Google Maps ou por anúncio cai direto na página da unidade. "No, leave" sai para o Google.
   A confirmação fica salva no navegador. O conteúdo continua no HTML, então o Google o lê.
2. **Escolha da unidade** (`/`): dois cartões **lado a lado, também no celular** (pedido da
   cliente: nenhuma unidade fica "em primeiro"), com a foto da recepção, o bairro e "Sensual &
   Tantric Massage Parlour". `/unidades` e `/locations` redirecionam para cá (vercel.json).
3. **Página da unidade.** No cabeçalho, sempre visível: "PORTOBELLO · DUBLIN 8 — Sensual & Tantric
   Massage Parlour" (é o H1 da página; o texto fica em `site.category`). Depois, nesta ordem
   (pedido da cliente, 22/12/2026: quem chega já passou pela idade e pela unidade, então vai direto
   para a reserva):
   - **equipe do dia**: "Today's Team" e "This Week" (próximos 7 dias), com "Book with <nome>";
   - menu de tratamentos com preços ([src/data/treatments.ts](src/data/treatments.ts));
   - "Meet the Team": todas as terapeutas com nome e o próximo dia de cada uma (retratos
     discretos, sem rosto);
   - sobre a KAMA: filosofia ("Beyond the Ordinary.") e "The Art of Touch." com a foto da sala;
   - "Our Space": texto da cliente + fotos da recepção, das salas e do banheiro;
   - "Visit Our Spa": só o nome da rua, horários, contato e mapa (carrega só no clique);
   - **formulário de agendamento** (ver abaixo);
   - FAQ / políticas ([src/data/policies.ts](src/data/policies.ts)), por último;
   - link para a outra unidade, sem número.

### Menu de tratamentos

Textos e preços da cliente (22/12/2026), em [src/data/treatments.ts](src/data/treatments.ts). O
que ela escreveu entre [colchetes] aparece menor, em itálico e em terracota: o bloco "Personal
Preferences & Intimate Touch" (uma vez só, no topo do menu) e a nota de cada tratamento. Cada
tratamento tem link próprio para a recepção mandar (`#treatment-japanese-nuru`, por exemplo).

**Regra fixa:** o site nunca diz quais atos sexuais ou genitais estão incluídos no preço. Na
Irlanda é crime anunciar um serviço de forma que indique prostituição (Criminal Justice (Public
Order) Act 1994, seção 23). A frase da cliente que fazia isso foi retirada; esses detalhes são
conversados pessoalmente com a terapeuta.

> Nota: o briefing listava o seletor em `/unidades`. Ele ficou em `/` (com o aviso de idade por
> cima) para a home ter conteúdo indexável e a pessoa chegar à escolha sem carregar outra página.

### Formulário de agendamento

Data (próximos 14 dias, horário de Dublin) → terapeuta (só aparece quando houver escala) →
tratamento → duração (30/60 min, com preço) → horário preferido (de 30 em 30 min, respeitando o
último atendimento e a duração; hoje, a partir da próxima meia hora, sem antecedência mínima:
pedido da cliente em 22/12, para dar para marcar uma sessão de 30 min às 21h30 até as 21h30) → nome.

Ao enviar, abre o WhatsApp **da unidade** com a mensagem pronta. Nada é gravado no site: sem
e-mail, conta, pagamento ou dado de saúde. O endereço completo é passado pela recepção depois da
confirmação.

Com a escala ligada (ver abaixo), aparece o passo "terapeuta", só com quem trabalha no dia
escolhido. Sem escala, o passo fica escondido.

### Escala das terapeutas (planilha Google)

A cliente monta a escala numa planilha Google, e o site mostra:

- **Today's Team** (topo da página, aba que abre primeiro): quem trabalha hoje. Depois das 21h30
  de Dublin (o último horário, para uma sessão de 30 min), vira "Tomorrow's Team"; à meia-noite
  volta a ser "Today's Team".
- **This Week** (a outra aba): os próximos 7 dias; tocando num dia, aparece quem trabalha nele.
- **Meet the Team** (mais abaixo): a equipe toda, com "Next with us: …" (próximos 14 dias).
- **Book with <nome>**: abre o chat da unidade com a mensagem já escrita, em forma de pergunta
  para a recepção responder com o horário (pedido de 24/12): "Hi! I'd like to book with Duda
  today. What's the next available time?" (outro dia: "...on Saturday, 26 December. What's the
  first available time?"). O cliente só aperta enviar. "Book this treatment" faz o mesmo ("Hi!
  I'd like to book the Japanese Nuru Ritual. What's the next available time?"). Sem chat,
  preenche o formulário.
- **Dia sem escala:** aparece "will be confirmed shortly", com o botão de agendar. Nunca uma
  escala vencida ou inventada.

**Como chega ao site.** O script da planilha ([scripts/rota-sheet/Code.gs](scripts/rota-sheet/Code.gs))
publica a escala como JSON (Web App do Apps Script). O site lê esse JSON **só no build**, então a
página continua estática e rápida. O dia de "hoje" é calculado no navegador de quem visita, no
horário de Dublin. A cada 10 minutos o script confere se algo mudou e, se mudou, chama o Deploy
Hook `planilha-escala` da Vercel, que faz um build novo. Isso também vale para edições feitas
pelo celular, onde o menu da planilha não aparece.

**Trava contra erro, nos dois lados:** a planilha recusa publicar, e o build falha, quando:

- um nome tem número ou @ (protege contra telefone ou e-mail publicados por engano);
- a terapeuta escalada é da outra unidade, está inativa ou não está na equipe;
- alguém aparece duas vezes no mesmo dia, inclusive uma vez em cada unidade, ou um dia aparece
  duas vezes.

Nesses casos o site fica com a última escala boa, e a aba "Site" da planilha diz o que corrigir.
Se a planilha estiver fora do ar na hora do build, o build também falha. O `npm run dev` só avisa
e usa o que está em `locations.ts`.

**A planilha:**

| Aba | Conteúdo |
| --- | --- |
| Escala | O modelo da cliente: uma linha por dia, com Data, Dia (texto livre, ex.: "Quinta · Natal"), 2 colunas do D8 (laranja) e 3 do D2 (amarelo). Os nomes vêm de uma lista. As datas se criam sozinhas (8 semanas à frente), uma linha separa as semanas, e as linhas com mais de uma semana ficam escondidas. Nome repetido no dia fica rosa |
| Equipe | Nome profissional, unidade (D8, D2 ou "As duas", o padrão: quase todas trabalham nas duas) e "Ativa" |
| Site | Situação da última publicação, avisos e instruções |
| Listas | Escondida: as listas de cada unidade, calculadas a partir de Equipe |

**Fotos das terapeutas:** `src/assets/photos/team/<nome>.jpg`, com o nome em minúsculas, sem
acento e com hífen no lugar de espaço (Bella → `bella.jpg`, Ana Luísa → `ana-luisa.jpg`). A
mesma foto serve às duas unidades. Retrato 3:4, sem rosto. Sem foto, aparece a silhueta, e o
build lista quem está sem foto.

**Montar do zero (uma vez):**

1. Criar uma planilha Google vazia (sheets.new).
2. Em Extensões → Apps Script, apagar o que houver e colar o `Code.gs`, com o endereço do Deploy
   Hook em `DEPLOY_HOOK`. Esse endereço **não vai para o git**: quem o tem consegue disparar
   builds. Ele fica na Vercel, em Settings → Git → Deploy Hooks, ou em
   `vercel deploy-hooks list`. Opcional: uma primeira escala em `STARTING_ROTA` (vazia no git),
   que o `setup` digita enquanto a aba Escala não tiver nenhum nome.
3. No editor, escolher a função `setup` e clicar em Executar. Autorizar a conta (em "Avançado",
   seguir para o projeto). O script cria as abas, as listas e o gatilho de 10 minutos.
4. Implantar → Nova implantação → App da Web, executar como "Eu", acesso "Qualquer pessoa".
   Copiar a URL que termina em `/exec` para `rotaFeedUrl` em [src/data/site.ts](src/data/site.ts).
5. Se o `Code.gs` mudar depois: colar de novo e, em Implantar → Gerenciar implantações, editar a
   implantação e escolher "Nova versão". A URL continua a mesma.

**Preencher a escala a partir do print da cliente (sem digitar).** O conector do Google Drive só
lê a planilha: o Google não deixa ele editar arquivos que ele não criou. Por isso o projeto tem
um segundo arquivo, [scripts/rota-sheet/Write.gs](scripts/rota-sheet/Write.gs), que aceita um
POST na mesma URL `/exec`: `{ "key": "...", "days": { "2026-12-28": { "d8": [...], "d2": [...],
"dia": "opcional" } } }`. Cada dia enviado substitui os nomes daquela linha; a escala inteira passa
pelas mesmas travas do `buildFeed()` antes, e qualquer erro = nada é escrito. Depois ele recoloca
as listas e publica (como KAMA → Publicar). A chave (`WRITE_KEY`) fica vazia no git, o que
desliga a escrita; o valor real fica só na cópia colada no Apps Script e em `ROTA_WRITE_KEY` no
`.env.local` (fora do git). Instalar: no Apps Script, Arquivos → + → Script, nome "Write", colar
o arquivo com a chave, salvar e publicar uma nova versão (passo 5 acima). Trocar a chave = colar
de novo com outra.

Testar sem a planilha: `KAMA_ROTA_URL=file:///caminho/feed.json npm run build` (mesmo formato do
JSON do script). `KAMA_ROTA_URL=off` ignora a planilha. A lógica de conferência do script tem
testes: `node scripts/rota-sheet/test.mjs`.

### Chat ao vivo (Crisp)

> **Sem ninguém para responder desde 24/12/2026.** O Crisp bloqueou a caixa D02 (erro
> `blocked_website`) e suspendeu a conta. No D2, o botão do chat cai no WhatsApp da unidade; no
> D8, o chat ainda abre, mas ninguém lê. Ficou assim por decisão de 24/12, porque o site ainda não
> está sendo divulgado. **Antes de qualquer anúncio ou link do Google apontar para cá:** trocar o
> chat por outro serviço (conferir antes se ele aceita esse tipo de negócio) ou pôr os dois
> `chat.websiteId` como `TODO`, o que deixa as páginas no modo WhatsApp (barra com WhatsApp e
> Call us, nada do Crisp carrega).

As duas páginas de unidade têm chat, e **cada unidade tem a própria caixa** (workspace) no Crisp,
com a própria atendente (decisão da cliente em 22/12/2026; de 18 a 22/12 as duas dividiram uma
caixa só). Atende-se pelo app do Crisp (iPhone, Android) ou pelo navegador.

| Unidade | Caixa no Crisp | Website ID |
| --- | --- | --- |
| Dublin 8 · Portobello | Kama Spa D08 | `cebedd28-4e6b-4075-aa98-b13086bb01a7` |
| Dublin 2 · St. Stephen's Green | Kama Spa D02 | `7d5b961a-3bef-4a3a-a7f7-2aa8298d603c` |

- Os IDs ficam em `chat.websiteId` em [src/data/locations.ts](src/data/locations.ts). O Website ID
  não é senha: ele fica visível no site. O build falha se o ID estiver malformado ou se as duas
  unidades usarem a mesma caixa.
- O nome da caixa aparece para o cliente no alto do chat ("KAMA from Kama Spa D02").
- **Acesso:** cada atendente entra com o próprio e-mail e é convidada só na caixa da unidade dela;
  assim ela nem vê a outra caixa. Nunca entrar com o login do dono, que está nas duas. No plano
  grátis cada caixa tem 2 vagas.
- Quem conversa numa unidade e depois abre o chat na outra começa outra conversa, na outra caixa.

O site continua marcando cada conversa com a unidade (útil para quem está nas duas caixas):

| Onde | O que aparece |
| --- | --- |
| Nome do cliente (lista de conversas e aviso no celular) | `Maria · D8` ou `Maria · D2` |
| Segmento | `dublin-8-portobello` / `dublin-2-stephens-green` |
| Dado `spa` (lateral da conversa) | Nome da unidade |

Para conferir depois de publicar: mandar uma mensagem de teste em cada página de unidade e ver se
ela chega na caixa certa (D08 ou D02), com `· D8` ou `· D2` no nome.

| Situação | O que aparece |
| --- | --- |
| Com o Website ID | Celular: barra de baixo com **Chat** (verde) e **Call us** (dourado), e o WhatsApp só como um ícone pequeno no canto. Em todas as telas, o botão redondo dourado **"Easybook"** pulsa o tempo todo; o × pequeno só para o pulso (acessibilidade), o botão continua. "Book with <nome>" e "Book this treatment" também abrem o chat, com a mensagem já escrita. O WhatsApp continua no formulário e em "Visit" (no computador, também no topo) |
| Sem o ID, no `npm run dev` | Botões em modo de demonstração, sem conectar |
| Sem o ID, no site publicado | Sem chat; o WhatsApp volta para o botão flutuante e a barra |

**Mensagem automática** (pedido da cliente): depois do nome e telefone, o chat abre com a
recepção dizendo "Hi Maria! You're chatting with KAMA Spa Portobello (Dublin 8). Which day and
time would you like to book? If you have a therapist in mind, let us know too." Apesar de o Crisp
chamar esse recurso (`message:show`) de "local", ele guarda a mensagem na conversa (testado em
22/12/2026). Por isso ela aparece uma vez só por conversa e por unidade, e não aparece no meio de
uma conversa (quem escreveu nas últimas 12 horas).

Nada do Crisp carrega antes do clique em "Chat", para não pesar na página nem gravar cookies. A
exceção é quem já mandou mensagem nos últimos 7 dias: o chat carrega em silêncio para a resposta
aparecer como aviso no botão. Se o chat for bloqueado ou não responder em 12 s, o site oferece o
WhatsApp da mesma unidade.

## Identidade visual

Definida pela cliente: Midnight Navy `#142536`, Terracotta `#B7795D`, Antique Gold `#C5A66E`,
Warm Ivory `#F1E9DC`, Dark Cocoa `#342B25`. Títulos em Cormorant Garamond, texto em Montserrat
(ambas auto-hospedadas via Fontsource, sem Google Fonts). Tokens em
[src/styles/global.css](src/styles/global.css). O verde do WhatsApp é a única cor fora da paleta,
de propósito, porque é reconhecido na hora. Desde 22/12/2026 ele também é a cor do botão Chat da
barra do celular, a pedido da cliente, para puxar as reservas para o chat.

As fontes são declaradas em [src/components/Fonts.astro](src/components/Fonts.astro): só o
subconjunto latino (cobre inglês, as vogais acentuadas do irlandês e o €), com as duas fontes da
primeira tela pré-carregadas.

### Prévia de link (WhatsApp, Instagram, Facebook)

Cada página tem um cartão 1200×630 em `public/og/`: `kama.jpg` (hub e páginas gerais) e um por
unidade (`<slug>.jpg`). Os cartões não têm número de telefone. O modelo é
[scripts/og-card.html](scripts/og-card.html) (instruções no próprio arquivo); refaça os cartões
quando chegar o logo. Mantenha cada JPEG abaixo de ~300 KB, senão o WhatsApp não mostra a imagem.

## Desempenho

Lighthouse (celular e desktop): 100 em desempenho, acessibilidade, boas práticas e SEO. Para manter:

- Seções abaixo da dobra levam a classe `defer-render`: o navegador só as desenha quando chegam
  perto da tela. No primeiro clique num link interno (ou ao abrir com `#secao` no endereço), o
  site renderiza tudo antes de rolar, para o link parar no lugar certo.
- A nota oscila com o computador ocupado: compare versões em rodadas alternadas, não numa só.
- Sem `backdrop-blur` nem outros filtros em elementos fixos: pesam muito no celular.
- Fotos: o original fica em `src/assets/photos/` e o Astro gera WebP em vários tamanhos no build;
  cada aparelho baixa só o tamanho de que precisa. A foto do topo carrega primeiro, as demais sob
  demanda. Cada `<Photo>` informa em `sizes` a largura que ocupa na tela.

### Celular

Conferido em 320, 360, 390 e 430 px (e 768, 1024 e 1440), sem nada vazando para o lado. Para manter:

- Títulos longos precisam poder quebrar linha (sem `shrink-0` ou `whitespace-nowrap` no celular).
- Links e botões com pelo menos 44 px de altura para o toque (`min-h-11`).
- Campos de formulário com fonte de 16 px ou mais: abaixo disso o iPhone dá zoom sozinho.
- Números alinhados (`lining-nums`, global): no estilo padrão da Cormorant, "11" parece "II".

## Estrutura

```text
src/
  data/locations.ts       ← as duas unidades (números, rua, horários, terapeutas, escala, textos)
  data/treatments.ts      ← menu e preços
  data/policies.ts        ← FAQ / políticas aprovadas
  data/site.ts            ← nome, slogan, descrição padrão
  assets/photos/d8, d2/   ← fotos de cada unidade (originais; o build gera as versões leves)
  lib/contact.ts          ← links de WhatsApp/tel/mapa e nomes dos eventos de tracking
  lib/hours.ts            ← formatação de horários
  lib/validate.ts         ← trava de build contra números trocados e fotos inexistentes
  lib/rota.ts             ← lê e confere a escala da planilha Google (no build)
  assets/photos/team/     ← retratos das terapeutas, um por nome (as duas unidades)
scripts/
  rota-sheet/Code.gs      ← script da planilha da escala (colado no Apps Script)
  layouts/BaseLayout.astro
  components/             ← AgeGate, BookingForm, TreatmentMenu, TherapistGallery, VisitInfo, ...
  pages/index.astro       ← escolha da unidade
  pages/[location].astro  ← página de cada unidade (gerada a partir de locations.ts)
  pages/booking-policy.astro
  pages/privacy.astro     ← RASCUNHO da política de privacidade
```

## Tracking (GTM + GA4)

Defina `PUBLIC_GTM_ID` (veja [.env.example](.env.example)); sem ele o site sai sem tracking e sem
banner de cookies. Na Vercel: Project Settings → Environment Variables.

Eventos enviados ao `dataLayer`:

| Evento | Quando |
| --- | --- |
| `whatsapp_click_d8` / `whatsapp_click_d2` | clique em qualquer WhatsApp da unidade, inclusive o envio do formulário |
| `call_click_d8` / `call_click_d2` | clique em ligar |
| `chat_click_d8` / `chat_click_d2` | abriu o chat |
| `chat_message_d8` / `chat_message_d2` | mandou a primeira mensagem no chat naquela visita (nunca o texto) |
| `select_location` | clique num cartão de unidade (parâmetro `location_id`) |
| `book_therapist` | clique em "Book with <nome>" (no topo ou em "Meet the Team") |
| `book_treatment` | clique em "Book this treatment" no menu (abre o chat) |
| `book_team_empty` | clique em "Book by chat" num dia ainda sem equipe |
| `age_confirmed` | confirmou +18 |

Todos levam `location_id` e `placement` (`header`, `booking_form`, `sticky_mobile`,
`floating_desktop`, `floating_mobile` (os dois "Easybook"), `visit_section`, `visit_number`,
`chat_fallback`, `live_chat`, `team_today`, `team`, `treatment_menu`, `other_spa`), para
saber qual botão converte. No GTM: um trigger "Custom Event" por evento → tag de evento GA4 e tag de conversão do Google Ads.

Como a Irlanda está na UE, o Consent Mode v2 começa tudo negado até a pessoa aceitar o banner.

## Pendências (dados da cliente)

- [ ] **D2**: nome da rua, horários e texto do espaço (hoje copiados/adaptados do D8; o build
      avisa). Os preços novos de 22/12 valem para as duas unidades? Hoje sim
- [ ] **Relaxing Massage**: a cliente mandou o preço, mas não o texto (o atual é provisório, nosso)
- [ ] Hot Stone e Full Body Renewal: continuam €150 / €170? (não vieram na lista nova)
- [ ] FAQ: a cliente vai reescrever as respostas
- [ ] Bella, Bruna, Megan e Zara não estão na quinzena de 28/12 a 10/01: continuam na equipe?
      (o "Meet the team" mostra todas as ativas da aba Equipe)
- [ ] Dias de folga (25/12, D8 em 01/01): hoje o site oferece horário e mostra "a confirmar"
- [ ] Foto da Zara (`src/assets/photos/team/zara.jpeg`). As outras 12 estão no site (Ivy, Pamela
      e Suzy entraram em 28/12, numa versão com vestido por baixo do robe). O arquivo tem que ter
      o nome da escala: a da Suzy veio como "SUSY" e virou `suzy.jpeg`
- [ ] Foto do banheiro do D8
- [ ] Arquivo do logo (hoje o logo é texto na fonte da marca)
- [ ] Perfis do Google (Maps) das duas unidades apontando para `www.kamaspa.vip`; no do D2,
      trocar o telefone para +353 83 375 8160 (o site usa o número novo desde 22/12)
- [ ] Chat: o Crisp suspendeu a conta em 24/12 e ninguém consegue responder. Antes de divulgar
      o site, pedir explicação ao Crisp (support@crisp.chat), trocar por outro serviço (ex.:
      Chatwoot no próprio servidor) ou desligar (modo WhatsApp)
- [ ] Cookies de anúncio: a cliente falou em evitar; o briefing pede conversões do Google Ads.
      Hoje só carregam com consentimento.
- [ ] Nome jurídico e e-mail para a política de privacidade
- [ ] ID do GTM e propriedade GA4

### Como trocar as fotos

Coloque o arquivo original (JPEG ou PNG, de 1200 a 2000 px no maior lado) em
`src/assets/photos/<d8|d2>/` e aponte para ele em [src/data/locations.ts](src/data/locations.ts):

- `photo`: "The Art of Touch.", na parte "sobre a KAMA" da página da unidade (recortada em 4:5);
- `pickerPhoto`: cartão da escolha de unidade (16:9), hoje a recepção (pedido da cliente).
  Sem ela, o cartão usa `photo`;
- `space`: galeria "Our Space", com `caption` (Reception, Treatment room, Shower room) e `alt`.
  A primeira foto aparece larga e as outras em pares;
- terapeutas: com a planilha ligada, a foto é achada pelo nome em `src/assets/photos/team/` (ver
  "Escala das terapeutas"). Sem planilha, `therapists[].photo`. Retrato 3:4, sem rosto.

`position` escolhe a parte da foto que fica visível quando o quadro corta (ex.: `'30% 50%'`).
O build falha se o arquivo não existir. Cada unidade só mostra fotos dela mesma (regra da cliente).

As fotos atuais vieram da cliente, já melhoradas com IA. Na recepção do D8 foi cortada a borda
direita, onde aparecia uma porta branca: na unidade as portas são da cor da parede.

## Comandos

| Comando | Ação |
| --- | --- |
| `npm install` | instala dependências |
| `npm run dev` | servidor local em `localhost:4321` |
| `npm run build` | gera o site em `dist/` (e roda a validação das unidades) |
| `npm run preview` | serve o build localmente |

## Deploy

Importar o repositório na Vercel (framework: Astro, sem configuração extra). `vercel.json` já
define URLs limpas sem barra no final, os redirects e headers básicos.

### Domínio e SEO

O endereço usado no canonical, no sitemap, no `robots.txt`, na imagem de prévia de link e nos dados
estruturados vem da Vercel (`VERCEL_PROJECT_PRODUCTION_URL`, em
[astro.config.mjs](astro.config.mjs)). Hoje é `www.kamaspa.vip`. `SITE_URL` força outro
endereço. Isso precisa ser o domínio que de fato abre o site: se apontar para um domínio que não
existe, o Google e o WhatsApp seguem um link morto, e a imagem da prévia some.

O domínio `kamaspa.vip` foi ligado em 18/12/2026 (`kamaspa.vip` e `http` redirecionam para
`https://www.kamaspa.vip`). Passos, com o que já foi feito:

1. ✅ Adicionar o domínio ao projeto na Vercel (Settings → Domains) e configurar o DNS.
2. ✅ Fazer um deploy novo: o canonical, o sitemap e as prévias passam sozinhos para o domínio.
3. Redirecionar `kamaspanovo.vercel.app` para o domínio (301), para não haver dois endereços no
   Google.
4. Atualizar o campo "Site" de cada Perfil da Empresa no Google para a página da unidade no
   domínio novo.
5. Cadastrar o domínio no Google Search Console e enviar `/sitemap-index.xml`.

Cada página tem título e descrição próprios, H1 com o lugar ("Portobello · Dublin 8 — Sensual &
Tantric Massage Parlour", no cabeçalho), dados estruturados `DaySpa` (telefone da unidade, só o nome da rua, horários e formas de
pagamento) e a página 404 sai com `noindex`.

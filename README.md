# KAMA Spa Dublin: site unificado

Um único site (domínio a confirmar: `kamaspadublin.com`) para as duas unidades da KAMA Spa em
Dublin:

| Unidade | Rota | Perfil do Google Maps aponta para |
| --- | --- | --- |
| Dublin 8 · Portobello | `/dublin-8-portobello` | `https://kamaspadublin.com/dublin-8-portobello` |
| Dublin 2 · St. Stephen's Green | `/dublin-2-stephens-green` | `https://kamaspadublin.com/dublin-2-stephens-green` |

Stack: Astro (site estático) + Tailwind CSS 4, hospedado na Vercel. Conteúdo em inglês (en-IE).
Sem framework de cliente: o JavaScript do site é só o aviso de idade, o banner de cookies, o
tracking de cliques, o formulário de agendamento e o botão do chat.

## Regra de ouro: nunca misturar os números

Não existe central de agendamento. Cada unidade tem o próprio telefone e o próprio WhatsApp:

| Unidade | Telefone e WhatsApp |
| --- | --- |
| Dublin 8 · Portobello | +353 89 976 3979 |
| Dublin 2 · St. Stephen's Green | +353 83 885 5339 |

- Os números ficam **só** em [src/data/locations.ts](src/data/locations.ts).
- Cada número aparece **apenas** na página da sua unidade. A página inicial, o rodapé e o link
  "Our other spa" nunca mostram números, só linkam para a página da outra unidade.
- O build **falha** se as duas unidades tiverem o mesmo telefone/WhatsApp
  ([src/lib/validate.ts](src/lib/validate.ts)), mesmo escritos em formatos diferentes.
- Toda mensagem de WhatsApp cita a unidade ("Hello KAMA Spa Portobello (Dublin 8), …"), para a
  recepção saber na hora onde o cliente quer agendar.
- O chat segue a mesma regra: uma caixa de entrada por unidade (ver "Chat ao vivo").

## Fluxo

1. **Verificação de idade (+18)**: overlay em todas as páginas (não só na home), porque quem chega
   pelo Google Maps ou por anúncio cai direto na página da unidade. "No, leave" sai para o Google.
   A confirmação fica salva no navegador. O conteúdo continua no HTML, então o Google o lê.
2. **Escolha da unidade** (`/`): dois cartões com a foto da recepção de cada unidade. `/unidades` e `/locations` redirecionam
   para cá (vercel.json).
3. **Página da unidade**, nesta ordem:
   - hero com "Book Your Experience", WhatsApp e Call (números daquela unidade);
   - filosofia ("Beyond the Ordinary.");
   - menu de tratamentos com preços ([src/data/treatments.ts](src/data/treatments.ts));
   - terapeutas (silhuetas discretas, sem rosto);
   - "Our Space": texto da cliente + fotos da recepção, das salas e do banheiro;
   - **formulário de agendamento** (ver abaixo);
   - FAQ / políticas ([src/data/policies.ts](src/data/policies.ts));
   - "Visit Our Spa": só o nome da rua, horários, contato e mapa (carrega só no clique);
   - link para a outra unidade, sem número.

> Nota: o briefing listava o seletor em `/unidades`. Ele ficou em `/` (com o aviso de idade por
> cima) para a home ter conteúdo indexável e a pessoa chegar à escolha sem carregar outra página.

### Formulário de agendamento

Data (próximos 14 dias, horário de Dublin) → terapeuta (só aparece quando houver escala) →
tratamento → duração (30/60 min, com preço) → horário preferido (de 30 em 30 min, respeitando o
último atendimento e a duração; hoje só a partir de agora + 30 min) → nome.

Ao enviar, abre o WhatsApp **da unidade** com a mensagem pronta. Nada é gravado no site: sem
e-mail, conta, pagamento ou dado de saúde. O endereço completo é passado pela recepção depois da
confirmação.

A escala de terapeutas por dia fica em `schedule` de cada unidade em `locations.ts` (hoje vazia,
por isso o passo "terapeuta" não aparece). O build falha se a escala citar uma terapeuta que não
está na lista da unidade.

### Chat ao vivo (Crisp)

Cada página de unidade tem um chat com a recepção **daquela** unidade. A equipe responde pelo app do
Crisp (iPhone, Android) ou pelo navegador. É um workspace do Crisp por unidade; o build falha se as
duas usarem o mesmo Website ID ou se o ID estiver malformado.

Para ligar:

1. Criar um workspace no Crisp para cada unidade.
2. Copiar o Website ID de cada um para `chat.websiteId` em
   [src/data/locations.ts](src/data/locations.ts). Não é senha: ele fica visível no site.
3. Instalar o app do Crisp em quem vai responder, com as notificações ligadas.
4. Publicar e mandar uma mensagem de teste em cada unidade, conferindo em qual conta ela chega.

| Situação | O que aparece |
| --- | --- |
| Com o Website ID | Chat é o botão principal (barra do celular e botão flutuante). O WhatsApp vira ícone na barra e no topo, e continua no hero, no formulário e em "Visit" |
| Sem o ID, no `npm run dev` | Botões em modo de demonstração, sem conectar |
| Sem o ID, no site publicado | Sem chat; o WhatsApp volta para o botão flutuante e a barra |

Nada do Crisp carrega antes do clique em "Chat", para não pesar na página nem gravar cookies. A
exceção é quem já mandou mensagem nos últimos 7 dias: o chat carrega em silêncio para a resposta
aparecer como aviso no botão. Se o chat for bloqueado ou não responder em 12 s, o site oferece o
WhatsApp da mesma unidade.

## Identidade visual

Definida pela cliente: Midnight Navy `#142536`, Terracotta `#B7795D`, Antique Gold `#C5A66E`,
Warm Ivory `#F1E9DC`, Dark Cocoa `#342B25`. Títulos em Cormorant Garamond, texto em Montserrat
(ambas auto-hospedadas via Fontsource, sem Google Fonts). Tokens em
[src/styles/global.css](src/styles/global.css). O verde do WhatsApp é a única cor fora da paleta,
de propósito, porque é reconhecido na hora.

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
| `age_confirmed` | confirmou +18 |

Todos levam `location_id` e `placement` (`hero`, `header`, `booking_form`, `sticky_mobile`,
`floating_desktop`, `visit_section`, `visit_number`, `chat_fallback`, `live_chat`, `other_spa`), para
saber qual botão converte. No GTM: um trigger "Custom Event" por evento → tag de evento GA4 e tag de conversão do Google Ads.

Como a Irlanda está na UE, o Consent Mode v2 começa tudo negado até a pessoa aceitar o banner.

## Pendências (dados da cliente)

- [ ] **D2**: nome da rua, horários, menu/preços e texto do espaço (hoje copiados/adaptados do D8;
      o build avisa)
- [ ] Terapeutas de cada unidade (nomes e fotos discretas) e a escala quinzenal
- [ ] Fotos: banheiro do D8 e terapeutas (robe, silhueta, sem rosto)
- [ ] Arquivo do logo (hoje o logo é texto na fonte da marca)
- [ ] Domínio: `kamaspadublin.com` (PDF) ou `kamaspa.ie` (conversa da cliente no ChatGPT)
- [ ] Cookies de anúncio: a cliente falou em evitar; o briefing pede conversões do Google Ads.
      Hoje só carregam com consentimento.
- [ ] Nome jurídico e e-mail para a política de privacidade
- [ ] ID do GTM e propriedade GA4
- [ ] Website ID do Crisp do D2, para ligar o chat (o D8 já está ligado)

### Como trocar as fotos

Coloque o arquivo original (JPEG ou PNG, de 1200 a 2000 px no maior lado) em
`src/assets/photos/<d8|d2>/` e aponte para ele em [src/data/locations.ts](src/data/locations.ts):

- `photo`: topo da página da unidade (recortada em 4:5);
- `pickerPhoto`: cartão da escolha de unidade (16:9), hoje a recepção (pedido da cliente).
  Sem ela, o cartão usa `photo`;
- `space`: galeria "Our Space", com `caption` (Reception, Treatment room, Shower room) e `alt`.
  A primeira foto aparece larga e as outras em pares;
- `therapists[].photo`: retrato 3:4, sem rosto.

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

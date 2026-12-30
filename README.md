# Enrola

Site de salão de cabelo ondulado, cacheado e crespo, com marcação de horário e painel da equipe.

**Projeto de demonstração da FoxTI.** O salão, as pessoas, os preços e os números são inventados.

Abra a demonstração: **https://audisiofilho.github.io/foxti-site-enrola/**

![Quatro telas no celular: a primeira página, a escolha do horário, a confirmação e a agenda do salão](docs/imagens/celular.webp)

## O problema

Quem tem salão passa o dia respondendo "tem horário?" no WhatsApp. E a resposta depende do cabelo: um
corte em cabelo curto 2A termina bem antes de um em cabelo longo 4C. Agenda comum dá o mesmo tempo
para os dois, e aí a tarde atrasa.

Aqui a pessoa escolhe o tipo e o comprimento do cabelo, vê o tempo e o preço na hora e só recebe
horário em que o atendimento inteiro cabe. O salão vê chegar na agenda.

## O que dá para fazer

![A primeira página no computador](docs/imagens/inicio.webp)

**Quem marca**

- Arrasta a mecha do 2A ao 4C e vê mudar o tempo e o preço.
- Junta serviços, escolhe quem atende ou "quem estiver livre primeiro" e marca o dia e a hora.
- Recebe um código, o convite para o calendário e o texto pronto para o WhatsApp.
- Com o código, vê, remarca ou cancela dentro do prazo.
- Sem horário no dia que queria, entra na lista de espera.

**Quem atende**, em [`/painel`](https://audisiofilho.github.io/foxti-site-enrola/painel)

![A agenda do dia, com uma coluna para cada profissional](docs/imagens/agenda.webp)

- Agenda do dia com uma coluna por profissional, situação de cada atendimento e bloqueio de horário.
- Lembretes de quem vem no próximo dia, com a mensagem pronta.
- Encaixes: alguém cancelou, a tela mostra quem da lista de espera cabe naquele espaço.
- Ficha de cada cliente, serviços, preços, equipe, jornada e regras da casa.
- Ocupação, faltas, serviços mais pedidos e previsto da semana.

![Encaixes: quem da lista de espera cabe no horário que vagou](docs/imagens/encaixes.webp)

Para ver os dois lados juntos, deixe o site em uma aba e o painel em outra, e marque um horário.

## Como funciona por dentro

```mermaid
flowchart LR
  telas["Telas<br/>src/site e src/panel"] --> salao["Salon<br/>a única interface que elas conhecem"]
  telas --> dominio["Regras<br/>src/domain"]
  salao --> demo["Demonstração<br/>guarda no navegador"]
  salao --> real["De verdade<br/>Supabase"]
  demo --> dominio
  real --> banco[("Postgres<br/>supabase/migrations")]
```

- **As regras são funções puras.** Horário livre, preço, prazo e encaixe ficam em `src/domain`, sem
  tela e sem relógio escondido. Quem chama passa a hora. O lint não deixa importar mais nada ali.
- **Dois salões, uma interface.** Sem configurar nada, os dados ficam no navegador. Com o endereço do
  Supabase, vão para o banco. Nenhuma tela sabe qual dos dois está em uso.
- **O tipo de cabelo muda só o tempo.** O comprimento muda tempo e preço, porque gasta mais produto.
  Cobrar mais por cabelo crespo seria injusto.
- **No banco, quem decide é o banco.** Ele refaz preço e tempo, confere jornada e prazo, e uma
  restrição de exclusão impede dois atendimentos cruzados, mesmo com cliques no mesmo instante. Quem
  visita o site só enxerga pedaços ocupados, sem nome.
- **O relógio é o de Fortaleza**, seja qual for o do aparelho. Na demonstração, com o salão fechado,
  ele anda até o próximo dia de trabalho, para a agenda abrir com movimento.
- **A mecha é desenhada por código**, fio por fio, em canvas. Parada, não gasta nada.

As regras completas, com as fontes, estão em [docs/regras-da-agenda.md](docs/regras-da-agenda.md). A
tradução dos termos, em [docs/glossario.md](docs/glossario.md).

## Como rodar no computador

Precisa do [Node.js](https://nodejs.org) 22.13 ou mais novo. No PowerShell, dentro da pasta:

```powershell
npm ci
npm run dev
```

Abra o endereço que aparecer, terminado em `/foxti-site-enrola/`.

Para ver a versão que vai ao ar:

```powershell
npm run build
npm run preview
```

Para guardar os dados em um banco de verdade, siga [docs/ligar-o-banco.md](docs/ligar-o-banco.md).

## Testes

```powershell
npm run check            # avisos, formatação, lint, tipos, testes e build
npm run test:navegador   # marca, remarca e atende no Chrome, no celular e no computador
```

O segundo usa o Google Chrome instalado na máquina e confere também a acessibilidade.

## Pastas

| Pasta            | O que tem                                        |
| ---------------- | ------------------------------------------------ |
| `src/domain`     | As regras do salão e os testes delas             |
| `src/salon`      | A interface `Salon`, a demonstração e o Supabase |
| `src/site`       | As páginas de quem marca                         |
| `src/panel`      | O painel da equipe                               |
| `src/scheduling` | A escolha de dia e hora, usada nos dois lados    |
| `src/curl`       | O desenho dos cachos                             |
| `src/ui`         | Botões, campos e outras peças                    |
| `src/text`       | Datas, mensagens e textos de erro                |
| `supabase`       | As tabelas e funções do banco                    |
| `tests`          | Testes no navegador e no banco                   |

## Direitos autorais

© 2026 Audisio Filho (FoxTI). Todos os direitos reservados.

Você pode ler o código e testar a demonstração. Não pode copiar, publicar, vender nem apresentar como
seu, inteiro ou em parte. Os termos estão em [LICENSE](LICENSE). Para conversar, fale pelo site da
[FoxTI](https://foxtisolucoes.vercel.app).

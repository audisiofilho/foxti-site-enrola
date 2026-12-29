# Regras da agenda

As regras ficam em `src/domain`, em funções puras. Este documento diz o que cada uma decide e de onde
veio.

## Tempo e preço

- Tempo de um serviço = tempo base + acréscimo do comprimento + acréscimo do tipo de cabelo, sempre
  arredondado para cima na grade de 15 minutos.
- O acréscimo do tipo é um número só por serviço: o tempo a mais no 4C. O 2A não acrescenta nada e os
  outros ficam na proporção da escala. O 3B, no meio, leva metade.
- O preço muda só com o comprimento, porque gasta mais produto. **O tipo de cabelo nunca muda o
  preço**: crespo, cacheado e ondulado pagam igual.
- Vários serviços somam. A soma usa os valores que a tela mostra, já arredondados, para a conta bater
  com a lista.
- O atendimento guarda o tempo e o preço da hora em que foi marcado. Mudar a tabela não mexe no que
  já está na agenda.

## Horários livres

- Começa pela jornada da pessoa no dia e tira almoço, bloqueios e atendimentos.
- Entre um atendimento e outro existe um respiro. Ao lado de almoço e bloqueio, não.
- Só aparece o começo em que o atendimento inteiro cabe, de 15 em 15 minutos.
- O site respeita a antecedência mínima e o limite de dias à frente.
- "Quem estiver livre primeiro" junta todo mundo que faz os serviços escolhidos. No mesmo horário,
  fica com quem está com o dia mais folgado.

## Dias fechados

O salão fecha aos domingos e nos feriados. A regra calcula sozinha, sem lista para atualizar todo ano:

- **Dez feriados nacionais**, da
  [lista oficial do governo federal](https://agenciagov.ebc.com.br/noticias/202512/confira-o-calendario-oficial-de-feriados-nacionais-e-pontos-facultativos-em-2026).
  A Sexta-feira Santa é móvel e sai do cálculo da Páscoa.
- **25 de março, Data Magna do Ceará**, o
  [único feriado estadual](https://diariodonordeste.verdesmares.com.br/opiniao/colunistas/germano-ribeiro/data-magna-no-ceara-e-feriado-ou-ponto-facultativo-veja-detalhes-1.3491617),
  criado pela Emenda Constitucional nº 73, de 2011.
- Carnaval e Corpus Christi são ponto facultativo, então ficam por conta do salão.
- **19 de março, São José**, é
  [feriado municipal](https://diariodonordeste.verdesmares.com.br/opiniao/colunistas/germano-ribeiro/dia-19-de-marco-e-feriado-ou-ponto-facultativo-entenda-a-regra-para-feriados-religiosos-1.3490281)
  em muitas cidades do Ceará, não estadual. Entra na lista de fechamentos do próprio salão.

## Fuso

O salão vive em um relógio só, o de Fortaleza. Dia e hora ficam guardados como estão na parede (dia
mais minuto do dia), e só viram instante de verdade na borda: no convite de calendário e na leitura
do relógio.

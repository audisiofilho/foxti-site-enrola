# Glossário

Os textos da tela falam português. O código fala inglês. Cada termo do negócio tem uma tradução só.

| No salão                     | No código                   | O que é                                                            |
| ---------------------------- | --------------------------- | ------------------------------------------------------------------ |
| Tipo de cabelo               | `HairType`                  | De 2A a 4C, na escala de curvatura que os salões usam              |
| Ondulado, cacheado, crespo   | `wavy`, `curly`, `coily`    | As famílias dos tipos 2, 3 e 4                                     |
| Comprimento                  | `HairLength`                | Curto, médio, longo, muito longo                                   |
| Serviço                      | `Service`                   | O que se faz no cabelo, com tempo e preço base                     |
| Tempo e preço para um cabelo | `Quote`                     | O resultado da conta para um tipo e um comprimento                 |
| Quem atende, profissional    | `Professional`              | Pessoa da equipe que atende                                        |
| Jornada                      | `WorkShift`, `WeekSchedule` | Entrada, saída e almoço em cada dia da semana                      |
| Regras da casa               | `SalonPolicy`               | Respiro, antecedência, prazo para mudar, tolerância de atraso      |
| Respiro                      | `bufferMinutes`             | Folga entre um atendimento e outro                                 |
| Dia fechado                  | `Closure`                   | Domingo, feriado ou recesso                                        |
| Horário livre                | `Slot`                      | Começo em que o atendimento inteiro cabe, com quem atende          |
| Ocupado                      | `BusyPeriod`                | Pedaço tomado da agenda, sem dizer de quem                         |
| Atendimento, marcação        | `Appointment`               | Um horário marcado, com cliente, serviços, tempo e preço           |
| Situação                     | `AppointmentStatus`         | `confirmed`, `arrived`, `inService`, `done`, `noShow`, `cancelled` |
| Falta                        | `noShow`                    | A cliente não veio nem avisou. Devolve o horário para a agenda     |
| Código                       | `code`                      | Seis letras e números para achar, remarcar e cancelar              |
| Bloqueio                     | `TimeBlock`                 | Tempo fechado na agenda de alguém: curso, consulta, folga          |
| Lista de espera              | `WaitlistEntry`             | Pedido de quem não achou horário no dia que queria                 |
| Espaço vago                  | `Opening`                   | O que um cancelamento ou uma falta abriu e ninguém ocupou          |
| Encaixe                      | `WaitlistMatch`             | Pessoa da lista que cabe no espaço vago, com horário sugerido      |
| Ficha                        | `Client`, `ClientSummary`   | Contato, cabelo, recado do salão, visitas e faltas                 |
| Ocupação                     | `Workload`                  | Tempo marcado dividido pela jornada disponível                     |
| Previsto                     | `Revenue`                   | O que já entrou e o que ainda está marcado                         |
| Conta da equipe              | `staff`                     | Quem entra no painel quando o banco está ligado                    |

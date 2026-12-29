// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import styles from './questions-section.module.css';

const QUESTIONS = [
  {
    question: 'Não sei qual é o meu tipo. E agora?',
    answer:
      'Molhe o cabelo, deixe secar sem creme e compare com o desenho. Ficou entre dois? Escolha o mais fechado, que reserva mais tempo. O preço é o mesmo, e a equipe acerta com você na cadeira.',
  },
  {
    question: 'Por que cabelo crespo reserva mais tempo?',
    answer:
      'Porque desembaraçar e definir mecha por mecha demora mais, e a gente prefere reservar esse tempo a fazer correndo. É tempo a mais, não preço a mais.',
  },
  {
    question: 'Preciso ir com o cabelo lavado?',
    answer:
      'Para cortar, venha com ele seco e solto, do jeito que você usa: o corte é a seco. Para os outros serviços, tanto faz.',
  },
  {
    question: 'E se não tiver horário no dia que eu quero?',
    answer:
      'Entre na lista de espera e diga os dias e os períodos que servem. Quando alguém cancela, o salão chama quem cabe no horário, por ordem de chegada.',
  },
  {
    question: 'Posso levar criança?',
    answer:
      'Pode. Avise no recado da marcação, que a gente separa o banquinho. Criança também corta aqui.',
  },
];

export function QuestionsSection() {
  return (
    <section className={styles.section} aria-labelledby="duvidas-titulo">
      <h2 id="duvidas-titulo">Dúvidas</h2>
      <div className={styles.list}>
        {QUESTIONS.map(({ question, answer }) => (
          <details key={question} name="duvidas">
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

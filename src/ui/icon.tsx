// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

/** Ícones do salão, no mesmo traço redondo da mecha. */
const PATHS = {
  agenda: 'M4 6.5h16v13H4zM4 10.5h16M8.5 4v4M15.5 4v4',
  bell: 'M6 16.5c1.2-1.4 1.5-3 1.5-5.5a4.5 4.5 0 0 1 9 0c0 2.5.3 4.1 1.5 5.5zM10.3 19.5a2 2 0 0 0 3.4 0',
  ban: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM6.4 6.4l11.2 11.2',
  chart: 'M5 19.5v-6M12 19.5v-15M19 19.5v-9',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  chevronLeft: 'M14.5 5.5L8 12l6.5 6.5',
  chevronRight: 'M9.5 5.5L16 12l-6.5 6.5',
  clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 7.5V12l3 2',
  close: 'M6 6l12 12M18 6L6 18',
  copy: 'M9 9h10.5v10.5H9zM15 9V4.5H4.5V15H9',
  download: 'M12 4.5v10M7.5 10.5L12 15l4.5-4.5M5 19.5h14',
  message: 'M4.5 5.5h15v10.5H11L7 19.5V16H4.5z',
  people:
    'M9 11.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM3 19c0-3 2.7-4.8 6-4.8s6 1.8 6 4.8M15.5 5.4a3.1 3.1 0 0 1 0 5.8M17.5 14.5c2.1.6 3.5 2.2 3.5 4.5',
  more: 'M4.5 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0zM11 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0zM17.5 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0z',
  pin: 'M12 20.5c4-4.2 6-7.4 6-10.2a6 6 0 0 0-12 0c0 2.8 2 6 6 10.2zM12 12.3a2.1 2.1 0 1 0 0-4.2 2.1 2.1 0 0 0 0 4.2z',
  plus: 'M12 5v14M5 12h14',
  puzzle: 'M4.5 5.5h7v4h-7zM12.5 14.5h7v4h-7zM15.5 5.5h4v4h-4zM4.5 14.5h4v4h-4z',
  restart: 'M5 12a7 7 0 1 0 2.2-5.1M5 4.5v4h4',
  scissors:
    'M7 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM7 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9 8.5l10.5 9M9 15.5L19.5 6.5',
  search: 'M10.5 5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM14.7 14.7l4.8 4.8',
} as const;

export type IconName = keyof typeof PATHS;

interface IconProps {
  name: IconName;
  size?: number;
  className?: string | undefined;
}

/** Sempre ao lado de um texto ou dentro de um botão com nome, por isso não fala com leitor de tela. */
export function Icon({ name, size = 22, className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flex: 'none' }}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

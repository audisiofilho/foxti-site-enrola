// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import type { ComponentProps } from 'react';
import { Link } from 'wouter';
import styles from './button.module.css';

interface ButtonLook {
  /** Uma ação principal por tela é `solid`. As outras são `outline` ou `quiet`. */
  look?: 'solid' | 'outline' | 'quiet';
  size?: 'normal' | 'small';
}

export function buttonClass({ look = 'solid', size = 'normal' }: ButtonLook, extra = ''): string {
  return [styles.button, styles[look], styles[size], extra].filter(Boolean).join(' ');
}

type ButtonProps = ButtonLook & ComponentProps<'button'>;

export function Button({ look, size, className, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass({ ...(look && { look }), ...(size && { size }) }, className)}
      {...props}
    />
  );
}

type ButtonLinkProps = ButtonLook & { href: string } & Omit<ComponentProps<'a'>, 'href'>;

export function ButtonLink({ look, size, className, href, ...props }: ButtonLinkProps) {
  return (
    <Link
      href={href}
      className={buttonClass({ ...(look && { look }), ...(size && { size }) }, className)}
      {...props}
    />
  );
}

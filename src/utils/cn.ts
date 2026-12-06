import { twMerge } from 'tailwind-merge'

/** Tailwind sınıflarını birleştirir; çakışan sınıflarda sonuncusu kazanır. */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return twMerge(classes.filter(Boolean).join(' '))
}

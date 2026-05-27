const btnPrimaryBase =
  'bg-gradient-to-r from-purple-600 to-indigo-600 font-semibold text-white transition-all hover:from-purple-500 hover:to-indigo-500'

/** Одинаковый размер кнопок «Вход» / «Регистрация» на главной */
export const btnAuthSizeClass =
  'inline-flex min-w-[10.5rem] items-center justify-center rounded-2xl px-6 py-2.5 text-sm font-semibold'

/** Кнопка «Вход» на главной */
export const btnPrimaryClass = `${btnPrimaryBase} ${btnAuthSizeClass} shadow-lg`

/** Кнопка «Регистрация» на главной */
export const btnSecondaryClass = `${btnAuthSizeClass} border border-purple-500/40 text-purple-200 transition-colors hover:border-purple-400/60 hover:bg-purple-900/30`

/** Кнопка «Вход» в сайдбаре */
export const btnPrimarySmClass = `${btnPrimaryBase} rounded-xl px-2 py-1.5 text-center text-xs shadow`

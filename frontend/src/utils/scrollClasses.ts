const scrollBarBase = [
  '[scrollbar-width:thin]',
  '[scrollbar-color:rgba(147,51,234,0.45)_rgb(3,7,18)]',
  '[&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-gray-950',
  '[&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-purple-600/50',
  '[&::-webkit-scrollbar-thumb]:hover:bg-purple-500/70',
]

/** Горизонтальный скролл (блок снимков) */
export const scrollBarXClass = [
  'overflow-x-auto overflow-y-hidden pb-1',
  '[&::-webkit-scrollbar]:h-2',
  ...scrollBarBase,
].join(' ')

/** Вертикальный скролл (комментарии и т.п.) */
export const scrollBarYClass = [
  'overflow-y-auto overflow-x-hidden pr-1',
  '[&::-webkit-scrollbar]:w-2',
  ...scrollBarBase,
].join(' ')

/** Скролл по обеим осям (таблицы и гриды) */
export const scrollBarBothClass = [
  'overflow-auto pb-1 pr-1',
  '[&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar]:w-2',
  ...scrollBarBase,
].join(' ')

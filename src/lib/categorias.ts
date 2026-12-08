export const CATEGORIAS = ["Beb", "Conf", "Elab", "Piz", "Mio"] as const

export type Categoria = (typeof CATEGORIAS)[number]
export const CATEGORIAS = ["Beb.", "Conf.", "Elab.", "Piz."] as const

export type Categoria = (typeof CATEGORIAS)[number]
/** Id of a populated Mongo doc, a plain id string, or an `{ id }` object -> string ('' when empty). */
export const idOf = (x) => String(x?._id || x?.id || x || '');

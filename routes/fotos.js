// Comprueba que el nombre de archivo siga el formato aleatorio esperado y una extensión permitida.
function fotoGestionada(foto) {
    return typeof foto === 'string' &&
        /^[a-f0-9]{32}\.(jpg|png|webp)$/.test(foto);
}

// Construye una URL pública interna solo para nombres de foto previamente validados.
function urlFoto(foto) {
    return fotoGestionada(foto)
        ? `/avatars/${encodeURIComponent(foto)}`
        : null;
}

// Comparte ambas funciones con las rutas que gestionan avatares.
module.exports = {
    fotoGestionada,
    urlFoto
};

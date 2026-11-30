// RUTAS DE USUARIO: login y logout comparten la sesión de Express.
var express = require('express');
var router = express.Router();
var bcrypt = require('bcrypt');
var db = require('./conexion');

// Ruta de ejemplo del generador Express, responde con un texto simple.
router.get('/', function(req, res, next) {
  res.send('respond with a resource');
});

// LOGIN: busca la cuenta sin distinguir mayúsculas y verifica la contraseña con bcrypt.
router.post('/login', async (req, res, next) => {
    const usuario = typeof req.body.usuario === 'string' ? req.body.usuario.trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    try {
        const cuentas = await db.allAsync(
            'SELECT usuario, password_hash, admin FROM usuarios WHERE usuario COLLATE NOCASE = ?',
            [usuario]
        );
        const cuenta = cuentas.length === 1 ? cuentas[0] : null;
        const contraseñaValida = cuenta && cuenta.password_hash
            ? await bcrypt.compare(password, cuenta.password_hash)
            : false;
        const adminUsername = process.env.ADMIN_USERNAME ||
            (process.env.NODE_ENV === 'production' ? '' : 'admin');
        const adminPassword = process.env.ADMIN_PASSWORD ||
            (process.env.NODE_ENV === 'production' ? '' : '1234');
        const administradorDePrueba = cuentas.length === 0 && adminUsername && adminPassword &&
            usuario.toLowerCase() === adminUsername.toLowerCase() && password === adminPassword;

        // Si no coincide la contraseña ni las credenciales de administrador de desarrollo, vuelve al formulario.
        if (!contraseñaValida && !administradorDePrueba) {
            return res.redirect('/login?error=credenciales');
        }

        // Regenera la sesión al autenticar para evitar reutilizar una sesión anterior.
        req.session.regenerate((err) => {
            if (err) return next(err);
            req.session.usuarioId = contraseñaValida ? cuenta.usuario : adminUsername;
            req.session.rol = contraseñaValida && cuenta.admin ? 'admin' : 'usuario';
            if (administradorDePrueba) req.session.rol = 'admin';
            res.redirect('/inicio');
        });
    } catch (err) {
        next(err);
    }
});

// LOGOUT: destruye la sesión en el servidor, elimina su cookie y vuelve al login.
router.post('/logout', (req, res, next) => {
    req.session.destroy((err) => {
        if (err) return next(err);
        res.clearCookie('connect.sid');
        res.redirect('/login');
    });
});

// Expone el router para que app.js monte estas rutas bajo /users.
module.exports = router;

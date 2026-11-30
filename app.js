// CARGA DE DEPENDENCIAS: Express, sesiones, utilidades HTTP y rutas propias.
var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
var session = require('express-session');
var crypto = require('crypto');

var indexRouter = require('./routes/index');
var usersRouter = require('./routes/users');
var db = require('./routes/conexion');
var mensajesRouter = require('./routes/mensajes');
var fotos = require('./routes/fotos');


// APLICACIÓN EXPRESS: concentra la configuración y las rutas del servidor.
var app = express();

// VISTAS: indica a Express dónde están las plantillas y que se escriben en Pug.
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

// MIDDLEWARES BÁSICOS: registro de peticiones y lectura de JSON/formularios/cookies.
app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
// SESIONES: mantiene la identidad entre peticiones usando una cookie protegida.
app.use(session({
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: app.get('env') === 'production'
  }
}));
// VARIABLES PARA LAS VISTAS: cada plantilla puede consultar usuario, rol y foto.
app.use(function(req, res, next) {
  res.locals.usuarioSesion = req.session.usuarioId || null;
  res.locals.rolSesion = req.session.rol || null;
  res.locals.usuarioFotoUrl = null;
  next();
});
// ARCHIVOS ESTÁTICOS: Bootstrap se sirve desde node_modules y lo público desde public.
app.use('/vendor/bootstrap', express.static(path.join(__dirname, 'node_modules', 'bootstrap', 'dist')));
app.use(express.static(path.join(__dirname, 'public')));
// INICIALIZACIÓN DE BASE DE DATOS: espera a que tablas y datos estén preparados.
app.use(function(req, res, next) {
  db.ready.then(function() {
    next();
  }).catch(next);
});
// FOTO DE CABECERA: para usuarios conectados, busca su foto y la comparte con las vistas.
app.use(function(req, res, next) {
  if (!req.session.usuarioId) return next();

  db.getAsync(
    'SELECT foto FROM usuarios WHERE usuario = ?',
    [req.session.usuarioId]
  ).then((cuenta) => {
    res.locals.usuarioFotoUrl = fotos.urlFoto(cuenta && cuenta.foto);
    next();
  }).catch(next);
});

// RUTAS: distribuye cada URL al módulo que implementa su funcionalidad.
app.use('/', indexRouter);
app.use('/users', usersRouter);
app.use('/mensajes', mensajesRouter);
// 404: si ninguna ruta anterior respondió, crea y reenvía un error de página inexistente.
app.use(function(req, res, next) {
  next(createError(404));
});

// ERRORES: muestra la página de error; solo revela detalles técnicos en desarrollo.
app.use(function(err, req, res, next) {
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  res.status(err.status || 500);
  res.render('error');
});

module.exports = app;
